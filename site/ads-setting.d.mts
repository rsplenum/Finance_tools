export type AdsSetting = { publisher: string | null; slot: string | null };
export const TEST_ADS: Readonly<{ publisher: string; slot: string }>;
export function adsSetting(file: AdsSetting, env?: Record<string, string | undefined>): AdsSetting;
