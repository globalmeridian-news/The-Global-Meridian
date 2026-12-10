import { Article } from '../types/news';
import { BATCH_DEC04_TRENDING } from './batches/batch_dec04';
import { BATCH_TRENDING_ARCHIVE } from './batches/batch_trending_archive';

// Deferred archive batches loaded lazily in background after initial paint
export const ARCHIVE_ARTICLES: Article[] = [
  ...BATCH_DEC04_TRENDING,
  ...BATCH_TRENDING_ARCHIVE,
];
