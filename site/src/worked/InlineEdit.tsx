/**
 * Inline in-situ editors rendered right inside a right-panel LiveSheet row (`ls-inline-edit`) so users can change
 * collected figures and choices right where they see them, without leaving their current step.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { keypad } from '../fields';
import { senseAt } from '../sense';

export interface InlineTextProps {
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  inputMode?: 'text' | 'decimal' | 'numeric';
  placeholder?: string;
  resetLabel?: string;
  onReset?: () => void;
  onCommit: (next: string) => void;
  done: () => void;
  /** The id of the box this edits (EDGE2): its kind's check said as the figure is typed (`site/src/sense.ts`). */
  box?: string;
}

export function InlineText({
  label,
  value,
  unit,
  hint,
  inputMode,
  placeholder,
  resetLabel,
  onReset,
  onCommit,
  done,
  box,
}: InlineTextProps) {
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  // The box opened by a tap on its row takes the focus at once: the tap asked for it (D-UX-383 holds).
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    el.select();
  }, []);

  const live = senseAt(box ?? '', draft, undefined, unit);
  const submit = () => {
    onCommit(draft);
    done();
  };

  return (
    <div
      class="ls-inline-box"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          done();
        }
      }}
    >
      <label class="ls-inline-label">
        <span>{label}</span>
        <span class="ls-inline-field">
          {unit === '₹' && <span class="ls-inline-unit" aria-hidden="true">₹</span>}
          <input
            ref={inputRef}
            type="text"
            inputMode={keypad(unit, inputMode)}
            value={draft}
            placeholder={placeholder}
            aria-label={label}
            aria-invalid={live?.level === 'wrong' || undefined}
            class="ls-inline-input"
            onInput={(e) => setDraft((e.currentTarget as HTMLInputElement).value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submit();
              }
            }}
          />
          {unit && unit !== '₹' && <span class="ls-inline-unit" aria-hidden="true">{unit}</span>}
        </span>
      </label>
      {live && <p data-sense={live.level} aria-live="polite" class={`ls-inline-hint ${live.level === 'wrong' ? 'text-bad' : 'text-warn'}`}>{live.text}</p>}
      {hint && <p class="ls-inline-hint">{hint}</p>}
      <div class="ls-inline-actions">
        <button type="button" class="ls-inline-save" onClick={submit}>
          Update
        </button>
        {onReset && (
          <button
            type="button"
            class="ls-inline-cancel"
            onClick={() => {
              onReset();
              done();
            }}
          >
            {resetLabel ?? 'Use default'}
          </button>
        )}
        <button type="button" class="ls-inline-cancel" onClick={done}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export interface InlineChoiceOption {
  value: string;
  label: string;
}

export function InlineChoice({
  label,
  value,
  options,
  onPick,
  done,
}: {
  label: string;
  value?: string;
  options: readonly InlineChoiceOption[];
  onPick: (value: string) => void;
  done: () => void;
}) {
  return (
    <div
      class="ls-inline-box"
      role="group"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          done();
        }
      }}
    >
      <div class="ls-inline-opts">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              class={`ls-inline-opt ${active ? 'is-on' : ''}`}
              onClick={() => {
                onPick(o.value);
                done();
              }}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      <div class="ls-inline-actions">
        <button type="button" class="ls-inline-cancel" onClick={done}>
          Close
        </button>
      </div>
    </div>
  );
}

export function InlineBool({
  label,
  checked,
  onChange,
  done,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  done: () => void;
}) {
  return (
    <div
      class="ls-inline-box"
      role="group"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          done();
        }
      }}
    >
      <div class="ls-inline-opts">
        <button
          type="button"
          aria-pressed={checked}
          class={`ls-inline-opt ${checked ? 'is-on' : ''}`}
          onClick={() => {
            onChange(true);
            done();
          }}
        >
          Yes
        </button>
        <button
          type="button"
          aria-pressed={!checked}
          class={`ls-inline-opt ${!checked ? 'is-on' : ''}`}
          onClick={() => {
            onChange(false);
            done();
          }}
        >
          No
        </button>
      </div>
      <div class="ls-inline-actions">
        <button type="button" class="ls-inline-cancel" onClick={done}>
          Close
        </button>
      </div>
    </div>
  );
}
