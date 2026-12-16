import { test, expect } from 'vitest';
import { createHash } from 'node:crypto';
import answers from '../../app/data/weekly-answers.json';
import regularDomestic from '../fixtures/parata-regular-domestic.json';
import officialInternational from '../fixtures/official-international-20261215.json';
import { aircraftLabel, parataFleet, datasets, makeWeeklyDataset, makeLegScenario, scheduleSnapshot, sources } from '../../app/data/schedules';
import { tutorial } from '../fixtures/scenarios';
import { airlineSchedules } from '../../app/data/airlineSchedules';
import { getBlocks, makeSave, parseSave, manualFerry, ferryConnections, evaluate, validate, WEEK } from '../../app/utils/game';

test('all weekly airline snapshots build valid timed blocks and retain pending flights', () => {
    for (const airline of airlineSchedules) {
        const base = datasets.find((dataset) => dataset.airlineCode === airline.code && dataset.kind === 'weekly') ||
            makeWeeklyDataset(airline.schedules, airline.code);
        const scenario = makeLegScenario(base, airline);
        expect(scenario.flights.length).toBeGreaterThan(0);
        for (const block of getBlocks(scenario)) {
            expect(Number.isFinite(block.start)).toBe(true);
            expect(block.arrival).toBeGreaterThan(block.start);
            expect(block.cycles).toBe(1);
        }
        for (const flight of scenario.pending || []) {
            expect(Number.isFinite(Date.parse(flight.scheduledArrival || '')) &&
                Date.parse(flight.scheduledArrival || '') > Date.parse(flight.scheduledDeparture)).toBe(false);
        }
    }
});

test('the available airline catalog contains only Air Premia and Parata', () => {
    expect(airlineSchedules.map((airline) => airline.code)).toEqual(['YP', 'WE']);
    expect(datasets.map((dataset) => dataset.airlineCode)).toEqual(['YP', 'WE']);
});

test('manual ferry assignments survive the existing save format', () => {
    const base = datasets.find((dataset) => dataset.airlineCode === 'YP')!;
    const airline = airlineSchedules.find((airline) => airline.code === 'YP')!;
    const scenario = makeLegScenario(base, airline);
    const aircraftId = scenario.aircraft[0]!.id;
    const assignment = { aircraftId, rotationId: `ferry:ICN:GMP:${scenario.weekStart}:${aircraftId}` };
    expect(manualFerry(scenario, assignment)?.minutes).toBe(45);
    const saved = makeSave(scenario, [assignment], 'ferry-roundtrip', false);
    expect(parseSave(JSON.stringify(saved), scenario)).toEqual(saved);
});

test('save parsing rejects untyped and malformed ferry fields', () => {
    const assignment = { rotationId: tutorial.rotations[0]!.id, aircraftId: tutorial.aircraft[0]!.id };
    const saved = makeSave(tutorial, [assignment], 'typed-save', false);
    expect(() => parseSave(JSON.stringify({ ...saved, assignments: [{ ...assignment, ferryFrom: 7 }] }), tutorial)).toThrow('잘못된');
    expect(() => parseSave(JSON.stringify({ ...saved, assignments: [{ ...assignment, ferryAfter: 'yes' }] }), tutorial)).toThrow('잘못된');
});


test('weekly timetables use weekday IDs and retain traceable sources', () => {
    for (const [index, dataset] of datasets.entries()) {
        expect(dataset.weekEnd - dataset.weekStart).toBe(WEEK);
        expect(dataset.id).toMatch(/-weekly-recurring-v1$/);
        expect(dataset.flights).toHaveLength([116, 166][index]!);
        expect(dataset.pending).toEqual([]);
        expect(new Set(dataset.flights.map(f => f.id)).size).toBe(dataset.flights.length);
        for (const flight of dataset.flights) {
            expect(flight.id).toMatch(/^(mon|tue|wed|thu|fri|sat|sun)-/);
            for (const sourceId of flight.sourceId.split(', ')) {
                expect(sources.some(source => source.id === sourceId)).toBe(true);
            }
        }
    }
});

test('recurring timetables omit date-specific overrides and keep overnight durations', () => {
    const premia = datasets[0]!, parata = datasets[1]!;
    const flight = (number: string, weekday: string) => parata.flights.find(f => f.number === number && f.weekday === weekday)!;
    expect(flight('WE512', '목').departureLocal).toBe('11:45');
    expect(flight('WE513', '목').departureLocal).toBe('14:45');
    expect(flight('WE514', '목').departureLocal).toBe('17:35');
    expect(flight('WE206', '목').departureLocal).toBe('01:10');
    expect(flight('WE6502', '토').departureLocal).toBe('16:55');
    expect(flight('WE6704', '목').departureLocal).toBe('13:05');
    expect(premia.flights.filter(f => f.number === 'YP602' && f.weekday === '월')).toHaveLength(1);
    const newark = getBlocks(premia).find(b => b.outbound.number === 'YP132' && b.outbound.weekday === '일')!;
    expect((newark.arrival - newark.start) / 3600000).toBeCloseTo(15 + 40 / 60);
    const sunday = parata.flights.filter(f => ['WE6704', 'WE6703', 'WE6502'].includes(f.number) && f.weekday === '일');
    expect(sunday.map(f => [f.number, f.from, f.to])).toEqual([
        ['WE6704', 'CJU', 'YNY'], ['WE6703', 'YNY', 'CJU'], ['WE6502', 'CJU', 'GMP'],
    ]);
});

test('saved answers match the exact snapshot and clear every required flight without conflicts', () => {
    expect(answers.answers).toHaveLength(datasets.length);
    for (const dataset of datasets) {
        const answer = answers.answers.find((item) => item.datasetId === dataset.id)!;
        expect(answer.fingerprint).toBe(createHash('sha256').update(JSON.stringify(dataset)).digest('hex'));
        expect(new Set(answer.assignments.filter(item => !manualFerry(dataset, item)).map((item) => item.rotationId)).size).toBe(dataset.rotations.length);
        const result = evaluate(dataset, answer.assignments);
        expect(result.issues).toEqual([]);
        expect(result.completed).toBe(result.total);
        expect(result.total).toBe(answer.flightCount);
        expect(result.score).toBe(answer.score);
        expect(result.cleared).toBe(true);
        expect(evaluate(dataset, answer.assignments, true).issues).toEqual([]);
        expect(ferryConnections(dataset, answer.assignments).filter(f => f.active)).toEqual([]);
        const saved = makeSave(dataset, answer.assignments, 'snapshot-answer', false);
        expect(parseSave(JSON.stringify(saved), dataset)).toEqual(saved);
    }
});

test('weekly validation rejects an isolated Sunday flight even when repeat is false', () => {
    const dataset = datasets[1]!;
    const flight = dataset.flights.find(f => f.number === 'WE6704' && f.weekday === '일')!;
    const issues = validate(dataset, [{ rotationId: flight.id, aircraftId: 'WE06' }], false);
    expect(issues.some(issue => issue.code === 'airport' && issue.aircraftId === 'WE06')).toBe(true);
});

test('saved weekly answers connect airports and preparation times across every week boundary', () => {
    for (const dataset of datasets) {
        const answer = answers.answers.find(a => a.datasetId === dataset.id)!;
        const blocks = getBlocks(dataset);
        const ferries = ferryConnections(dataset, answer.assignments).filter(f => f.active);
        for (const plane of dataset.aircraft) {
            const ids = new Set(answer.assignments.filter(a => a.aircraftId === plane.id).map(a => a.rotationId));
            const events = [
                ...blocks.filter(b => ids.has(b.id)).map(b => ({ start: b.start, end: b.end, from: b.outbound.from, to: b.inbound.to })),
                ...ferries.filter(f => f.aircraftId === plane.id),
            ].sort((a, b) => a.start - b.start);
            if (!events.length) continue;
            expect(events.at(-1)!.to).toBe(events[0]!.from);
            expect(events.at(-1)!.end).toBeLessThanOrEqual(events[0]!.start + WEEK);
            if (plane.id === 'WE06') expect(blocks.filter(b => ids.has(b.id)).length).toBeGreaterThan(1);
        }
    }
});


test('domestic weekday services match the published regular timetable', () => {
    const weekdays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
    const expected = regularDomestic.rows.flatMap((row) => weekdays.flatMap((day, index) => row[day] === '1' ? [{
        number: row.flight_number, date: '월화수목금토일'[index],
        from: row.origin_code, to: row.destination_code,
        departure: row.departure_time_local, arrival: row.arrival_time_local,
    }] : []));
    const domesticAirports = ['GMP', 'CJU', 'YNY'];
    const actual = datasets[1]!.flights.filter((flight) => domesticAirports.includes(flight.from) && domesticAirports.includes(flight.to))
        .map((flight) => ({ number: flight.number, date: flight.weekday, from: flight.from, to: flight.to,
            departure: flight.departureLocal, arrival: flight.arrivalLocal }));
    const sort = (a: { number: string; date?: string }, b: { number: string; date?: string }) =>
        `${a.date}-${a.number}`.localeCompare(`${b.date}-${b.number}`);
    expect(actual).toHaveLength(56);
    expect(actual.sort(sort)).toEqual(expected.sort(sort));
    expect(datasets[1]!.id).toBe('parata-weekly-recurring-v1');
});


test('every international departure matches the independent official timetable transcription', () => {
    const start = Date.parse(new Date(datasets[0]!.weekStart + 9 * 3600000).toISOString().slice(0, 10) + 'T00:00:00Z');
    for (const dataset of datasets) {
        const expected = officialInternational.rows.filter(row => row.airline === dataset.airlineCode).flatMap(row =>
            Array.from({ length: 7 }, (_, day) => {
                const date = new Date(start + day * 86400000).toISOString().slice(0, 10);
                if (!row.days.includes(String(day + 1))) return [];
                const times = row;
                const [arrival, offset = '0'] = times.arrival.split('+');
                return [{ number: row.number, from: row.origin, to: row.destination, departureDate: date,
                    departureLocal: times.departure, arrivalLocal: arrival,
                    arrivalDate: new Date(start + (day + Number(offset)) * 86400000).toISOString().slice(0, 10) }];
            }).flat());
        const domesticAirports = ['GMP', 'CJU', 'YNY'];
        const actual = dataset.flights.filter(flight => !domesticAirports.includes(flight.from) || !domesticAirports.includes(flight.to))
            .map(({ number, from, to, departureDate, departureLocal, arrivalLocal, arrivalDate }) =>
                ({ number, from, to, departureDate, departureLocal, arrivalLocal, arrivalDate }));
        const sort = (a: { number: string; departureDate: string }, b: { number: string; departureDate: string }) =>
            `${a.departureDate}-${a.number}`.localeCompare(`${b.departureDate}-${b.number}`);
        expect(expected).toHaveLength(dataset.airlineCode === 'YP' ? 116 : 110);
        expect(actual.sort(sort)).toEqual(expected.sort(sort));
    }
    expect(scheduleSnapshot.verificationStatus).toBe('recurring-published-schedules');
});

test('Parata contains exactly the six real aircraft and no virtual aircraft', () => {
    const ids = datasets.find(item => item.airlineCode === 'WE')!.aircraft.map(plane => plane.id);
    expect(ids).toEqual(Object.keys(parataFleet));
    expect(ids.map(aircraftLabel)).toEqual(['HL8709', 'HL8714', 'HL8768', 'HL8741', 'HL8742', 'HL8788']);
    expect(aircraftLabel('HL8701')).toBe('HL8701');
});

test('old Parata saves return retired virtual-aircraft flights to the unassigned tray', () => {
    const dataset = datasets.find(item => item.airlineCode === 'WE')!;
    const rotations = dataset.rotations.slice(0, 3);
    const oldAssignments = rotations.map((rotation, index) => ({
        rotationId: rotation.id, aircraftId: ['WE01', 'WE07', 'WE08'][index]!,
    }));
    const saved = makeSave(dataset, oldAssignments, 'legacy-parata', false);
    const restored = parseSave(JSON.stringify(saved), dataset);
    expect(restored.assignments).toEqual([oldAssignments[0]]);
    expect(restored.playId).toBe(saved.playId);
    expect(() => parseSave(JSON.stringify({ ...saved, assignments: [oldAssignments[0], oldAssignments[1], oldAssignments[1]] }), dataset)).toThrow('중복');
    expect(() => parseSave(JSON.stringify({ ...saved, assignments: [{ rotationId: 'unknown', aircraftId: 'WE07' }] }), dataset)).toThrow('잘못된');
    expect(() => parseSave(JSON.stringify({ ...saved, assignments: [{ ...oldAssignments[0], aircraftId: 'WE09' }] }), dataset)).toThrow('잘못된');
});
