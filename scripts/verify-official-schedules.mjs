import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import official from '../tests/fixtures/official-international-20261215.json' with { type: 'json' };

const server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom' });
try {
    const { datasets } = await server.ssrLoadModule('/app/data/schedules.ts');
    const domesticAirports = new Set(['GMP', 'CJU', 'YNY']);
    const actual = datasets.flatMap(dataset => dataset.flights.filter(flight =>
        !domesticAirports.has(flight.from) || !domesticAirports.has(flight.to)));
    const flights = new Map(actual.map(flight => [flight.id, flight]));
    const verified = [];
    const start = Date.parse(`${official.weekStartDate}T00:00:00Z`);
    for (const row of official.rows) {
        for (let day = 0; day < 7; day++) {
            const date = new Date(start + day * 86400000).toISOString().slice(0, 10);
            if (!row.days.includes(String(day + 1)) || row.excludedDates?.includes(date)) continue;
            const times = { ...row, ...row.overrides?.[date] };
            const [arrival, offset = '0'] = times.arrival.split('+');
            const arrivalDate = new Date(start + (day + Number(offset)) * 86400000).toISOString().slice(0, 10);
            const id = `${date}-${row.number}-${row.origin}-${row.destination}`;
            const flight = flights.get(id);
            assert.ok(flight, `공식 시간표 운항편 누락: ${id}`);
            assert.equal(flight.departureLocal, times.departure, `${id} 출발 시각`);
            assert.equal(flight.arrivalLocal, arrival, `${id} 도착 시각`);
            assert.equal(flight.arrivalDate, arrivalDate, `${id} 도착 날짜`);
            assert.ok(flight.sourceId.split(', ').includes(times.sourceId), `${id} 공식 출처 연결`);
            assert.ok(!verified.some(item => item.id === id), `공식 대조표 중복: ${id}`);
            verified.push({ id, airline: row.airline, date, number: row.number, from: row.origin, to: row.destination,
                departure: times.departure, arrival: times.arrival, arrivalDate, sourceId: times.sourceId });
        }
    }
    assert.equal(verified.length, actual.length, '공식 표에 없는 국제선이 데이터에 포함됐습니다.');
    assert.equal(verified.filter(flight => flight.airline === 'YP').length, 114);
    assert.equal(verified.filter(flight => flight.airline === 'WE').length, 110);
    verified.sort((a, b) => a.id.localeCompare(b.id));
    const header = 'airline,departure_date,flight_number,origin,destination,departure_local,arrival_local,arrival_date,status,official_source_id';
    const lines = verified.map(flight => [flight.airline, flight.date, flight.number, flight.from, flight.to,
        flight.departure, flight.arrival, flight.arrivalDate, 'verified', flight.sourceId].join(','));
    await writeFile('docs/qa/official-international-20261215.csv', [header, ...lines].join('\n') + '\n');
    console.log('공식 국제선 대조 완료: 에어프레미아 114/114편, 파라타항공 110/110편, 차이 0건');
} finally {
    await server.close();
}
