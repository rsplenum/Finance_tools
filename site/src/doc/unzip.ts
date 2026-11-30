/**
 * Opening a zip (the container of an .xlsx), the reading twin of zip.ts: its directory, then each file asked for, stored
 * (method 0) or deflated (method 8) through the browser's own DecompressionStream, so no library is added. Pure apart from
 * that stream, which Node 18 and every current browser have.
 */

export interface ZipEntry { name: string; method: number; size: number; packed: number; at: number }

/** The files a zip holds, by name, from its central directory; undefined when the bytes are not a zip. */
export function entriesOf(bytes: Uint8Array): Map<string, ZipEntry> | undefined {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) return undefined;
  const count = v.getUint16(end + 10, true);
  let p = v.getUint32(end + 16, true);
  const out = new Map<string, ZipEntry>(), dec = new TextDecoder();
  for (let k = 0; k < count && p + 46 <= bytes.length && v.getUint32(p, true) === 0x02014b50; k++) {
    const n = v.getUint16(p + 28, true), extra = v.getUint16(p + 30, true), note = v.getUint16(p + 32, true);
    const name = dec.decode(bytes.subarray(p + 46, p + 46 + n));
    out.set(name, { name, method: v.getUint16(p + 10, true), packed: v.getUint32(p + 20, true), size: v.getUint32(p + 24, true), at: v.getUint32(p + 42, true) });
    p += 46 + n + extra + note;
  }
  return out;
}

/** One file's bytes, inflated when it was deflated. */
export async function fileOf(bytes: Uint8Array, e: ZipEntry): Promise<Uint8Array> {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (v.getUint32(e.at, true) !== 0x04034b50) throw new Error(`zip: ${e.name} is not where the directory says`);
  const start = e.at + 30 + v.getUint16(e.at + 26, true) + v.getUint16(e.at + 28, true);
  const data = bytes.subarray(start, start + e.packed);
  if (e.method === 0) return data;
  if (e.method !== 8) throw new Error(`zip: ${e.name} is packed in a way not read here (${e.method})`);
  const stream = new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
