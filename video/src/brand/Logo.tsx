import { useId, type CSSProperties } from 'react';

/** Arthaganit's mark, the Balanced A-Prism: an A whose crossbar is a level beam. Whole numbers on a 64 grid, the level edges on
    multiples of 4, so it stays sharp at 16, 48 and 96. `public/assets/arthaganit-logo.svg` is the same drawing. */
export const INK = 'M24 4H40L61 60H50L47 52H17L14 60H3ZM32 12L26 28H38ZM23 36L20 44H44L41 36Z', BEAM = 'M20 44H44L47 52H17Z';
const THEMES = { light: ['#0E2442', '#10B981'], dark: ['#FFFFFF', '#10B981'], deboss: ['#0D2444', '#0D2444'] } as const;

/** `light` for paper, `dark` for obsidian, `deboss` pressed into the navy board: one colour, a shade inside its upper edge, light on its lower lip.
    The beam is its own path over the ink: joined to it, the even-odd rule would cut it out. Below 40 px the beam is a hair deeper, so it holds its weight. */
export const Logo = ({ size, theme = 'light', style }: { size: number; theme?: keyof typeof THEMES; style?: CSSProperties }) => {
  const id = useId().replace(/[^\w-]/g, ''), [ink, beam] = THEMES[theme], pressed = theme === 'deboss';
  return <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="geometricPrecision" style={{ flex: 'none', display: 'block', overflow: 'visible', ...style }}>
    {pressed && <filter id={id} x="-10%" y="-10%" width="120%" height="125%" colorInterpolationFilters="sRGB">
      <feOffset in="SourceAlpha" dy="1.1" result="low" /><feComposite in="low" in2="SourceAlpha" operator="out" result="lip" /><feFlood floodColor="#A9C6EE" floodOpacity=".6" /><feComposite in2="lip" operator="in" result="light" />
      <feGaussianBlur in="SourceAlpha" stdDeviation=".9" /><feOffset dy="1.5" result="deep" /><feComposite in="SourceAlpha" in2="deep" operator="out" result="wall" /><feFlood floodColor="#030A14" floodOpacity=".9" /><feComposite in2="wall" operator="in" result="shade" />
      <feMerge><feMergeNode in="light" /><feMergeNode in="SourceGraphic" /><feMergeNode in="shade" /></feMerge>
    </filter>}
    <g filter={pressed ? `url(#${id})` : undefined}><path d={INK} fillRule="evenodd" fill={ink} /><path d={size < 40 ? 'M20 44H44L47.4 53H16.6Z' : BEAM} fill={beam} /></g>
  </svg>;
};
