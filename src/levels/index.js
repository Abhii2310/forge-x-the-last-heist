import ch1 from './ch1_showcase.js';
import ch2 from './ch2_hidden_work.js';
import ch3 from './ch3_archive_vault.js';
import { EPILOGUE } from './epilogue.js';

/** In playing order. The story ends with the third; the epilogue is not a chapter of its own. */
export const CHAPTERS = [ch1, ch2, ch3];
export { EPILOGUE };

export const chapterById = (id) => [...CHAPTERS, EPILOGUE].find((c) => c.id === id) ?? ch1;
export const chapterAfter = (id) => CHAPTERS[CHAPTERS.findIndex((c) => c.id === id) + 1] ?? null;
