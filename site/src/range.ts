/** How far along its track a slider stands, for the touch screen's drawn track (global.css, UX-71.1): every range input
 * but the film's scrubber passes `style={rangeFill(value, min, max)}`, so its track fills to the thumb. */
export const rangeFill = (value: number, min: number, max: number) => ({ '--p': `${max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0}%` });
