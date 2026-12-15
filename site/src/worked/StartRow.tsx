/**
 * A tool's start actions, the same on every tool (UX-60, RESET1; Rahul 15-12-2026: "Only example and reset. And if a
 * person is logged in then a client button also appears"). They ride in the mode row, after Simple and Professional
 * (`ModeRow`'s `actions`, UX-40), and never come and go with the state:
 *  - Example: yellow while a sample is on; with more than one sample a tap picks another (`ExampleLink`).
 *  - Reset: empties the form, the sample with it, then reads Undo until the next change; greyed while the form is empty.
 *  - Client: signed in with clients kept, opens them; while a sample is on, picking one takes the sample off first.
 * They are one group, so it wraps whole: from a tablet up all sit on the switch's line; on a phone, where the switch and
 * three pills cannot share 358 px at a readable size, the group takes the line under the switch, together.
 */
import type { ComponentChildren } from 'preact';
import type { Start } from '../fields';
import { ROW_PILL } from '../LoadExample';
import { ClientButton, type ClientFor } from '../clients/ForClient';

export function StartRow({ c, example, client, offExample }: {
  c: Start; example?: ComponentChildren; client?: ClientFor;
  /** Takes the sample off before a client is picked; the sample's own state is the tool's. */
  offExample?: () => void;
}) {
  return <span data-start-row class="inline-flex flex-wrap items-center gap-x-2 gap-y-2 sm:gap-x-3">
    {example}
    {c.undoable
      ? <button type="button" data-testid={`${c.pre}-clear-undo`} class={ROW_PILL} onClick={c.undo}>Undo</button>
      : <button type="button" data-testid={`${c.pre}-clear`} class={ROW_PILL} disabled={c.empty} onClick={c.clear}>Reset</button>}
    <span role="status" class="sr-only">{c.undoable ? 'The form is empty. Undo puts it back.' : ''}</span>
    {client && <ClientButton f={client} before={offExample} />}
  </span>;
}
