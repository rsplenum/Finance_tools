/** The page's frame: the name, the theme button, and the page. The theme follows the system until the first tap, then
 * is remembered (the boot script in DemoLayout.astro sets it before the first paint). */
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { setThemePref } from '../../theme';

const isDark = () => typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark';

export function ThemeButton() {
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(isDark()); }, []);
  const flip = () => {
    const next = !dark;
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    setThemePref(next ? 'dark' : 'light'); // the site's own theme choice, the one the privacy page names
    setDark(next);
  };
  return <button type="button" class="ghost" aria-pressed={dark} onClick={flip}>Dark</button>;
}

export function Shell({ children }: { children: ComponentChildren }) {
  return (
    <>
      <header class="bar">
        <a class="mark" href="/demo/">Arthaganit</a>
        <ThemeButton />
      </header>
      <main id="main">{children}</main>
    </>
  );
}
