import { test, expect } from 'vitest';
import { datasets, makeWeeklyDataset, makeLegScenario } from '../../app/data/schedules';
import { tutorial } from '../fixtures/scenarios';
import { airlineSchedules } from '../../app/data/airlineSchedules';
import { getBlocks, makeSave, parseSave, manualFerry } from '../../app/utils/game';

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
    expect(datasets.map((dataset) => dataset.airlineCode)).toEqual(['YP']);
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
