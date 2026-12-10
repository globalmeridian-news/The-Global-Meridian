import { Article } from '../types/news';
import { BATCH_DEC10_TRENDING } from './batches/batch_dec10';
import { BATCH_DEC07_TRENDING } from './batches/batch_dec07';
import { BATCH_DEC06_TRENDING } from './batches/batch_dec06';
import { BATCH_DEC05_TRENDING } from './batches/batch_dec05';

// Lightweight initial news batches for instant hydration & fast first load
export const CORE_ARTICLES: Article[] = [
  ...BATCH_DEC10_TRENDING,
  ...BATCH_DEC07_TRENDING,
  ...BATCH_DEC06_TRENDING,
  ...BATCH_DEC05_TRENDING,
];
