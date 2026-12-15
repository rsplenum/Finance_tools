/** The theme for the concept demos: it lives in <html data-theme>, set before the first paint by the layout's boot
 * script, and is kept only through the site's own setThemePref (the 'app-theme' key the privacy page names). */
import { useEffect, useState } from 'preact/hooks';
import { setThemePref } from '../../../theme';

export type Mode = 'light' | 'dark';
const read = (): Mode => (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

export function useTheme(): [Mode, () => void] {
  const [mode, setMode] = useState<Mode>('light');
  useEffect(() => setMode(read()), []);
  const flip = () => {
    const next: Mode = read() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    setThemePref(next);
    setMode(next);
  };
  return [mode, flip];
}
