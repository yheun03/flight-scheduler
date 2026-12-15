import type { Airline, ScheduleRow, WeekdayKey } from '../types/scheduler';
import parataCsv from './parata-weekly-schedules.csv?raw';
import airPremiaCsv from './airpremia-weekly-schedules.csv?raw';

function parseCsv(csv: string): ScheduleRow[] {
    const [header, ...lines] = csv.trim().split('\n');
    if (!header) throw new Error('시간표 CSV 헤더가 없습니다.');
    const keys = header.split(',');
    return lines.map((line) => {
        const schedule = Object.fromEntries(
            line.split(',').map((value, index) => [keys[index] || '', value]),
        ) as unknown as ScheduleRow;
        schedule.sources = schedule.source_ids?.split('|') || [];
        schedule.weekly_frequency = (['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as WeekdayKey[]).reduce(
            (count, day) => count + Number(schedule[day] || 0),
            0,
        );
        return schedule;
    });
}

export const airlineSchedules: Airline[] = [
    {
        id: 'airpremia',
        code: 'YP',
        name: '에어프레미아',
        logo: 'airline-logos/air-premia.svg',
        theme: 'sunrise',
        schedules: parseCsv(airPremiaCsv),
    },
    {
        id: 'parata',
        code: 'WE',
        name: '파라타항공',
        logo: 'airline-logos/parata-air.svg',
        theme: 'sky',
        schedules: parseCsv(parataCsv),
    },
];
