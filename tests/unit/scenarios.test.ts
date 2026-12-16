import { test, expect } from 'vitest';
import { createHash } from 'node:crypto';
import answers from '../../app/data/weekly-answers.json';
import officialDomestic from '../fixtures/parata-official-domestic-20261215.json';
import officialInternational from '../fixtures/official-international-20261215.json';
import { aircraftLabel, parataFleet, datasets, makeWeeklyDataset, makeLegScenario, scheduleSnapshot, sources } from '../../app/data/schedules';
import { tutorial } from '../fixtures/scenarios';
import { airlineSchedules } from '../../app/data/airlineSchedules';
import { getBlocks, makeSave, parseSave, manualFerry, ferryConnections, evaluate } from '../../app/utils/game';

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


test('the December snapshot has unique local departures and traceable sources for both directions', () => {
    expect(scheduleSnapshot.checkedAt).toBe('2026-12-15');
    for (const [index, dataset] of datasets.entries()) {
        expect(dataset.weekStart).toBe(Date.parse('2026-12-14T00:00:00+09:00'));
        expect(dataset.weekEnd).toBe(Date.parse('2026-12-21T00:00:00+09:00'));
        expect(dataset.flights).toHaveLength([114, 140][index]!);
        expect(dataset.pending).toEqual([]);
        expect(new Set(dataset.flights.map((flight) => flight.id)).size).toBe(dataset.flights.length);
        for (const flight of dataset.flights) {
            expect(flight.departureDate >= '2026-12-14' && flight.departureDate <= '2026-12-20').toBe(true);
            for (const sourceId of flight.sourceId.split(', ')) {
                expect(sources.some((source) => source.id === sourceId)).toBe(true);
            }
        }
    }
});

test('date-specific changes and overseas local service dates are reflected without duplicate flights', () => {
    const premia = datasets[0]!, parata = datasets[1]!;
    const flight = (number: string, date: string) => parata.flights.find((item) => item.number === number && item.departureDate === date)!;
    expect(flight('WE512', '2026-12-17').departureLocal).toBe('12:05');
    expect(flight('WE513', '2026-12-17').departureLocal).toBe('15:25');
    expect(flight('WE514', '2026-12-17').departureLocal).toBe('18:35');
    expect(flight('WE206', '2026-12-17').departureLocal).toBe('01:30');
    expect(flight('WE206', '2026-12-18').departureLocal).toBe('01:10');
    expect(flight('WE6502', '2026-12-15').departureLocal).toBe('16:55');
    expect(flight('WE6704', '2026-12-15').departureLocal).toBe('13:05');
    expect(parata.flights.some((item) => item.number === 'WE503' && item.departureDate === '2026-12-15')).toBe(false);
    expect(parata.flights.some((item) => item.from === 'PVG' || item.to === 'PVG')).toBe(false);
    expect(premia.flights.some((item) => item.number === 'YP602' && item.departureDate === '2026-12-14')).toBe(false);
    expect(premia.flights.filter((item) => item.number === 'YP602' && item.departureDate === '2026-12-15')).toHaveLength(1);
    const newarkReturn = premia.flights.find((item) => item.number === 'YP132' && item.departureDate === '2026-12-20')!;
    expect(newarkReturn.arrivalDate).toBe('2026-12-22');
    const saigonReturn = premia.flights.find((item) => item.number === 'YP652' && item.departureDate === '2026-12-14')!;
    expect(saigonReturn.scheduledDeparture).toBe('2026-12-14T00:30:00+07:00');
});

test('saved answers match the exact snapshot and clear every required flight without conflicts', () => {
    expect(answers.answers).toHaveLength(datasets.length);
    for (const dataset of datasets) {
        const answer = answers.answers.find((item) => item.datasetId === dataset.id)!;
        expect(answer.fingerprint).toBe(createHash('sha256').update(JSON.stringify(dataset)).digest('hex'));
        expect(new Set(answer.assignments.map((item) => item.rotationId)).size).toBe(dataset.rotations.length);
        const result = evaluate(dataset, answer.assignments);
        expect(result.issues).toEqual([]);
        expect(result.completed).toBe(result.total);
        expect(result.total).toBe(answer.flightCount);
        expect(result.score).toBe(answer.score);
        expect(result.cleared).toBe(true);
        expect(result.loads.reduce((sum, load) => sum + load.ferryCount, 0)).toBe(dataset.airlineCode === 'WE' ? 1 : 0);
        if (dataset.airlineCode === 'WE') {
            expect(ferryConnections(dataset, answer.assignments).filter(ferry => ferry.active)
                .map(ferry => [ferry.from, ferry.to])).toEqual([['GMP', 'CJU']]);
        }
        const saved = makeSave(dataset, answer.assignments, 'snapshot-answer', false);
        expect(parseSave(JSON.stringify(saved), dataset)).toEqual(saved);
    }
});


test('all domestic departures and nonoperating dates match the official Parata screenshots', () => {
    const weekdays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
    const expected = officialDomestic.rows.flatMap((row) => weekdays.flatMap((day, index) => row[day] === '1' ? [{
        number: row.flight_number, date: officialDomestic.dates[index],
        from: row.origin_code, to: row.destination_code,
        departure: row.departure_time_local, arrival: row.arrival_time_local,
    }] : []));
    const domesticAirports = ['GMP', 'CJU', 'YNY'];
    const actual = datasets[1]!.flights.filter((flight) => domesticAirports.includes(flight.from) && domesticAirports.includes(flight.to))
        .map((flight) => ({ number: flight.number, date: flight.departureDate, from: flight.from, to: flight.to,
            departure: flight.departureLocal, arrival: flight.arrivalLocal }));
    const sort = (a: { number: string; date?: string }, b: { number: string; date?: string }) =>
        `${a.date}-${a.number}`.localeCompare(`${b.date}-${b.number}`);
    expect(actual).toHaveLength(30);
    expect(actual.sort(sort)).toEqual(expected.sort(sort));
    expect(datasets[1]!.id).toBe('parata-weekly-20261214-v2');
});


test('every international departure matches the independent official timetable transcription', () => {
    const start = Date.parse(`${officialInternational.weekStartDate}T00:00:00Z`);
    for (const dataset of datasets) {
        const expected = officialInternational.rows.filter(row => row.airline === dataset.airlineCode).flatMap(row =>
            Array.from({ length: 7 }, (_, day) => {
                const date = new Date(start + day * 86400000).toISOString().slice(0, 10);
                if (!row.days.includes(String(day + 1)) || row.excludedDates?.includes(date)) return [];
                const override = row.overrides as Record<string, { departure: string; arrival: string }> | undefined;
                const times = { ...row, ...override?.[date] };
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
        expect(expected).toHaveLength(dataset.airlineCode === 'YP' ? 114 : 110);
        expect(actual.sort(sort)).toEqual(expected.sort(sort));
    }
    expect(scheduleSnapshot.verificationStatus).toBe('official-published-schedules-verified');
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
