/**
 * The project report preview's screen: the reference demo's template, converted to TSX (scratchpad `conv.mjs`, then
 * `gen.mjs`). It reads only what the controller's `renderVals()` hands it and decides nothing itself.
 */
import type { Vals } from './ReportPreview';

export function View({ v }: { v: Vals }) {
  // The verdict, the largest loan and the eight benchmarks: over the instruments on a wide screen, in the strip on a phone.
  const bar = (
<div class="ins-status" data-testid="rep-status">
<div class="ins-status-say"><p class="ins-work" aria-live="polite" style={`color: ${v.bar.col};`}>{v.bar.t}</p>{v.bar.most ? (<p class="ins-most"><span>Max borrowable</span> <strong>{v.bar.most}</strong></p>) : null}</div>
{v.bar.segs.length ? (<div class="ins-segs" role="img" aria-label={v.bar.alt}>{v.bar.segs.map((g) => (<span style={`background: ${g.c};`}></span>))}</div>) : null}
</div>);
  return (
<div ref={v.rootRef} class={v.rootCls}>
<main class="mf-grid" style={`--sw: ${v.sideW};`}>
<nav ref={v.railRef} class="mf-rail bm" aria-label="Bookmarks" inert={v.open}>
{v.rail.map((r) => (<><button type="button" onClick={r.go} aria-current={r.on ? 'step' : undefined} style={`--bar: ${r.bar}; color: ${r.col}; font-weight: ${r.w};`}><span>{r.t}</span><small>{r.left}</small></button></>))}
</nav>

<div class="mf-mid" inert={v.open} style="min-width: 0; min-height: 480px;">
<div class="mf-top" hidden={!v.topOn}>
<h1 style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%);">Project report</h1>
<div role="group" aria-label="Simple or Expert" class="mf-modes">{v.modes.map((m) => (<><button type="button" onClick={m.go} aria-pressed={m.on} style={`height: 32px; padding: 0 12px; border: 0; border-radius: 99px; font-size: 14px; font-weight: 500; background: ${m.bg}; color: ${m.col};`}>{m.t}</button></>))}</div>
<select class="exs" aria-label="Examples" value="" onInput={v.pickEx}>{v.exs.map((e) => (<><option value={e.id}>{e.t}</option></>))}</select>
<div class="mf-tools"><button type="button" class="mf-act quiet" onClick={v.undo} disabled={!v.canUndo}>Undo</button><button type="button" class="mf-act quiet" onClick={v.clear.go} aria-label={v.clear.tip}>{v.clear.t}</button></div>
</div>
{v.barIn === 'mid' ? bar : null}
{v.clients}{v.held}{v.pay}
{v.asking ? (<>
<div style="display: flex; flex-direction: column; gap: 18px;">
<div style="display: flex; flex-direction: column; gap: 4px;"><h2 style="margin: 0; font-size: 23px; line-height: 1.25; font-weight: 600; letter-spacing: -0.01em; text-wrap: balance;">{v.q.title}</h2><span style="font-size: 15px; color: var(--mut);">{v.q.hint}</span></div>
{v.q.facts.map((f) => (<><div>
{f.pick ? (<><div role="group" aria-label={f.t} style="display: flex; flex-direction: column; gap: 8px;"><span style={`display: ${v.q.lab}; font-size: 15px; font-weight: 500;`}>{f.t}</span><div style="display: flex; flex-wrap: wrap; gap: 8px;">{f.opts.map((o) => (<><button type="button" onClick={o.go} aria-pressed={o.on} style={`min-height: 46px; padding: 0 18px; border: 1px solid ${o.line}; border-radius: 99px; background: ${o.bg}; font-size: 15px;`}>{o.t}</button></>))}</div></div></>) : null}
{f.inp ? (<><label style="display: flex; flex-direction: column; gap: 6px; min-width: 0;"><span style={`display: ${v.q.lab}; font-size: 15px; font-weight: 500;`}>{f.t}</span><span class="fld"><span style="color: var(--mut);">{f.pre}</span><input data-ask="1" value={f.v} placeholder={f.ph} aria-label={f.t} onInput={f.change} onFocus={f.focus} onBlur={f.blur} onKeyDown={v.enter} inputMode={f.mode} autocomplete="off" /><span style="color: var(--mut); white-space: nowrap;">{f.post}</span></span><span style="font-size: 14px; color: var(--mut);">{f.hint}</span></label></>) : null}
<span style="font-size: 14px; color: var(--warn);">{f.bad}</span></div></>))}
{v.q.extra}
{v.q.isList ? (<><div style="display: flex; flex-direction: column; gap: 14px;">
{v.q.cards.map((c) => (<><div style="display: flex; align-items: center; gap: 12px; padding: 12px 16px; border: 1px solid var(--line); border-radius: 10px; background: var(--field);"><span style="flex: 1; display: flex; flex-direction: column;"><span style="font-weight: 600;">{c.t}</span><span style="font-size: 14px; color: var(--mut);">{c.s}</span></span><button type="button" class="mf-act quiet" onClick={c.drop}>Remove</button></div></>))}
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 10px;">{v.q.form.map((f) => (<><label style="display: flex; flex-direction: column; gap: 4px; min-width: 0;"><span style="font-size: 14px; color: var(--mut);">{f.t}</span>{f.inp ? (<><span class="fld"><span style="color: var(--mut);">{f.pre}</span><input data-ask="1" value={f.v} placeholder={f.ph} onInput={f.change} onFocus={f.focus} onBlur={f.blur} onKeyDown={v.enter} inputMode={f.mode} autocomplete="off" /><span style="color: var(--mut);">{f.post}</span></span></>) : null}{f.sel ? (<><select class="pickbox" value={f.cur} onInput={f.pick}>{f.opts.map((o) => (<><option value={o.id}>{o.t}</option></>))}</select></>) : null}</label></>))}</div>
<div style="display: flex; flex-wrap: wrap; gap: 8px;"><button type="button" onClick={v.q.add} style="height: 44px; padding: 0 18px; border: 1px solid var(--edge); border-radius: 99px; background: none; font-size: 15px; font-weight: 500;">{v.q.addT}</button>{v.q.hasNone ? (<><button type="button" onClick={v.q.none} aria-pressed={v.q.noneOn} style={`height: 44px; padding: 0 18px; border: 1px solid ${v.q.noneLine}; border-radius: 99px; background: none; font-size: 15px;`}>{v.q.noneT}</button></>) : null}</div></div></>) : null}
<span aria-live="polite" style="min-height: 21px; font-size: 14px; color: var(--warn);">{v.said}</span>
<div style="display: flex; align-items: center; gap: 10px;"><button type="button" onClick={v.next} style="height: 48px; padding: 0 26px; border: 0; border-radius: 99px; background: var(--pri); color: var(--onpri); font-weight: 600;">{v.nextT}</button>{v.canBack ? (<><button type="button" onClick={v.back} style="height: 48px; padding: 0 20px; border: 0; border-radius: 99px; background: var(--chip); font-weight: 500;">Back</button></>) : null}</div>
</div>
</>) : null}

{v.ended ? (<>
<div class="in" style="display: flex; flex-direction: column; gap: 30px;">
{v.hasNeed ? (<><div style="display: flex; flex-direction: column; gap: 10px;"><h2 style="margin: 0; font-size: 20px; font-weight: 600;">{v.needT}</h2>{v.need.map((n) => (<><button type="button" onClick={n.go} style="min-height: 50px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 16px; text-align: left; border: 1px solid var(--line); border-radius: 10px; background: var(--field);"><span style="font-weight: 500;">{n.t}</span><span style="font-size: 14px; color: var(--mut);">{n.s}</span></button></>))}</div></>) : null}
{v.hasBlock ? (<><p style="margin: 0; color: var(--warn);">{v.blocked}</p></>) : null}
{v.misfits}{v.bands}{v.notes}
{v.pend.on ? (<div style="display: flex; flex-direction: column; gap: 8px; padding-left: 16px; border-left: 2px solid var(--warn);"><label style="display: flex; flex-direction: column; gap: 6px;"><span style="font-size: 15px; font-weight: 500;">{v.pend.t}</span><span class="fld"><span style="color: var(--mut);">₹</span><input inputMode="text" value={v.pend.v} onInput={v.pend.change} onKeyDown={v.pend.key} autocomplete="off" /></span><span style="font-size: 14px; color: var(--mut);">{v.pend.hint}</span></label><button type="button" onClick={v.pend.go} style="align-self: flex-start; height: 44px; padding: 0 18px; border: 1px solid var(--edge); border-radius: 99px; background: none; font-size: 15px; font-weight: 500;">Use this figure</button></div>) : null}
{v.cause}{v.hasWays ? (<><div style="display: flex; flex-direction: column; gap: 10px;"><h2 style="margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.01em;">{v.waysT}</h2>{v.ways.map((o) => (<><button type="button" onClick={o.go} aria-pressed={o.on} style={`display: flex; align-items: center; gap: 14px; min-height: 64px; padding: 10px 16px; text-align: left; border: 1px solid ${o.line}; border-radius: 10px; background: ${o.bg}; transition: background .2s, border-color .2s;`}><span style="flex: 1; min-width: 0; display: flex; flex-direction: column;"><span style="font-weight: 600;">{o.t}</span><span style="font-size: 14px; color: var(--mut);">{o.sub}</span></span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" style={`flex: none; opacity: ${o.tick};`}><path d="M3 9.5 7.2 14 15 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></button></>))}</div></>) : null}
{v.instruments}
{v.canMake && !v.meets ? (<button type="button" class="mf-act quiet" style="align-self: flex-start;" onClick={v.make}>{v.makeAnyT}</button>) : null}
<div class="mf-foot"><button type="button" class="mf-back" onClick={v.backUp}>Back</button>{v.canMake && v.meets ? (<button type="button" class="mf-go" onClick={v.make}>{v.makeT}</button>) : null}{v.changed ? (<button type="button" class="mf-mine" onClick={v.unTune}>My figures</button>) : null}</div>
</div>
</>) : null}

{v.rep ? (<>
<div class="in" style="display: flex; flex-direction: column; gap: 30px;">
<button type="button" class="tune" onClick={v.tuneAgain} style="width: 100%; min-height: 58px; display: flex; align-items: center; gap: 12px; padding: 0 16px; border: 1px solid var(--line); border-radius: 10px; background: none; text-align: left;"><span style="flex: 1; display: flex; flex-direction: column; gap: 2px; line-height: 1.35;"><span style="font-weight: 600;">The answer</span><span style="font-size: 14px; color: var(--mut);">Change the loan or the figures</span></span><svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="M2 4.5 7 9.5 12 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg></button>
<div role="tablist" style="display: flex; gap: 22px; border-bottom: 1px solid var(--line);">{v.tabs2.map((t) => (<><button type="button" role="tab" aria-selected={t.on} onClick={t.go} style={`height: 44px; padding: 0; margin-bottom: -1px; border: 0; border-bottom: 2px solid ${t.line}; background: none; white-space: nowrap; font-size: 15px; font-weight: ${t.w}; color: ${t.col};`}>{t.t}</button></>))}</div>
{v.isCover ? (<><div style="display: flex; flex-direction: column; gap: 26px;"><div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px;">{v.details.map((f) => (<><label style={`grid-column: ${f.span}; display: flex; flex-direction: column; gap: 6px; font-size: 15px; font-weight: 500;`}>{f.t}<input value={f.v} placeholder={f.ph} onInput={f.change} autocomplete="off" style="width: 100%; height: 48px; padding: 0 14px; border: 1px solid var(--edge); border-radius: 6px; background: var(--field); color: inherit; font: inherit; font-size: 16px; font-weight: 400;" /></label></>))}</div>
<div ref={v.pickRef} style="display: flex; flex-direction: column; gap: 14px;"><div class="mf-cov"><h2 style="margin: 0; white-space: nowrap; font-size: 20px; font-weight: 600;">Choose a cover</h2><select class="exs" aria-label="Trade on the cover" value={v.trade.v} onInput={v.trade.change}>{v.trade.opts.map((o) => (<><option value={o.id}>{o.t}</option></>))}</select></div><div class="mf-thumbs">{v.covers.map((c) => (<button key={c.id} class="mf-thumb" type="button" onClick={c.pick} aria-pressed={c.on}><span class="lift" style={`box-shadow: ${c.ring};`}><canvas data-thumb={c.id} aria-hidden="true"></canvas></span><span class="mf-thumb-t">{c.label}</span></button>))}</div></div></div></>) : null}
{v.isWords ? (<><div style="display: flex; flex-direction: column;"><p style="margin: 0 0 8px; font-size: 15px; color: var(--mut);">Written from your answers. Add what only you know.</p>{v.chaps.map((c) => (<><div style="border-bottom: 1px solid var(--line);"><button type="button" onClick={c.go} aria-expanded={c.on} style="width: 100%; min-height: 50px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 0; border: 0; background: none; text-align: left;"><span style={`font-weight: ${c.w};`}>{c.t}</span><span style={`font-size: 14px; white-space: nowrap; color: ${c.col};`}>{c.s}</span></button>
<div style="display: flex; flex-direction: column; gap: 18px;">{c.asks.map((x) => (<><div class="in" style="display: flex; flex-direction: column; gap: 8px;"><span style="font-size: 15px; font-weight: 500;">{x.t}</span>{x.text ? (<><textarea rows={3} value={x.v} placeholder={x.hint} aria-label={x.t} onInput={x.change} class="ta"></textarea></>) : null}
{x.list ? (<><div style="display: flex; flex-direction: column; gap: 12px;">{x.items.map((it) => (<><div style="display: flex; flex-direction: column; gap: 8px; padding: 12px 14px 8px; border: 1px solid var(--line); border-radius: 10px;">{it.fields.map((f) => (<><label style="display: flex; flex-direction: column; gap: 4px; font-size: 14px; color: var(--mut);">{f.t}{f.one ? (<><input value={f.v} placeholder={f.hint} onInput={f.change} autocomplete="off" style="width: 100%; height: 48px; padding: 0 14px; border: 1px solid var(--edge); border-radius: 6px; background: var(--field); color: inherit; font: inherit; font-size: 16px; font-weight: 400; height: 44px; color: var(--fg);" /></>) : null}{f.long ? (<><textarea rows={2} value={f.v} onInput={f.change} class="ta"></textarea></>) : null}{f.sel ? (<><select class="pickbox" style="height: 44px; color: var(--fg);" value={f.v} onInput={f.change}>{f.opts.map((o) => (<><option value={o.id}>{o.t}</option></>))}</select></>) : null}</label></>))}<button type="button" class="mf-act quiet" style="align-self: flex-start;" onClick={it.drop}>Remove</button></div></>))}<button type="button" onClick={x.add} style="align-self: flex-start; height: 44px; padding: 0 18px; border: 1px solid var(--edge); border-radius: 99px; background: none; font-size: 15px; font-weight: 500;">{x.addT}</button></div></>) : null}</div></>))}
{c.hasMore ? (<><button type="button" class="mf-act quiet" style="align-self: flex-start;" onClick={c.toggle}>{c.moreT}</button></>) : null}{c.on ? (<><span style="height: 2px;"></span></>) : null}</div></div></>))}</div></>) : null}
<div class="mf-what">
<div><h2>Report type</h2><div role="group" aria-label="Report type" class="mf-seg">{v.kinds.map((k) => (<button key={k.t} type="button" onClick={k.go} aria-pressed={k.on}>{k.t}</button>))}</div>{v.kinds.filter((k) => k.on).map((k) => (<p>{k.n}. {k.s}</p>))}</div>
<div><h2>Format</h2><div role="group" aria-label="Format" class="mf-seg">{v.files.map((k) => (<button key={k.id} type="button" onClick={k.go} aria-pressed={k.on}>{k.t}</button>))}</div></div>
</div>
{v.phone ? (<div class="mf-foot"><button type="button" class="mf-back" onClick={v.backUp}>Back</button>{v.getIn === 'foot' ? v.get : null}</div>) : null}
</div>
</>) : null}
</div>

{v.open ? (<div class="mf-veil" aria-hidden="true"></div>) : null}
<div ref={v.sideRef} class={v.sideCls} role={v.open ? 'dialog' : undefined} aria-modal={v.open ? 'true' : undefined} aria-label={v.open ? v.sideT : undefined}>
{v.open ? (<div class="mf-ovh"><strong>{v.sideT}</strong><button type="button" ref={v.closeRef} class="mf-act" onClick={v.shutSide}>Close</button></div>) : null}
<div class="mf-peek" inert={v.peek}>
<div ref={v.pageRef} class="mf-page" {...v.swipe} style={`position: relative; width: 100%; max-width: ${v.pageW}; height: ${v.slot};`}>
<div ref={v.winRef} class={v.winCls} style={`z-index: 2; height: ${v.winH}; visibility: ${v.at.info.vis}; opacity: ${v.at.info.op};`}>
<div ref={v.inRef} class="bk" style={`--rh: ${v.rowH};`}>
{v.parts.map((s) => (<><section>
<div class="hd" data-s={s.id}><h2 style={`font-weight: ${s.w}; color: ${s.col};`}>{s.t}</h2>{s.left ? (<button type="button" class="hd-left" onClick={s.go} aria-label={`${s.t}: ${s.left}`}>{s.left}</button>) : null}</div>
{s.blocks.length ? (<><div class="in" style="padding-bottom: 14px;">
{s.blocks.map((b) => (<><div key={b.k} data-blank={b.blank ? '' : undefined}>
{b.fact ? (<><label data-k={b.k} style={`display: flex; gap: 14px; font-weight: ${b.w};`}><span class="mut" style="flex: none;">{b.t}</span>
{b.sel ? (<><select class={b.cls} value={b.v} aria-label={b.t} onInput={b.change}>{b.opts.map((o) => (<><option value={o.id}>{o.t}</option></>))}</select></>) : null}
{b.inp && b.long ? (<textarea class={b.cls + ' fit'} rows={1} value={b.v} placeholder="Add" aria-label={b.t} onInput={b.change} onFocus={b.focus} onBlur={b.blur} onKeyDown={v.leave} autocomplete="off"></textarea>) : null}
{b.inp && !b.long ? (<><input class={b.cls} inputMode={b.mode} value={b.v} placeholder="Add" aria-label={b.t} onInput={b.change} onFocus={b.focus} onBlur={b.blur} onKeyDown={v.leave} autocomplete="off" /></>) : null}
{b.txt ? (<><span style="flex: 1; text-align: right;">{b.v}</span></>) : null}</label></>) : null}
{b.list ? (<><div>{b.items.map((m) => (<><div data-k={b.k} style="padding: 2px 0 5px;"><div style="display: flex; gap: 14px;"><span style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 4px;">{m.named ? (<textarea rows={1} style={`flex: 0 1 auto; min-width: 0; width: ${m.nw};`} class="nml fit" value={m.nf.v} aria-label={m.nameT} onInput={m.nf.change} onFocus={m.nf.focus} onBlur={m.nf.blur} onKeyDown={v.leave} autocomplete="off"></textarea>) : null}<span>{m.name}</span><button type="button" class="drop" onClick={m.drop}>Remove</button></span><input style="width: 120px; flex: none;" value={m.amt.v} aria-label={m.amtT} placeholder="–" onInput={m.amt.change} onFocus={m.amt.focus} onBlur={m.amt.blur} onKeyDown={v.leave} autocomplete="off" /></div><div class="mini">{m.mini.map((x) => (<><span style="display: flex;"><span>{x.pre}</span><input style={`width: ${x.wd};`} value={x.v} aria-label={x.t} placeholder="–" onInput={x.change} onFocus={x.focus} onBlur={x.blur} onKeyDown={v.leave} autocomplete="off" /><span>{x.post}</span></span></>))}</div></div></>))}</div></>) : null}
{b.say ? (<><div class="prose"><span>{b.t}</span> <span class="mut">{b.v}</span></div></>) : null}
</div></>))}
</div></>) : null}
</section></>))}
{v.blanks ? (<div class="mf-blanks"><button type="button" class="mf-act quiet" aria-expanded={v.blanks.on} onClick={v.blanks.go}>{v.blanks.t}</button></div>) : null}
{v.showRes ? (<><section data-k="res" style="position: sticky; bottom: 0; z-index: 5; padding: 10px 0 14px; line-height: 1.35; background: var(--paper);">
<span style="display: block; height: 1.5px; background: var(--ink);"></span>
<div aria-live={v.bar.always ? 'off' : 'polite'} style="display: flex; flex-direction: column; gap: 10px; padding-top: 12px;"><span style={`font-size: 18px; font-weight: 600; color: ${v.res.col}; transition: color .3s;`}>{v.res.t}</span>{v.res.bar ? (<><span style="display: flex; gap: 4px;">{v.res.segs.map((g) => (<><span style={`flex: 1; height: 9px; background: ${g.c}; transition: background .3s;`}></span></>))}</span></>) : null}<span style="display: flex; justify-content: space-between; gap: 12px;">{v.res.facts.map((x) => (<><span style={`display: flex; flex-direction: column; text-align: ${x.al};`}><span class="mut" style="font-size: 13px;">{x.k}</span><span style="font-size: 16px; font-weight: 600;">{x.v}</span></span></>))}</span></div>
</section></>) : null}
</div>
</div>

{v.rep ? <style>{v.only}</style> : null}
<div ref={v.realRef} class={'leaf turn mf-real' + (v.big?.on ? ' big' : '') + v.at.pages.on} tabIndex={0} role="region" aria-label="The report’s page" style={`z-index: 5; visibility: ${v.at.pages.vis}; opacity: ${v.at.pages.op};`}>{v.lock ? (<div key={v.lock.k} class="mf-lock"><div class="mf-lock-t">{v.lock.no ? <span aria-hidden="true">{v.lock.no}</span> : null}<h2>{v.lock.t}</h2></div>{v.lock.items.length ? (<ul>{v.lock.items.map((x) => (<li>{x}</li>))}</ul>) : null}<p><svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="M4 6.2V4.4a3 3 0 0 1 6 0v1.8M2.8 6.2h8.4v6H2.8z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" /></svg>Opens with the download</p></div>) : null}{v.paper}</div>
<div data-words="1" class={'leaf turn mf-inner' + v.at.words.on} style={`z-index: 4; overflow: hidden auto; gap: 14px; visibility: ${v.at.words.vis}; opacity: ${v.at.words.op};`}><span style="font-size: 26px; line-height: 1.2; font-weight: 500; letter-spacing: -0.01em; padding-bottom: 4px;"><span class="mut">{v.page.no}</span> {v.page.t}</span>{v.page.empty ? (<><span class="mut" style="font-style: italic;">{v.page.say}</span></>) : null}{v.page.blocks.map((b) => (<><div class="in">{b.para ? (<><p style="margin: 0; white-space: pre-line; font-size: 16px; line-height: 1.55; text-wrap: pretty;">{b.text}</p></>) : null}{b.tab ? (<><div style="display: flex; flex-direction: column; gap: 4px; padding-top: 4px;"><span style="font-weight: 600; line-height: 1.35;">{b.title}</span><div style="overflow-x: auto;"><div style={`min-width: ${b.min};`}>{b.rows.map((w) => (<><div style={`display: grid; grid-template-columns: ${b.grid}; gap: 10px; padding: 6px 0; border-bottom: ${w.line}; font-size: 14px; line-height: 1.4; font-weight: ${w.w}; color: ${w.col};`}>{w.cells.map((c) => (<><span style={`min-width: 0; white-space: pre-line; overflow-wrap: anywhere; text-align: ${c.al};`}>{c.v}</span></>))}</div></>))}</div></div><span class="mut" style="font-size: 13px; line-height: 1.4; font-style: italic;">{b.note}</span></div></>) : null}</div></>))}</div>
<canvas ref={v.coverRef} class={'turn' + v.at.cover.on} role="img" aria-label={v.coverAlt} style={`position: absolute; left: 0; top: 0; z-index: 7; width: 100%; height: var(--ph); border-radius: 2px; pointer-events: none; visibility: ${v.at.cover.vis}; opacity: ${v.at.cover.op};`}></canvas>
{v.mini ? (<div class="mf-mini" aria-hidden="true"><b>{v.mini}</b><i></i><span>Project report</span></div>) : null}
</div>
</div>
{v.barIn === 'strip' ? (<div class="mf-strip">{bar}</div>) : null}
{v.rep ? (<div class="mf-under">
<div class="mf-turn"><button type="button" class="mf-step" onClick={v.pgPrev} disabled={!v.canPrev} aria-label="Previous page"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="M9 2 4 7l5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg></button>
<div ref={v.rowRef} role="group" aria-label="Chapters" class="mf-chips">{v.turns.map((w) => (<><button type="button" onClick={w.go} aria-pressed={w.on} aria-label={w.tip} title={w.tip} class={w.wide ? 'wide' : ''} style={`background: ${w.bg}; color: ${w.col};`}>{w.t}</button></>))}</div>
<button type="button" class="mf-step" onClick={v.pgNext} disabled={!v.canNext} aria-label="Next page"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="M5 2l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg></button></div>
<p class="mf-pg" aria-live="polite">{v.pageSay}</p>
<div class="mf-act2">{v.getIn === 'under' ? v.get : null}
{v.big ? (<button type="button" class="mf-step" onClick={v.big.go} aria-label={v.big.t} title={v.big.t}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d={'M12.2 12.2 16 16M13.5 7.75a5.75 5.75 0 1 1-11.5 0 5.75 5.75 0 0 1 11.5 0ZM5.4 7.75h4.7' + (v.big.on ? '' : 'M7.75 5.4v4.7')} fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg></button>) : null}</div></div>) : null}
{v.phone ? (<button type="button" ref={v.lidRef} class="mf-lid" onClick={v.tapLid} aria-label={v.lidT} aria-expanded={v.open} aria-hidden={v.open ? 'true' : undefined} tabIndex={v.open ? -1 : 0}><span class="mf-grab" aria-hidden="true"></span></button>) : null}
</div>
</main>
<canvas ref={v.airRef} class="mf-air" width={0} height={0} aria-hidden="true"></canvas>
</div>
  );
}
