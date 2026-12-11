import type { Airport, Airline, Route, WeekdayKey } from '../types/scheduler';
import routeCsv from './network-routes-202611.csv?raw';
import airportData from './network-airports.json' with { type: 'json' };

const airports: Record<string, Airport> = airportData;
export const weekdays = ['월', '화', '수', '목', '금', '토', '일'];
const dayKeys: WeekdayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function rows(csv: string) {
    return csv.trim().split('\n').slice(1).map((line) => line.split(','));
}

const networkRoutes = rows(routeCsv);
export function getRouteCatalog(airline: Airline) {
    const routes = new Map<string, Route>();
    function getRoute(from: string, to: string) {
        const key = from + '-' + to;
        if (!routes.has(key)) {
            routes.set(key, {
                key, from, to, flights: [], days: new Set(),
                origin: airports[from]?.name || from, destination: airports[to]?.name || to,
            });
        }
        return routes.get(key)!;
    }
    for (const [code, from, to] of networkRoutes) {
        if (code === airline.code) getRoute(from || '', to || '');
    }
    for (const flight of airline.schedules) {
        const route = getRoute(flight.origin_code, flight.destination_code);
        const days = flight.days || weekdays.filter((day, index) => dayKeys[index] && flight[dayKeys[index]] === '1').join('');
        for (const day of days) route.days.add(day);
        route.flights.push({ ...flight, days });
    }
    for (const route of routes.values()) {
        const days = weekdays.filter((day) => route.days.has(day));
        route.pattern = days.length === 7 ? '매일' : days.length
            ? '확인된 운항일 ' + dayLabel(days)
            : '기준 주간 요일 미확인';
    }
    return [...routes.values()].sort((a, b) => a.key.localeCompare(b.key));
}

export function dayLabel(days: string | string[]) {
    return days.length === 7 ? '매일' : '주 ' + days.length + '일 (' + [...days].join(', ') + ')';
}
