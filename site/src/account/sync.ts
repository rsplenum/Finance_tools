/**
 * Keeping the workspace in step across a person's devices (SUBS7). A round sends what changed here since the last round
 * (each record sealed, `seal.ts`, over the copy it last saw: `base`) and takes what changed elsewhere since `seq`. Two
 * devices that changed one record meanwhile are settled here, on the device, where the records can be read: a project
 * keeps the newer answers and every version of its papers either device made (`merged`, ACCT2); anything else keeps the
 * newer copy; two copies alike are simply in step; a change wins over a removal, so nothing typed is lost. A record over the ceiling for one (a large PDF)
 * stays on this device; its answers still travel, so another device makes the paper again. Records are read and written
 * through the store's quiet door (`quietBackend`), so taking a change does not wake another round.
 */
import { RECORD_BYTES } from '../../../engine/account';
import { merged, type Backend, type Project, type RecordKind, type WorkRecord } from '../clients/store';
import type { Post } from './api';
import type { Me, MeStore, Synced } from './local';
import { keysOf, openRecord, sealRecord, sidOf as sealedId } from './seal';

export interface SyncDeps { records: Backend; post: Post; me: MeStore; now?: () => Date }
export interface Round {
  /** Records sent and taken this round. */
  sent: number; took: number;
  /** Records that stay on this device: too large for one record, or past the account's ceiling. */
  large: string[]; full: string[];
  /** Records that wait on this device while accounts are paused or our storage is full (ACCT2): they go up later. */
  held: string[]; paused?: boolean; closed?: boolean;
  bytes?: number; cap?: number;
  /** True when a record here changed (taken, or settled), so a page reads its list again. */
  changed: boolean;
}
interface Pulled { id: string; seq: number; blob: string | null }
interface Answer { written: { id: string; seq: number }[]; conflicts: Pulled[]; full: string[]; held?: string[]; gone?: string[]; paused?: boolean; closed?: boolean; pulled: Pulled[]; seq: number; more: boolean; bytes: number; cap: number }

const KINDS: RecordKind[] = ['client', 'project', 'paper', 'firm', 'file'];
/** A push's ceilings: the Worker takes 50 records and 8 MB a round. */
const PUSH_MAX = 50, PUSH_TEXT = 6_000_000, LARGEST = Math.ceil((RECORD_BYTES * 4) / 3);
const ROUNDS = 40;

/** Changed here since this device last sent or took it. */
export function dirty(local: WorkRecord | undefined, s: Synced | undefined): boolean {
  if (!s) return !!local;
  if (s.gone) return !!local;
  return !local || local.version !== s.version || local.updated !== s.updated;
}
const head = (sid: string, seq: number, r?: WorkRecord): Synced => (r ? { sid, seq, version: r.version, updated: r.updated } : { sid, seq, version: 0, updated: '', gone: true });
const newer = (a: WorkRecord, b: WorkRecord) => a.updated > b.updated || (a.updated === b.updated && a.version >= b.version);
const same = (a: WorkRecord, b: WorkRecord) => a.version === b.version && a.updated === b.updated;

/**
 * Two copies of one record, both changed: the copy to keep here, and whether it is the remote one as it came (so it is
 * in step) or a copy still to send.
 */
export function settle(local: WorkRecord | undefined, remote: WorkRecord | undefined, now: Date): { keep?: WorkRecord; asRemote: boolean } {
  if (!remote) return { keep: local, asRemote: !local };
  if (!local) return { keep: remote, asRemote: true };
  // The same copy on both sides (a fresh sign-in on a device that holds it already): in step, no conflict.
  if (same(local, remote) && local.kind === remote.kind) return { keep: remote, asRemote: true };
  if (local.kind === 'project' && remote.kind === 'project') {
    const a = local as WorkRecord<Project>, b = remote as WorkRecord<Project>, top = newer(a, b) ? a : b;
    const record = merged(a.body.record, b.body.record), body: Project = { ...top.body, ...(record ? { record } : {}) };
    if (top === b && record === b.body.record) return { keep: b, asRemote: true };
    return { keep: { ...top, body, version: Math.max(a.version, b.version) + 1, updated: now.toISOString() }, asRemote: false };
  }
  return newer(local, remote) && !same(local, remote) ? { keep: local, asRemote: false } : { keep: remote, asRemote: true };
}

/**
 * One sync: rounds until nothing is left to send or take. `only` names the records changed here since the last sync
 * (from the store's notice); without it every record is looked at, as on opening a page.
 */
export async function syncNow(d: SyncDeps, only?: Iterable<string>): Promise<Round> {
  const me0 = await d.me.read();
  if (!me0) throw new Error('signed out');
  const me: Me = me0, k = await keysOf(me.key), now = d.now ?? (() => new Date());
  const out: Round = { sent: 0, took: 0, large: [], full: [], held: [], changed: false };
  const bySid = new Map(Object.entries(me.synced).map(([id, s]) => [s.sid, id]));
  const sidOf = async (id: string) => me.synced[id]?.sid ?? (await sealedId(k, id));
  // What to look at: the records named, or every record here and every record this device has sent or taken.
  let look = only ? new Set(only) : new Set([...(await Promise.all(KINDS.map((x) => d.records.all(x)))).flat().map((r) => r.id), ...Object.keys(me.synced)]);
  const skip = new Set<string>();

  const take = async (p: Pulled, conflict: boolean) => {
    const id = bySid.get(p.id) ?? (p.blob ? undefined : null);
    if (id === null) return; // A removal of a record this device never had.
    let remote: WorkRecord | undefined;
    if (p.blob) {
      try { remote = await openRecord(k, p.id, p.blob); } catch { return; } // Sealed by another key, or changed: never taken.
    }
    const rid = id ?? remote!.id, s = me.synced[rid];
    if (!conflict && s && s.seq >= p.seq) return; // This device's own copy, sent this round.
    bySid.set(p.id, rid);
    const local = await d.records.get(rid);
    if (!dirty(local, s)) {
      if (remote) await d.records.put(remote); else if (local) await d.records.remove(rid);
      me.synced[rid] = head(p.id, p.seq, remote);
      if (remote || local) { out.took++; out.changed = true; }
      return;
    }
    const { keep, asRemote } = settle(local, remote, now());
    if (keep && keep !== local) { await d.records.put(keep); out.changed = true; }
    // Settled to the remote copy: in step. Else this device's copy goes up next round, over the remote one's number.
    me.synced[rid] = asRemote ? head(p.id, p.seq, remote) : { ...head(p.id, p.seq, remote), version: -1 };
    if (!asRemote) look.add(rid);
  };

  for (let round = 0; round < ROUNDS; round++) {
    const push: { id: string; blob: string | null; base: number }[] = [], sent = new Map<string, WorkRecord | undefined>();
    let text = 0;
    for (const id of look) {
      if (push.length >= PUSH_MAX || text >= PUSH_TEXT) break;
      if (skip.has(id)) { look.delete(id); continue; }
      const local = await d.records.get(id), s = me.synced[id];
      if (!dirty(local, s)) { look.delete(id); continue; }
      const sid = await sidOf(id);
      bySid.set(sid, id);
      if (!local) { push.push({ id: sid, blob: null, base: s!.seq }); sent.set(sid, undefined); look.delete(id); continue; }
      const { blob } = await sealRecord(k, local);
      if (blob.length > LARGEST) { out.large.push(id); skip.add(id); look.delete(id); continue; }
      if (push.length && text + blob.length > PUSH_TEXT) break;
      text += blob.length;
      push.push({ id: sid, blob, base: s?.seq ?? 0 }); sent.set(sid, local); look.delete(id);
    }
    const a = await d.post<Answer>('sync', { since: me.seq, push }, me.token);
    for (const w of a.written) {
      const id = bySid.get(w.id)!;
      me.synced[id] = head(w.id, w.seq, sent.get(w.id));
      out.sent++;
    }
    for (const sid of a.full) { const id = bySid.get(sid)!; out.full.push(id); skip.add(id); }
    for (const sid of a.held ?? []) { const id = bySid.get(sid)!; out.held.push(id); skip.add(id); }
    // A removal the server never had a record for (ACCT2b): nothing to remove there, so nothing left to send.
    for (const sid of a.gone ?? []) delete me.synced[bySid.get(sid)!];
    if (a.paused) out.paused = true;
    if (a.closed) out.closed = true;
    // A record sent but neither written, settled nor held (its conflict left for the next answer): looked at again.
    const answered = new Set([...a.written.map((w) => w.id), ...a.conflicts.map((c) => c.id), ...a.full, ...(a.held ?? []), ...(a.gone ?? [])]);
    for (const sid of sent.keys()) if (!answered.has(sid)) look.add(bySid.get(sid)!);
    for (const c of a.conflicts) await take(c, true);
    for (const p of a.pulled) await take(p, false);
    me.seq = a.seq; me.bytes = a.bytes; me.cap = a.cap;
    out.bytes = a.bytes; out.cap = a.cap;
    if (!a.more && !look.size) break;
  }
  me.at = now().toISOString();
  // Kept only if this device is still signed in to the same account (signing out meanwhile wins).
  const still = await d.me.read();
  if (still?.account === me.account && still.token === me.token) await d.me.write(me);
  return out;
}
