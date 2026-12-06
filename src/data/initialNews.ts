import { Article } from '../types/news';
import { AUTHORS } from './authors';
import { BATCH_DEC06_TRENDING } from './batches/batch_dec06';
import { BATCH_DEC05_TRENDING } from './batches/batch_dec05';
import { BATCH_DEC04_TRENDING } from './batches/batch_dec04';
import { BATCH_NOV29_TRENDING } from './batches/batch_nov29';
import { BATCH_NOV28_TRENDING } from './batches/batch_nov28';
import { BATCH_NOV27_TRENDING } from './batches/batch_nov27';
import { BATCH_NOV26_TRENDING } from './batches/batch_nov26';
import { BATCH_NOV25_TRENDING } from './batches/batch_nov25';
import { BATCH_NOV24_TRENDING } from './batches/batch_nov24';
import { BATCH_NOV23_TRENDING } from './batches/batch_nov23';
import { BATCH_NOV22_TRENDING } from './batches/batch_nov22';
import { BATCH_NOV21_TRENDING } from './batches/batch_nov21';
import { BATCH_NOV20_TRENDING } from './batches/batch_nov20';
import { BATCH_NOV19_TRENDING } from './batches/batch_nov19';
import { BATCH_0_TRENDING_NOV18 } from './batches/batch0_trending_nov18';
import { BATCH_1_ARTICLES } from './batches/batch1_latest';
import { BATCH_2_ARTICLES } from './batches/batch2_nov16';
import { BATCH_3_ARTICLES } from './batches/batch3_nov15';
import { BATCH_4_ARTICLES } from './batches/batch4_nov14';
import { BATCH_5A_ARTICLES } from './batches/batch5a_oct';
import { BATCH_5B_ARTICLES } from './batches/batch5b_oct';

export { AUTHORS };

export const INITIAL_ARTICLES: Article[] = [
  ...BATCH_DEC06_TRENDING,
  ...BATCH_DEC05_TRENDING,
  ...BATCH_DEC04_TRENDING,
  ...BATCH_NOV29_TRENDING,
  ...BATCH_NOV28_TRENDING,
  ...BATCH_NOV27_TRENDING,
  ...BATCH_NOV26_TRENDING,
  ...BATCH_NOV25_TRENDING,
  ...BATCH_NOV24_TRENDING,
  ...BATCH_NOV23_TRENDING,
  ...BATCH_NOV22_TRENDING,
  ...BATCH_NOV21_TRENDING,
  ...BATCH_NOV20_TRENDING,
  ...BATCH_NOV19_TRENDING,
  ...BATCH_0_TRENDING_NOV18,
  ...BATCH_1_ARTICLES,
  ...BATCH_2_ARTICLES,
  ...BATCH_3_ARTICLES,
  ...BATCH_4_ARTICLES,
  ...BATCH_5A_ARTICLES,
  ...BATCH_5B_ARTICLES,
];
