import { Article } from '../types/news';
import { AUTHORS } from './authors';
import { CORE_ARTICLES } from './coreNews';
import { ARCHIVE_ARTICLES } from './archiveNews';

export { AUTHORS, CORE_ARTICLES, ARCHIVE_ARTICLES };

export const INITIAL_ARTICLES: Article[] = [
  ...CORE_ARTICLES,
  ...ARCHIVE_ARTICLES,
];
