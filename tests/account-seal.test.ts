/**
 * SUBS7: the workspace sealed on the device. A record comes back whole (a PDF's bytes too) only under its own key and its
 * own server name; the server name says nothing and is the same for one key; the recovery code reads as typed, opens
 * only its own workspace, and the passkey's secret likewise. "Download everything" holds every client's folder.
 */
import { describe, expect, it } from 'vitest';
import type { WorkRecord } from '../site/src/clients/store';
import { workspaceZip } from '../site/src/account/export';
import {
  CODE_LENGTH, b64u, keysOf, newRecoveryCode, newWorkspaceKey, openRecord, readRecoveryCode, recoveryHalves, sealRecord, sidOf,
  unwrapByCode, unwrapByPasskey, wrapByCode, wrapByPasskey,
} from '../site/src/account/seal';

const pdf = Uint8Array.from({ length: 5000 }, (_, i) => (i * 37) & 255);
const rec = (id: string, body: unknown, kind: WorkRecord['kind'] = 'client', client = id): WorkRecord => ({ id, kind, client, updated: '2026-11-30T10:00:00.000Z', version: 3, body });

describe('a record sealed', () => {
  it('opens whole under its key and name, bytes and all', async () => {
    const k = await keysOf(newWorkspaceKey()), r = rec('file:p1', { project: 'p1', name: 'Sharma Traders DSCR', pdf }, 'file', 'c1');
    const { sid, blob } = await sealRecord(k, r);
    expect(sid).toMatch(/^[0-9a-f]{64}$/);
    expect(blob).toMatch(/^[\w-]+$/);
    expect(blob).not.toContain('Sharma');
    const back = await openRecord(k, sid, blob);
    expect(back).toEqual(r);
    expect((back.body as { pdf: Uint8Array }).pdf).toBeInstanceOf(Uint8Array);
  });
  it('is the same name each time for one key, another for another key', async () => {
    const a = await keysOf(newWorkspaceKey()), b = await keysOf(newWorkspaceKey());
    expect(await sidOf(a, 'firm')).toBe(await sidOf(a, 'firm'));
    expect(await sidOf(a, 'firm')).not.toBe(await sidOf(b, 'firm'));
  });
  it('refuses another key, another name, and a changed letter', async () => {
    const k = await keysOf(newWorkspaceKey()), other = await keysOf(newWorkspaceKey()), r = rec('c1', { name: 'A client' });
    const { sid, blob } = await sealRecord(k, r), two = await sealRecord(k, rec('c2', { name: 'Another' }));
    await expect(openRecord(other, sid, blob)).rejects.toThrow();
    await expect(openRecord(k, two.sid, blob)).rejects.toThrow();
    const bad = b64u.dec(blob); bad[30] ^= 1;
    await expect(openRecord(k, sid, b64u.enc(bad))).rejects.toThrow();
  });
});

describe('the recovery code', () => {
  it('is 25 of Crockford\'s letters in five groups, never the same twice', () => {
    const codes = Array.from({ length: 400 }, newRecoveryCode);
    for (const c of codes) expect(c).toMatch(/^([0-9A-HJKMNP-TV-Z]{5}-){4}[0-9A-HJKMNP-TV-Z]{5}$/);
    expect(new Set(codes).size).toBe(codes.length);
    expect(new Set(codes.join('').replace(/-/g, '')).size).toBe(32);
  });
  it('reads as typed: any case, spaces or dashes, O for 0 and I or L for 1; refuses a short code or a U', () => {
    expect(readRecoveryCode('abcde fghjk-mnpqr stvwx yz01o')).toBe('ABCDEFGHJKMNPQRSTVWXYZ010');
    expect(readRecoveryCode('il000-00000-00000-00000-00000')).toBe('1100000000000000000000000');
    expect(readRecoveryCode('ABCDE-FGHJK-MNPQR-STVWX-YZ01')).toBeUndefined();
    expect(readRecoveryCode('ABCDE-FGHJK-MNPQR-STVWX-YZ01U')).toBeUndefined();
    expect(CODE_LENGTH).toBe(25);
  });
  it('gives the same halves as typed or as shown, and opens only its own workspace', async () => {
    const key = newWorkspaceKey(), code = newRecoveryCode(), wrapped = await wrapByCode(key, code);
    expect((await recoveryHalves(code.toLowerCase().replace(/-/g, ' '))).auth).toBe((await recoveryHalves(code)).auth);
    expect(b64u.dec((await recoveryHalves(code)).auth)).toHaveLength(32);
    expect(await unwrapByCode(wrapped, code.toLowerCase())).toEqual(key);
    await expect(unwrapByCode(wrapped, newRecoveryCode())).rejects.toThrow();
  });
  it('wraps by the passkey\'s secret, opened only by the same secret', async () => {
    const key = newWorkspaceKey(), prf = crypto.getRandomValues(new Uint8Array(32)), w = await wrapByPasskey(key, prf);
    expect(await unwrapByPasskey(w, prf)).toEqual(key);
    await expect(unwrapByPasskey(w, crypto.getRandomValues(new Uint8Array(32)))).rejects.toThrow();
  });
});

/** The files in a zip stored as they are: each local header's name and bytes. */
function unzip(z: Uint8Array): Map<string, Uint8Array> {
  const v = new DataView(z.buffer, z.byteOffset, z.byteLength), out = new Map<string, Uint8Array>();
  for (let at = 0; v.getUint32(at, true) === 0x04034b50;) {
    const size = v.getUint32(at + 18, true), n = v.getUint16(at + 26, true), x = v.getUint16(at + 28, true);
    const name = new TextDecoder().decode(z.subarray(at + 30, at + 30 + n));
    out.set(name, z.subarray(at + 30 + n + x, at + 30 + n + x + size));
    at += 30 + n + x + size;
  }
  return out;
}

describe('everything in one zip', () => {
  it('holds a folder a client with its card, each project with its versions, its latest PDF, and the whole workspace', () => {
    const rs: WorkRecord[] = [
      rec('c1', { name: 'Sharma Traders', trade: 'Grocery', place: 'Pune' }),
      rec('c2', { name: 'Sharma Traders', trade: 'Grocery', place: 'Nashik' }),
      rec('p1', { tool: 'dscr', name: 'DSCR for the new shop', state: { a: 1 } }, 'project', 'c1'),
      rec('v1', { project: 'p1', tool: 'dscr', no: 'AG-1', v: 1, date: '2026-11-30', state: { a: 1 } }, 'paper', 'c1'),
      rec('file:p1', { project: 'p1', tool: 'dscr', name: 'DSCR for the new shop', no: 'AG-1', v: 1, date: '2026-11-30', pdf }, 'file', 'c1'),
      rec('firm', { name: 'A firm', address: '', colour: '#123456' }, 'firm', ''),
    ];
    const files = unzip(workspaceZip(rs, new Date('2026-11-30T10:00:00Z')));
    expect([...files.keys()].sort()).toEqual(['README.txt', 'Sharma Traders (2)/client.json', 'Sharma Traders/DSCR for the new shop - No. AG-1 v1.pdf',
      'Sharma Traders/DSCR for the new shop.json', 'Sharma Traders/client.json', 'firm.json', 'workspace.json']);
    expect(files.get('Sharma Traders/DSCR for the new shop - No. AG-1 v1.pdf')).toEqual(pdf);
    expect(JSON.parse(new TextDecoder().decode(files.get('Sharma Traders/DSCR for the new shop.json'))).versions).toHaveLength(1);
    const all = JSON.parse(new TextDecoder().decode(files.get('workspace.json')));
    expect(all.records).toHaveLength(6);
    expect(all.records.find((r: WorkRecord) => r.kind === 'file').body.pdf).toBe('5000 bytes, in its client\'s folder');
  });
});
