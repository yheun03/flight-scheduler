import type { Airport, Flight, Dataset, ScheduleRow, Airline, WeekdayKey } from '../types/scheduler';
import { airlineSchedules } from './airlineSchedules';
import networkAirports from './network-airports.json' with { type: 'json' };
import snapshot from './scheduleSnapshot.json' with { type: 'json' };

export const airports: Record<string, Airport> = networkAirports;
export const sources = snapshot.sources;
export const scheduleSnapshot = snapshot;
// A fixed Monday is only an internal clock anchor, never a service date.
const clockAnchor = '2000-01-03';
const weekStart = Date.parse(`${clockAnchor}T00:00:00+09:00`);
const weekEnd = weekStart + 7 * 86400000;
const weekdays: WeekdayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const dateAt = (day: number) => new Date(Date.parse(`${clockAnchor}T00:00:00Z`) + day * 86400000).toISOString().slice(0, 10);

export const rules = {
    turnaroundMinutes: 45,
    destinationMinimumMinutes: 30,
    reserveMinutes: 30,
    maxHours: 62,
    maxCycles: 30,
    fuelPerHour: 420,
    reservePerHour: 110,
    reservePerCycle: 70,
    activationCost: 120,
    maintenanceCost: 180,
};
const premiaRegistrations = ['HL8701', 'HL8702', 'HL8703', 'HL8704', 'HL8517', 'HL8516', 'HL8387', 'HL8388', 'HL8389'];

// Keep the six WE IDs stable for existing saves and CSV files.
// Source: https://flyteam.jp/airline/parata-air/aircrafts
export const parataFleet: Partial<Record<string, { label: string; model: string }>> = {
    WE01: { label: 'HL8709', model: 'A330-200' },
    WE02: { label: 'HL8714', model: 'A330-200' },
    WE03: { label: 'HL8768', model: 'A330-200' },
    WE04: { label: 'HL8741', model: 'A320-200' },
    WE05: { label: 'HL8742', model: 'A320-200' },
    WE06: { label: 'HL8788', model: 'A320-200' },
};

export const aircraftLabel = (id: string) => parataFleet[id]?.label ?? id;

// The fleet size, initial load and limits are game settings, not actual aircraft rotations.
export function makeWeeklyDataset(schedules: ScheduleRow[], code: string): Dataset {
    const airline = airlineSchedules.find((item) => item.code === code);
    if (!airline) throw new Error(`주간 시나리오가 없는 항공사입니다: ${code}`);
    const premia = code === 'YP';
    const aircraft = premia
        ? premiaRegistrations.map((id, index) => ({
            id, model: 'B787-9', startAirport: 'ICN',
            initialHours: [8, 5, 7, 6, 9, 4, 8, 5, 7][index] ?? 0,
            initialCycles: [2, 2, 4, 2, 4, 2, 2, 4, 2][index] ?? 0,
        }))
        : Object.keys(parataFleet).map((id) => ({
            id, model: parataFleet[id]!.model, startAirport: 'ICN', initialHours: 0, initialCycles: 0,
        }));
    const scenarioRules = premia ? {
        ...rules, turnaroundMinutes: 60, destinationMinimumMinutes: 60, reserveMinutes: 60,
        maxHours: 125, maxCycles: 28, fuelPerHour: 780, reservePerHour: 190,
        activationCost: 220, maintenanceCost: 300,
    } : { ...rules, turnaroundMinutes: 30, maxHours: 140, maxCycles: 60 };
    const base: Dataset = {
        id: `${airline.id}-weekly-recurring-v1`,
        name: `${airline.name} 주간 운항`, kind: 'weekly',
        weekStart, weekEnd, flights: [], rotations: [], pending: [],
        aircraft, rules: scenarioRules, maintenance: [],
        airlineName: airline.name, airlineCode: code,
        difficulty: '최하 난이도', description: '요일별 현지 출발 정기편',
        airportLocations: airports,
        boundaries: aircraft.map((plane) => ({
            aircraftId: plane.id,
            previous: { airport: plane.startAirport, arrival: weekStart - 3600000, ready: weekStart },
            next: { airport: plane.startAirport, departure: weekEnd + (premia ? 72 : 24) * 3600000 },
        })),
    };
    return makeLegScenario(base, { ...airline, schedules });
}

// Expand each direction using its own local departure date, including overnight return flights.
export function makeLegScenario(base: Dataset, airline: Airline): Dataset {
    const flights: Flight[] = [], pending: Flight[] = [];
    const ids = new Set<string>();
    for (const row of airline.schedules) {
        for (const [day, key] of weekdays.entries()) {
            if (row[key] !== '1') continue;
            const origin = airports[row.origin_code], destination = airports[row.destination_code];
            if (!origin?.offset || !destination?.offset) throw new Error(`공항 시간대가 없습니다: ${row.flight_number}`);
            const [arrival = '', suffix = '0'] = row.arrival_time_local.split('+');
            const departureDate = dateAt(day), arrivalDate = dateAt(day + Number(suffix));
            const id = [key, row.flight_number, row.origin_code, row.destination_code].join('-');
            if (ids.has(id)) throw new Error(`주간 시간표 중복: ${id}`);
            ids.add(id);
            const flight: Flight = {
                id, number: row.flight_number, from: row.origin_code, to: row.destination_code,
                departureDate, arrivalDate, weekday: '월화수목금토일'.charAt(day),
                departureLocal: row.departure_time_local, arrivalLocal: arrival,
                departureTimeZone: origin.timeZone || '', arrivalTimeZone: destination.timeZone || '',
                scheduledDeparture: `${departureDate}T${row.departure_time_local}:00${origin.offset}`,
                scheduledArrival: arrival ? `${arrivalDate}T${arrival}:00${destination.offset}` : null,
                timeType: 'scheduled', sourceId: row.sources?.join(', ') || '',
            };
            if (Date.parse(flight.scheduledArrival || '') > Date.parse(flight.scheduledDeparture)) flights.push(flight);
            else pending.push(flight);
        }
    }
    flights.sort((a, b) => Date.parse(a.scheduledDeparture) - Date.parse(b.scheduledDeparture) || a.id.localeCompare(b.id));
    return {
        ...base, flights, pending,
        rotations: flights.map((flight) => ({
            id: flight.id, outboundId: flight.id, required: true,
            turnaroundMinutes: base.rules.turnaroundMinutes,
        })),
    };
}

export const datasets = airlineSchedules.map((airline) => makeWeeklyDataset(airline.schedules, airline.code));
export const airPremia = datasets[0]!;
