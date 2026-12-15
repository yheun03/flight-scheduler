import { datasets } from '~/data/schedules';
import { airlineSchedules as catalog } from '~/data/airlineSchedules';

export function useScenarios() {
    const base = useRuntimeConfig().app.baseURL;
    const airlineSchedules = catalog.map((airline) => ({ ...airline, logo: `${base}${airline.logo}` }));
    return { datasets, airlineSchedules };
}
