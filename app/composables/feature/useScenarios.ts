import { datasets as existingDatasets, makeWeeklyDataset, makeLegScenario } from '~/data/schedules';
import { airlineSchedules as catalog } from '~/data/airlineSchedules';

export function useScenarios() {
    const base = useRuntimeConfig().app.baseURL;
    const airlineSchedules = catalog.map((airline) => ({ ...airline, logo: `${base}${airline.logo}` }));
    const weeklyDatasets = airlineSchedules
        .filter((airline) => airline.code === 'WE')
        .map((airline) => makeWeeklyDataset(airline.schedules, airline.code));
    const datasets = [...existingDatasets, ...weeklyDatasets].map((dataset) => {
        if (dataset.kind !== 'weekly') return dataset;
        const airline = airlineSchedules.find((airline) => airline.code === dataset.airlineCode);
        if (!airline) throw new Error(`항공사 정보를 찾을 수 없습니다: ${dataset.airlineCode}`);
        return makeLegScenario(dataset, airline);
    });
    return { datasets, airlineSchedules };
}
