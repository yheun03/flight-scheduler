import type { Dataset } from '../../app/types/scheduler';
import tutorialData from './tutorial.json';
import practiceData from './practice.json';
export const tutorial: Dataset = tutorialData;
export const practice: Dataset = practiceData;
export const sources = [{ id: 'fixture' }];
