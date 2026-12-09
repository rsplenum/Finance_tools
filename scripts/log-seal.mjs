// LOGS1 (D-BIZ-44): the sealed address in the accounts' log, on Rahul's computer only.
//   npm run log-seal -- key            a new secret for the Worker's LOG_SEAL (docs/CLOUDFLARE.md §4)
//   npm run log-seal -- open <sealed>  the address back from a row's `address`, with LOG_SEAL in the environment
// Open a row only for a reason the privacy page names: misuse of an account, or a lawful request. The secret never goes
// in the repo, a chat or a file; the Worker keeps its own copy as a secret.
import { openAddress } from '../worker/src/log-seal.ts';

const [what, sealed] = process.argv.slice(2);
if (what === 'key') {
  console.log(Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64'));
} else if (what === 'open' && sealed) {
  const secret = process.env.LOG_SEAL;
  if (!secret) { console.error('Set LOG_SEAL to the Worker\'s secret first, for this command only: LOG_SEAL=… npm run log-seal -- open <sealed>'); process.exit(1); }
  try { console.log(await openAddress(secret, sealed)); } catch { console.error('It does not open: a different secret, or the text was cut.'); process.exit(1); }
} else {
  console.error('npm run log-seal -- key | open <sealed>');
  process.exit(1);
}
