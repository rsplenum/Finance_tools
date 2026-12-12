/** Whether the reader asked for less motion (the system's reduced-motion setting); true where it cannot be read. The one
 * check for every script that moves something by itself (TWIN-AG: Paper, the step bar's line, the top bar and the menu). */
export const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return true; } };
