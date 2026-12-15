export interface Airport {
    name: string;
    timeZone?: string;
    offset?: string;
    coordinates?: number[];
}
export interface Flight {
    id: string;
    number: string;
    from: string;
    to: string;
    departureDate: string;
    weekday: string;
    departureLocal: string;
    arrivalDate: string;
    arrivalLocal: string;
    departureTimeZone: string;
    arrivalTimeZone: string;
    scheduledDeparture: string;
    scheduledArrival: string | null;
    timeType: string;
    sourceId: string;
}
export interface Rotation {
    id: string;
    outboundId: string;
    inboundId?: string;
    turnaroundMinutes: number;
    required: boolean;
    pairingStatus?: string;
}
export interface Block extends Rotation {
    single: boolean;
    outbound: Flight;
    inbound: Flight;
    start: number;
    outEnd: number;
    inStart: number;
    arrival: number;
    end: number;
    hours: number;
    cycles: number;
}
export interface Aircraft {
    id: string;
    startAirport: string;
    initialHours: number;
    initialCycles: number;
    model?: string | null;
}
export interface Rules {
    turnaroundMinutes: number;
    destinationMinimumMinutes: number;
    reserveMinutes: number;
    maxHours: number;
    maxCycles: number;
    fuelPerHour: number;
    reservePerHour: number;
    reservePerCycle: number;
    activationCost: number;
    maintenanceCost: number;
}
export interface Maintenance {
    id: string;
    aircraftId: string;
    airport: string;
    start: number;
    end: number;
}
export interface Boundary {
    aircraftId: string;
    previous: { airport: string; arrival: number; ready: number };
    next: { airport: string; departure: number };
}
export interface Dataset {
    id: string;
    name: string;
    kind: string;
    weekStart: number;
    weekEnd: number;
    flights: Flight[];
    rotations: Rotation[];
    aircraft: Aircraft[];
    rules: Rules;
    maintenance: Maintenance[];
    airlineName: string;
    airlineCode: string;
    difficulty: string;
    description: string;
    boundaries: Boundary[];
    airportLocations?: Record<string, Airport>;
    pending?: Flight[];
}
export interface Assignment {
    rotationId: string;
    aircraftId: string;
    ferryFrom?: string;
    ferryAfter?: boolean;
}
export interface Ferry {
    id: string;
    aircraftId: string;
    from: string;
    to: string;
    start: number;
    arrival: number;
    end: number;
    active: boolean;
    manual?: boolean;
    minutes: number;
    previous?: string;
}
export interface Issue {
    code: string;
    message: string;
    aircraftId?: string | null;
    blockId?: string;
}
export interface Save {
    version: number;
    datasetId: string;
    assignments: Assignment[];
    playId: string;
    repeat: boolean;
    savedAt: string;
}
export interface ScheduleRow {
    source_ids?: string;
    note?: string;
    flight_number: string;
    origin_code: string;
    destination_code: string;
    origin_name?: string;
    destination_name?: string;
    departure_time_local: string;
    arrival_time_local: string;
    return_flight?: string;
    weekly_frequency?: number;
    mon?: string;
    tue?: string;
    wed?: string;
    thu?: string;
    fri?: string;
    sat?: string;
    sun?: string;
    days?: string;
    arrivalOffset?: number | null;
    complete?: boolean;
    sources?: string[];
}
export interface Airline {
    id: string;
    code: string;
    name: string;
    logo: string;
    theme: string;
    schedules: ScheduleRow[];
}
export interface Route {
    key: string;
    from: string;
    to: string;
    origin: string;
    destination: string;
    flights: (ScheduleRow & { days: string })[];
    days: Set<string>;
    pattern?: string;
}
export type WeekdayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
