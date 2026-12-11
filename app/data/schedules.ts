import type { Airport, Flight, Dataset, ScheduleRow, Airline, WeekdayKey, Maintenance } from '../types/scheduler';
import networkAirports from './network-airports.json' with { type: 'json' };

export const airports: Record<string, Airport> = {
    ...networkAirports,
    PUS: { name: '부산', timeZone: 'Asia/Seoul', offset: '+09:00' },
    CTS: { name: '삿포로', timeZone: 'Asia/Tokyo', offset: '+09:00' },
    YNY: { name: '양양', timeZone: 'Asia/Seoul', offset: '+09:00' },
    HAN: { name: '하노이', timeZone: 'Asia/Ho_Chi_Minh', offset: '+07:00' },
    SZX: { name: '선전', timeZone: 'Asia/Shanghai', offset: '+08:00' },
    ICN: { name: '인천', timeZone: 'Asia/Seoul', offset: '+09:00' },
    GMP: { name: '김포', timeZone: 'Asia/Seoul', offset: '+09:00' },
    CJU: { name: '제주', timeZone: 'Asia/Seoul', offset: '+09:00' },
    KIX: { name: '오사카', timeZone: 'Asia/Tokyo', offset: '+09:00' },
    FUK: { name: '후쿠오카', timeZone: 'Asia/Tokyo', offset: '+09:00' },
    NRT: { name: '도쿄', timeZone: 'Asia/Tokyo', offset: '+09:00' },
    TAK: { name: '다카마쓰', timeZone: 'Asia/Tokyo', offset: '+09:00' },
    YGJ: { name: '요나고', timeZone: 'Asia/Tokyo', offset: '+09:00' },
    DYG: { name: '장가계', timeZone: 'Asia/Shanghai', offset: '+08:00' },
    DAD: { name: '다낭', timeZone: 'Asia/Ho_Chi_Minh', offset: '+07:00' },
    CXR: { name: '나트랑', timeZone: 'Asia/Ho_Chi_Minh', offset: '+07:00' },
    GUM: { name: '괌', timeZone: 'Pacific/Guam', offset: '+10:00' },
    LAX: { name: '로스앤젤레스', timeZone: 'America/Los_Angeles', offset: '-08:00' },
    SFO: { name: '샌프란시스코', timeZone: 'America/Los_Angeles', offset: '-08:00' },
    EWR: { name: '뉴욕', timeZone: 'America/New_York', offset: '-05:00' },
    IAD: { name: '워싱턴', timeZone: 'America/New_York', offset: '-05:00' },
    HNL: { name: '호놀룰루', timeZone: 'Pacific/Honolulu', offset: '-10:00' },
    BKK: { name: '방콕', timeZone: 'Asia/Bangkok', offset: '+07:00' },
    HKG: { name: '홍콩', timeZone: 'Asia/Hong_Kong', offset: '+08:00' },
};
export const sources = [
    {
        id: 'network-week',
        title: '11월 16일~22일 정기편의 현지 예정 시각',
        sourceUrl: 'https://www.flightradar24.com/data/flights',
        checkedAt: '2026-11-23',
        appliesTo: '2026-11-16 ~ 2026-11-22',
        status: '편명별 기준 주간 자료',
        note: '운항 편명 화면에서 자료를 확인할 수 있습니다. 출도착 시각이 확인된 반대 방향 편을 게임용 왕복으로 연결합니다.',
    },
    {
        id: 'weekly-catalog',
        title: '항공사별 주간 운항 편명 데이터',
        sourceUrl: 'https://nowboarding.kr/',
        checkedAt: '2026-11-20',
        appliesTo: '2026-11-20 기준 동계 운항',
        status: '현재 주간 기준',
        note: '파라타항공, 에어프레미아 편명, 운항 요일과 현지 시각을 항공사 공지 및 공항 운항 자료와 대조했습니다.',
    },
    {
        id: 'airpremia-fleet-20261122',
        title: '에어프레미아 항공기 등록 정보',
        sourceUrl: 'https://b787register.co.uk/operator.php?operator=Air+Premia',
        checkedAt: '2026-11-22',
        appliesTo: '에어프레미아 B787-9 9대',
        status: '현행 등록 정보 대조 완료',
        note: '현행 B787-9 9대의 등록기호와 운항 상태를 대조했습니다.',
    },
    {
        id: 'airpremia-icn-20261122',
        title: '인천공항 2026.11.22 에어프레미아 출발편',
        sourceUrl: 'https://nowboarding.kr/airport/icn/departures',
        checkedAt: '2026-11-22',
        appliesTo: '2026-11-22 인천 출발 운항편',
        status: '공항 운항 자료 대조 완료',
        note: 'YP103 일요일 운항을 포함해 11월 22일 편명, 목적지와 예정 출발 시각을 대조했습니다. 일정 변경된 YP135는 당일 운항에서 제외했습니다.',
    },
    {
        id: 'airportal',
        title: '항공정보포털 항공사 스케줄',
        sourceUrl: 'https://www.airportal.go.kr/airline/airplaneSchedule.do',
        checkedAt: '2026-11-20',
        appliesTo: '기준 주간 미확보',
        status: '조회 결과 미확보',
        note: '페이지는 열리지만 항공편 행이 없는 동적 조회 화면. 공식 주간 시간표로 사용하지 않음.',
    },
];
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
const weekdayNames = ['일', '월', '화', '수', '목', '금', '토'];
const weekStart = Date.parse('2026-11-16T00:00:00+09:00');
const weekEnd = Date.parse('2026-11-23T00:00:00+09:00');
function flight(
    id: string,
    number: string,
    from: string,
    to: string,
    date: string,
    dep: string,
    arrivalDate: string,
    arr: string,
    sourceId: string,
): Flight {
    const origin = airports[from],
        destination = airports[to];
    const weekday = weekdayNames[new Date(`${date}T12:00:00+09:00`).getDay()];
    return {
        id,
        number,
        from,
        to,
        departureDate: date,
        weekday: weekday || '',
        departureLocal: dep,
        arrivalDate,
        arrivalLocal: arr,
        departureTimeZone: origin?.timeZone || '',
        arrivalTimeZone: destination?.timeZone || '',
        scheduledDeparture: origin?.offset ? `${date}T${dep}:00${origin.offset}` : '',
        scheduledArrival: destination?.offset ? `${arrivalDate}T${arr}:00${destination.offset}` : null,
        timeType: 'scheduled',
        sourceId,
    };
}
function makeDataset(
    id: string,
    name: string,
    kind: string,
    rows: string[][],
    options: Pick<Dataset, 'aircraft' | 'rules' | 'airlineName' | 'airlineCode' | 'difficulty' | 'description'> & {
        boundaryHours?: number;
    },
): Dataset {
    const scenarioAircraft = options.aircraft;
    const scenarioRules = options.rules || rules;
    const flights: Flight[] = [];
    const rotations = rows.map((r, i) => {
        if (r.length < 10) throw new Error(`왕복편 데이터가 불완전합니다: ${id}, ${i}`);
        const [
            date,
            base,
            destination,
            out,
            back,
            dep,
            arr,
            returnDate,
            returnDep,
            returnArr,
            sourceOut = 'trip-list',
            sourceBack = sourceOut,
            outboundArrivalDate = date,
            inboundArrivalDate = returnDate,
        ] = r as [string, string, string, string, string, string, string, string, string, string, ...string[]];
        const key = `${id}-${i + 1}`;
        flights.push(flight(`${key}-out`, out, base, destination, date, dep, outboundArrivalDate, arr, sourceOut));
        flights.push(
            flight(
                `${key}-back`,
                back,
                destination,
                base,
                returnDate,
                returnDep,
                inboundArrivalDate,
                returnArr,
                sourceBack,
            ),
        );
        return {
            id: key,
            outboundId: `${key}-out`,
            inboundId: `${key}-back`,
            turnaroundMinutes: scenarioRules.turnaroundMinutes,
            required: true,
            pairingStatus: '공항, 날짜, UTC 순서로 명시적 연결. 실제 기체 연속 운항을 의미하지 않음.',
        };
    });
    const maintenance: Maintenance[] = [];
    return {
        id,
        name,
        kind,
        weekStart,
        weekEnd,
        flights,
        rotations,
        aircraft: scenarioAircraft,
        rules: scenarioRules,
        maintenance,
        airlineName: options.airlineName,
        airlineCode: options.airlineCode,
        difficulty: options.difficulty || '하 난이도',
        description: options.description || '',
        boundaries: scenarioAircraft.map((a) => ({
            aircraftId: a.id,
            previous: { airport: a.startAirport, arrival: weekStart - 3600000, ready: weekStart },
            next: {
                airport: a.startAirport,
                departure: weekEnd + (options.boundaryHours || 12) * 3600000,
            },
        })),
    };
}
const premiaRegistrations = ['HL8701', 'HL8702', 'HL8703', 'HL8704', 'HL8517', 'HL8516', 'HL8387', 'HL8388', 'HL8389'];
const premiaAircraft = premiaRegistrations.map((id, i) => ({
    id,
    startAirport: 'ICN',
    initialHours: [8, 5, 7, 6, 9, 4, 8, 5, 7][i] ?? 0,
    initialCycles: [2, 2, 4, 2, 4, 2, 2, 4, 2][i] ?? 0,
}));
const premiaRules = {
    ...rules,
    turnaroundMinutes: 60,
    destinationMinimumMinutes: 60,
    reserveMinutes: 60,
    maxHours: 110,
    maxCycles: 28,
    fuelPerHour: 780,
    reservePerHour: 190,
    activationCost: 220,
    maintenanceCost: 300,
};
const dateAt = (dayIndex: number, offset = 0) =>
    new Date(Date.UTC(2026, 10, 16 + dayIndex + offset)).toISOString().slice(0, 10);
const premiaRows: string[][] = [];
function addPremiaRotation(
    day: number,
    config: {
        destination: string;
        out: string;
        back: string;
        outDep: string;
        outArr: string;
        backDep: string;
        backArr: string;
        outArrivalOffset?: number;
        backArrivalOffset?: number;
    },
    returnOffset = 0,
) {
    const departureDate = dateAt(day);
    const returnDate = dateAt(day, returnOffset);
    premiaRows.push([
        departureDate,
        'ICN',
        config.destination,
        config.out,
        config.back,
        config.outDep,
        config.outArr,
        returnDate,
        config.backDep,
        config.backArr,
        'weekly-catalog',
        'weekly-catalog',
        dateAt(day, config.outArrivalOffset || 0),
        dateAt(day, returnOffset + (config.backArrivalOffset || 0)),
    ]);
}
const premiaRoutes = {
    nrt1: {
        destination: 'NRT',
        out: 'YP731',
        back: 'YP732',
        outDep: '08:45',
        outArr: '11:20',
        backDep: '12:30',
        backArr: '15:20',
    },
    nrt2: {
        destination: 'NRT',
        out: 'YP735',
        back: 'YP736',
        outDep: '13:55',
        outArr: '16:30',
        backDep: '17:40',
        backArr: '20:25',
    },
    lax1: {
        destination: 'LAX',
        out: 'YP101',
        back: 'YP102',
        outDep: '13:20',
        outArr: '07:20',
        backDep: '09:50',
        backArr: '16:20',
        backArrivalOffset: 1,
    },
    lax2: {
        destination: 'LAX',
        out: 'YP103',
        back: 'YP104',
        outDep: '22:20',
        outArr: '16:20',
        backDep: '09:50',
        backArr: '16:20',
        backArrivalOffset: 1,
    },
    sfo: {
        destination: 'SFO',
        out: 'YP111',
        back: 'YP112',
        outDep: '19:45',
        outArr: '13:20',
        backDep: '15:20',
        backArr: '21:20',
        backArrivalOffset: 1,
    },
    ewr: {
        destination: 'EWR',
        out: 'YP131',
        back: 'YP132',
        outDep: '21:40',
        outArr: '21:15',
        backDep: '23:15',
        backArr: '04:55',
        backArrivalOffset: 2,
    },
    iad: {
        destination: 'IAD',
        out: 'YP135',
        back: 'YP136',
        outDep: '21:05',
        outArr: '20:35',
        backDep: '23:35',
        backArr: '05:25',
        backArrivalOffset: 2,
    },
    hnl: {
        destination: 'HNL',
        out: 'YP151',
        back: 'YP152',
        outDep: '22:50',
        outArr: '11:50',
        backDep: '14:20',
        backArr: '20:10',
        backArrivalOffset: 1,
    },
    bkk: {
        destination: 'BKK',
        out: 'YP601',
        back: 'YP602',
        outDep: '17:15',
        outArr: '21:25',
        backDep: '22:55',
        backArr: '06:35',
        backArrivalOffset: 1,
    },
    hkg: {
        destination: 'HKG',
        out: 'YP801',
        back: 'YP802',
        outDep: '09:15',
        outArr: '12:05',
        backDep: '13:40',
        backArr: '18:20',
    },
};
[0, 1, 2, 3, 4, 5, 6].forEach((day) => {
    addPremiaRotation(day, premiaRoutes.nrt1);
    addPremiaRotation(day, premiaRoutes.lax1);
});
[4, 5, 6].forEach((day) => addPremiaRotation(day, premiaRoutes.nrt2));
addPremiaRotation(2, premiaRoutes.lax2, 1);
addPremiaRotation(4, premiaRoutes.lax2, 2);
addPremiaRotation(6, premiaRoutes.lax2, 2);
(
    [
        [2, 1],
        [4, 1],
        [5, 1],
        [6, 1],
    ] as const
).forEach(([day, offset]) => addPremiaRotation(day, premiaRoutes.sfo, offset));
[1, 2, 3, 4, 5, 6].forEach((day) => addPremiaRotation(day, premiaRoutes.ewr));
[0, 2, 4].forEach((day) => addPremiaRotation(day, premiaRoutes.iad));
[2, 4, 6].forEach((day) => addPremiaRotation(day, premiaRoutes.hnl));
[0, 3, 4, 6].forEach((day) => addPremiaRotation(day, premiaRoutes.bkk));
[0, 1, 2, 4, 6].forEach((day) => addPremiaRotation(day, premiaRoutes.hkg));
export const airPremia = makeDataset('airpremia-weekly-20261122-v2', '에어프레미아 주간 운항', 'weekly', premiaRows, {
    aircraft: premiaAircraft,
    rules: premiaRules,
    airlineName: '에어프레미아',
    airlineCode: 'YP',
    difficulty: '최하 난이도',
    description: '2026.11.22 재검증 중, 장거리 주간 운항',
    boundaryHours: 72,
});
export function makeWeeklyDataset(schedules: ScheduleRow[], code: string) {
    if (code !== 'WE') throw new Error(`주간 시나리오가 없는 항공사입니다: ${code}`);
    const pairs: Record<number, number> = {
        501: 502,
        503: 504,
        511: 512,
        513: 514,
        531: 532,
        201: 202,
        205: 206,
        271: 272,
        853: 854,
        6501: 6502,
        6503: 6504,
        6702: 6701,
        6704: 6703,
    };
    const date = (offset: number) => new Date(Date.UTC(2026, 10, 16 + offset)).toISOString().slice(0, 10);
    const weekdays: WeekdayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    const rows: string[][] = [];
    for (const [day, weekday] of weekdays.entries()) {
        for (const out of schedules) {
            if (out[weekday] !== '1') continue;
            const outNumber = Number(out.flight_number.slice(2));
            const returnNumber = pairs[outNumber] ? code + pairs[outNumber] : out.return_flight;
            if (!returnNumber) continue;
            const [arrival = '', arrivalOffset = '0'] = out.arrival_time_local.split('+');
            const returnWeekday = weekdays[(day + Number(arrivalOffset)) % 7];
            if (!returnWeekday) continue;
            const back = schedules.find((row) => row.flight_number === returnNumber && row[returnWeekday] === '1');
            if (!back) throw new Error(`복편 시간표가 없습니다: ${returnNumber}`);
            const [returnArrival = '', returnOffset = '0'] = back.arrival_time_local.split('+');
            const returnDay = day + Number(arrivalOffset);
            rows.push([
                date(day),
                out.origin_code,
                out.destination_code,
                out.flight_number,
                back.flight_number,
                outNumber === 201 && day === 0 ? '19:05' : out.departure_time_local,
                arrival,
                date(returnDay),
                back.departure_time_local,
                returnArrival,
                'weekly-catalog',
                'weekly-catalog',
                date(returnDay),
                date(returnDay + Number(returnOffset)),
            ]);
        }
    }
    const bases = ['ICN', 'ICN', 'ICN', 'ICN', 'ICN', 'ICN', 'GMP', 'CJU'];
    return makeDataset('parata-weekly-20261122-v1', '파라타항공 주간 운항', 'weekly', rows, {
        airlineName: '파라타항공',
        airlineCode: 'WE',
        difficulty: '최하 난이도',
        aircraft: bases.map((startAirport, index) => ({
            id: 'WE0' + (index + 1),
            model: null,
            startAirport,
            initialHours: 0,
            initialCycles: 0,
        })),
        rules: { ...rules, turnaroundMinutes: 30, maxHours: 140, maxCycles: 60 },
        boundaryHours: 24,
        description: '11월 16일~22일 출발 왕복편 / 동계 기본 시간표 기준',
    });
}
export const datasets = [airPremia];

// Expand by the departure airport's local service date, including overseas starts.
export function makeLegScenario(base: Dataset, airline: Airline): Dataset {
    const records = new Map<string, Flight>();
    const date = (day: number) => new Date(Date.UTC(2026, 10, 16 + day)).toISOString().slice(0, 10);
    function put(f: Flight) {
        const id = [f.departureDate, f.number, f.from, f.to].join('-');
        records.set(id, { ...f, id });
    }
    const weekdays: WeekdayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    for (const row of airline.schedules) {
        for (const [day, key] of weekdays.entries()) {
            if (!(row.days ? row.days.includes('월화수목금토일'.charAt(day)) : row[key] === '1')) continue;
            const [arrival = '', suffix] = row.arrival_time_local.split('+');
            const offset = row.days ? row.arrivalOffset : Number(suffix || 0);
            const f = flight(
                '',
                row.flight_number,
                row.origin_code,
                row.destination_code,
                date(day),
                row.departure_time_local,
                date(day + (offset || 0)),
                arrival,
                row.sources?.join(', ') || 'weekly-catalog',
            );
            if (offset == null) f.scheduledArrival = null;
            put(f);
        }
    }
    for (const f of base.flights) {
        if (f.departureDate < date(0) || f.departureDate > date(6)) continue;
        const key = [f.departureDate, f.number, f.from, f.to].join('-');
        const existing = records.get(key);
        if (!existing || f.sourceId.includes('20261122')) put(f);
    }
    const flights: Flight[] = [],
        pending: Flight[] = [];
    for (const f of records.values()) {
        if (Date.parse(f.scheduledArrival || '') > Date.parse(f.scheduledDeparture)) flights.push(f);
        else pending.push(f);
    }
    flights.sort((a, b) => Date.parse(a.scheduledDeparture) - Date.parse(b.scheduledDeparture));
    return {
        ...base,
        airportLocations: networkAirports,
        id: base.id + '-legs',
        description: '11월 16일~22일 현지 출발 정기편',
        flights,
        pending,
        rotations: flights.map((f) => ({
            id: f.id,
            outboundId: f.id,
            required: true,
            turnaroundMinutes: base.rules.destinationMinimumMinutes,
        })),
    };
}
