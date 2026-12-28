import { parseEnv } from './settings';
export type { Settings } from './settings';
export const env = parseEnv(import.meta.env);
