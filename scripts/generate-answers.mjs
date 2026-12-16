import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom' });
try {
    const { datasets, scheduleSnapshot } = await server.ssrLoadModule('/app/data/schedules.ts');
    const { solveSchedule, evaluate } = await server.ssrLoadModule('/app/utils/game.ts');
    const answers = [];
    for (const dataset of datasets) {
        const assignments = solveSchedule(dataset);
        const result = evaluate(dataset, assignments);
        console.log(dataset.airlineName, result.completed, '/', result.total, result.score, '점', result.issues);
        if (!result.cleared || result.completed !== result.total || result.issues.length || result.loads.some(load => load.ferryCount)) {
            throw new Error(`정답 배정 검증 실패: ${dataset.id}`);
        }
        answers.push({
            datasetId: dataset.id,
            fingerprint: createHash('sha256').update(JSON.stringify(dataset)).digest('hex'),
            score: result.score, flightCount: result.total, assignments,
        });
    }
    await writeFile('app/data/weekly-answers.json', JSON.stringify({
        checkedAt: scheduleSnapshot.checkedAt, weekLabel: scheduleSnapshot.weekLabel, answers,
    }, null, 4) + '\n');
} finally {
    await server.close();
}
