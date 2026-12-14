/**
 * The one mark any page reads to tell that this device is signed in (SUBS7), without opening a database: '1' in
 * localStorage while an account's session is kept here. ACCT3: the header's account links follow it, so every page
 * shows Sign in and Sign up, or Your account, from its first paint: `ACCOUNT_BOOT` runs in the head (Base.astro) and
 * marks <html data-account="in">; global.css hides the links that do not apply. Nothing here is sent anywhere.
 */
export const FLAG = 'arthaganit-account';

export function flagged(): boolean {
  try { return localStorage.getItem(FLAG) === '1'; } catch { return false; }
}
/** Sets the mark, and the header's links with it, on this page at once. */
export function flag(on: boolean) {
  try { if (on) localStorage.setItem(FLAG, '1'); else localStorage.removeItem(FLAG); } catch { /* nothing kept: the mark only saves a look */ }
  if (typeof document !== 'undefined') { if (on) document.documentElement.dataset.account = 'in'; else delete document.documentElement.dataset.account; }
}
/** The head's boot: marks the page signed in before it paints, so the header never flickers from Sign in to Your account. */
export const ACCOUNT_BOOT = `try{localStorage.getItem(${JSON.stringify(FLAG)})==='1'&&(document.documentElement.dataset.account='in')}catch(e){}`;
