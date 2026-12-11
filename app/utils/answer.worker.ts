import { solveSchedule } from './game';

self.onmessage = ({ data }: MessageEvent<{ dataset: import('../types/scheduler').Dataset; current: import('../types/scheduler').Assignment[] }>) => {
    try {
        self.postMessage({ plan: solveSchedule(data.dataset, data.current) });
    } catch (error) {
        self.postMessage({ error: error instanceof Error ? error.message : '배정안을 계산하지 못했습니다.' });
    }
};
