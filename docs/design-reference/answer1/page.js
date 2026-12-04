// The statement page. Every figure comes from AG.work (the site's engine); this file only places and formats them.
(function () {
  const { inr, rs, lakhCrore } = AG.fmt;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pc = (x) => (Math.max(0, Math.min(1, x)) * 100).toFixed(2) + '%';
  const x2 = (n) => n.toFixed(2);
  const lk = (n) => (n / 1e5).toFixed(2);
  const lc = (n) => lakhCrore(n, { about: false });
  const N = (s) => `<span class="n">${s}</span>`;

  /** The one graphic. `have` is the full box, `need` is the ink, `tick` the benchmark; what lies past the box is drawn short. */
  function cover({ have, need, tick, top, big, label }) {
    const scale = top || Math.max(have, need, tick || 0) || 1, to = Math.max(need, tick || 0), gap = to > have ? to - have : 0;
    const style = [`--have:${pc(have / scale)}`, `--need:${pc(Math.min(need, have) / scale)}`, gap ? `--gap:${pc(gap / scale)}` : '', tick ? `--tick:${pc(tick / scale)}` : ''].filter(Boolean).join(';');
    return `<div class="cover${big ? ' big' : ''}" role="img" aria-label="${esc(label || '')}" style="${style}"><i class="need"></i>${gap ? '<i class="gap"></i>' : ''}${tick ? '<i class="tick"></i>' : ''}</div>`;
  }
  const ends = (a, b) => `<div class="ends"><span>${a}</span><span>${b}</span></div>`;

  // ---------- The DSCR, live ----------
  const BASE = { borrower: 'firm', profit: 500000, growthPct: 10, amount: 1000000, ratePct: 12, years: 5, disbursed: '2026-10' };
  let facts = { ...BASE }, sheet, unit = matchMedia('(min-width: 64rem)').matches ? 'rupees' : 'lakh', openYear = null, kept = [], refocus = null;
  const months = (f) => f.instalments || f.years * 12;

  function answer(s) {
    const w = s.words || {}, b = s.benchmark, out = [];
    if (w.hero) {
      out.push(`<h1>${esc(w.hero.who)} ${esc(w.hero.lead)} ${N(esc(w.hero.figure))}.</h1>`);
      if (w.hero.tail) out.push(`<p class="tail">${esc(w.hero.tail)}</p>`);
    } else out.push(`<h1>${esc(w.verdict || 'Still needed: the loan’s figures.')}</h1>`);
    if (s.state === 'wait') return out.join('');
    if (s.most !== undefined && s.asked) {
      const fits = s.most >= s.asked;
      out.push(`<div>${cover({ have: s.most, need: s.asked, big: true, label: fits ? `Asked ${rs(s.asked)}, within the ${rs(s.most)} this cash carries` : `Asked ${rs(s.asked)}, more than the ${rs(s.most)} this cash carries` })}
        ${fits ? ends(`asked ${N(rs(s.asked))}`, `can carry ${N(rs(s.most))}`) : ends(`can carry ${N(rs(s.most))}`, `asked ${N(rs(s.asked))}`)}</div>
        <p class="key">On this page ink is what is spoken for, white is room, a red hatch is what falls short, and a tick is the benchmark.</p>`);
    }
    if (s.average !== undefined && s.minimum) {
      const top = Math.max(s.average, s.minimum.dscr, b.average, b.minimum, 1);
      const aw = s.averageWithout;
      out.push(`<ul class="rows">
        <li><div class="top"><span>DSCR, average</span><span class="n${s.average < b.average ? ' bad' : ''}">${x2(s.average)}</span></div>
          ${cover({ have: s.average, need: 1, tick: b.average, top, label: `Average DSCR ${x2(s.average)} against the benchmark ${x2(b.average)}` })}
          <p class="sub">The benchmark is ${x2(b.average)}.${aw ? ` ${x2(aw.value)} without ${esc(aw.fy)}, the last part year.` : ''}</p></li>
        <li><div class="top"><span>DSCR, lowest year</span><span class="n${s.minimum.dscr < b.minimum ? ' bad' : ''}">${x2(s.minimum.dscr)}</span></div>
          ${cover({ have: s.minimum.dscr, need: 1, tick: b.minimum, top, label: `Lowest year’s DSCR ${x2(s.minimum.dscr)} against the benchmark ${x2(b.minimum)}` })}
          <p class="sub">The benchmark is ${x2(b.minimum)}. The lowest year is ${esc(s.minimum.fy)}.</p></li>
      </ul>
      <p class="key">DSCR is the cash made for each ₹1 the loan takes: the box is the cash, the ink the ₹1.</p>`);
    }
    if (s.emi !== undefined) out.push(`<p class="loan-line">${N(rs(s.emi, 2))} a month for ${N(s.instalments)} months. Interest over the whole loan: ${N(rs(s.totalInterest))}.</p>`);
    if (w.note) out.push(`<p class="note">${esc(w.note)} <a href="https://arthaganit.com/dscr/">Make the cash check</a></p>`);
    return out.join('');
  }

  function pin(s) {
    const w = s.words || {}, el = $('pin');
    el.dataset.state = s.state;
    el.innerHTML = w.hero ? `<b>Can carry ${esc(w.hero.figure)}</b><span>asked ${esc(lc(s.asked))}</span>${s.minimum ? `<span>lowest year ${x2(s.minimum.dscr)}</span>` : ''}` : `<b>${esc(w.verdict || '')}</b>`;
  }

  function room(s) {
    const r = s.room || {}, b = s.benchmark, li = [], cur = s.instalments, min = x2(b.minimum);
    const year = (fy) => s.years.find((y) => y.fy === fy);
    let h2 = 'What would change the answer.';
    {
      const most = s.most !== undefined ? Math.floor(s.most) : 0, n = s.shortest && s.shortest.instalments, p = [];
      if (s.state === 'carries') {
        if (most > s.asked) p.push(`up to ${rs(most)}`);
        if (n && cur && n < cur) p.push(`repaid in ${n} months`);
        if (p.length) h2 = `There is room: ${p.join(', or ')}.`;
      } else if (s.state === 'short') {
        if (most >= 1) p.push(`at ${rs(most)}`);
        if (n && cur && n > cur) p.push(`repaid over ${n} months`);
        if (p.length) h2 = `It works ${p.join(', or ')}.`;
      } else if (r.profitRise) h2 = `${r.profitRise.fy} needs ${rs(r.profitRise.amount)} more profit to reach ${min}.`;
    }

    if (s.most !== undefined && s.most >= 1 && s.asked) {
      const most = Math.floor(s.most), same = Math.abs(most - s.asked) < 1;
      if (same) li.push(`<li><p class="say">You are asking for the most this cash carries, ${N(rs(most))}${s.limitedBy ? `, set by ${esc(s.limitedBy)}` : ''}.</p></li>`);
      else li.push(`<li><p class="say">${most > s.asked ? 'The most this cash carries is' : 'This cash carries'} ${N(rs(most))}${s.limitedBy ? `, set by ${esc(s.limitedBy)}` : ''}.</p>
        <button class="act" data-do="most" data-v="${most}">Borrow ${rs(most)}${most > s.asked ? '' : ' instead'}</button></li>`);
    }
    if (s.shortest && cur) {
      const n = s.shortest.instalments, low = s.shortest.minimum !== undefined ? `: the lowest year would be ${N(x2(s.shortest.minimum))}` : '';
      const drag = `<label class="drag"><span class="sr">Try another repayment time, in months</span><input type="range" id="f-drag" min="12" max="180" step="1" value="${cur}"><output id="o-drag" for="f-drag">Drag to try another time: ${cur} months now.</output></label>`;
      if (n === cur) li.push(`<li><p class="say">${N(cur)} months is the shortest repayment that works.</p>${drag}</li>`);
      else li.push(`<li><p class="say">Repaid ${n < cur ? 'in' : 'over'} ${N(n)} months instead of ${cur}, it ${n < cur ? 'still works' : 'works'}${low}.</p>
        <div class="side">${cover({ have: cur, need: n, label: `${n} months against ${cur} now` })}${n < cur ? ends(`${n} months`, `${cur} now`) : ends(`${cur} now`, `${n} months`)}</div>
        <button class="act" data-do="months" data-v="${n}">Repay in ${n} months</button>${drag}</li>`);
    }
    if (r.profitFall) {
      const f = r.profitFall, y = year(f.fy), need = y && (f.pct !== undefined ? y.pbdit * (1 - f.pct / 100) : y.pbdit - f.amount);
      li.push(`<li><p class="say">Profit may fall by ${N(rs(f.amount))}${f.pct !== undefined ? ` (${f.pct.toFixed(1)}%)` : ''} in ${esc(f.fy)} before that year drops to ${min}.</p>
        ${y ? `<div class="side">${cover({ have: y.pbdit, need, label: `Profit needed against the profit of ${f.fy}` })}${ends('needed', `profit in ${esc(f.fy)} ${N(rs(y.pbdit))}`)}</div>` : ''}</li>`);
    }
    if (r.profitRise) {
      const f = r.profitRise, y = year(f.fy);
      li.push(`<li><p class="say">Profit must rise by ${N(rs(f.amount))}${f.pct !== undefined ? ` (${f.pct.toFixed(1)}%)` : ''} in ${esc(f.fy)} for that year to reach ${min}.</p>
        ${y ? `<div class="side">${cover({ have: y.pbdit, need: y.pbdit + f.amount, label: `Profit of ${f.fy} against the profit needed` })}${ends(`profit in ${esc(f.fy)} ${N(rs(y.pbdit))}`, 'needed')}</div>` : ''}</li>`);
    }
    if (r.rateRise) li.push(`<li><p class="say">The rate may rise ${N(x2(r.rateRise.points))} points above ${facts.ratePct}% before a year falls to ${min}.</p>
      <div class="side">${cover({ have: facts.ratePct + r.rateRise.points, need: facts.ratePct, label: `Today’s rate against the rate at which a year falls to ${min}` })}${ends(`${facts.ratePct}% now`, 'room to rise')}</div></li>`);
    else if (r.rateBeyond) li.push(`<li><p class="say">The rate may rise ${esc(r.rateBeyond)} above ${facts.ratePct}% and no year falls to ${min}.</p></li>`);

    const sales = `₹<input class="h${facts.sales ? '' : ' ghost'}" id="f-sales" inputmode="numeric" autocomplete="off" aria-label="This year’s sales, in rupees" placeholder="type it" value="${facts.sales ? inr(facts.sales) : ''}">`;
    if (!s.stress) li.push(`<li><p class="say">Banks also test the DSCR with the sales price 5% lower and with costs 10% higher. Add this year’s sales to see them: ${sales}</p></li>`);
    else {
      li.push(`<li><p class="say">Banks also test the DSCR with the sales price 5% lower and with costs 10% higher, on this year’s sales of ${sales}.</p></li>`);
      for (const t of s.stress) if (t.minimum !== undefined) li.push(`<li><p class="say">${esc(t.label)}: the lowest year is ${N(`<span class="${t.meets ? '' : 'bad'}">${x2(t.minimum)}</span>`)}${t.fy ? ` in ${esc(t.fy)}` : ''}, ${t.meets ? 'still 1.00 or more' : 'below 1.00'}.</p>
        <div class="side">${cover({ have: t.minimum, need: 1, top: Math.max(t.minimum, 1.6), label: `${t.label}: ${x2(t.minimum)} against 1.00` })}${ends('the ₹1 due', t.meets ? 'cash' : 'short of ₹1')}</div></li>`);
    }

    const row = (name, f) => `<tr><th scope="row">${name}</th>${kept.map((k) => `<td>${f(k.facts, k.sheet)}</td>`).join('')}<td>${f(facts, s)}</td></tr>`;
    const cmp = kept.length ? `<table class="compare"><thead><tr><th></th>${kept.map((k, i) => `<th scope="col">Set aside ${i + 1}<br><button class="linkish" data-do="drop" data-v="${i}">Remove</button></th>`).join('')}<th scope="col">Now</th></tr></thead><tbody>
      ${row('Loan', (f) => rs(f.amount))}${row('Rate', (f) => f.ratePct + '%')}${row('Repaid in', (f) => months(f) + ' months')}
      ${row('EMI', (f, t) => t.emi !== undefined ? rs(t.emi, 2) : '—')}${row('DSCR, average', (f, t) => t.average !== undefined ? x2(t.average) : '—')}
      ${row('DSCR, lowest year', (f, t) => t.minimum ? x2(t.minimum.dscr) : '—')}${row('Most it carries', (f, t) => t.most !== undefined ? rs(t.most) : '—')}</tbody></table>` : '';
    li.push(`<li><p class="say">Set this loan aside and try it another way: up to 4 side by side, each worked again in full.</p>
      <button class="act quiet" data-do="keep"${kept.length >= 3 ? ' disabled' : ''}>Set this one aside</button>${cmp ? `<div style="grid-column:1/-1;overflow-x:auto">${cmp}</div>` : ''}</li>`);

    return `<h2 id="h-room">${esc(h2)}</h2><ul class="room">${li.join('')}</ul>`;
  }

  const ROWS = [
    ['pbdit', 'Profit', 'Profit before interest, depreciation and tax', '', [1, 2]],
    ['interest', '− Interest', 'Less: interest on this loan', 'less'],
    ['pbt', 'Before tax', 'Profit before tax', ''],
    ['tax', '− Tax', 'Less: tax', 'less', [4]],
    ['pat', 'After tax', 'Profit after tax', ''],
    ['interest', '+ Interest', 'Add back: interest on this loan', 'less'],
    ['cash', 'Cash (A)', 'Cash to pay the loan (A)', 'sum'],
    ['principal', 'Repaid', 'Instalments on this loan (principal)', 'gapline', [5]],
    ['interest', 'Interest', 'Interest on this loan', ''],
    ['service', 'Due (B)', 'What the loan takes (B)', 'sum'],
    ['dscr', 'DSCR', 'DSCR, A ÷ B', 'result', [6, 7]],
    ['closing', 'Still owed', 'Still owed at the year’s end', 'gapline'],
  ];
  const NOTES = (b) => [
    ['Profit as sales grow', 'grows in step with sales.', 'Only the growth in sales is asked, so profit keeps this year’s share of sales.'],
    ['Extra income from what the loan buys', 'none, beyond the growth.', 'Leaving it out errs low, on the careful side.'],
    ['Other non-cash costs and lease rent', 'none.', 'Few small businesses have them.'],
    ['The profit the tax sees', 'the profit as the books give it: taxes, duties and the employer’s provident fund and gratuity dues paid by the return’s due date, and a firm’s partners’ interest and pay within the Act’s limits.', 'Most businesses pay their dues on time and pay partners within the limits; either one unmet raises the tax.'],
    ['Money the owners lent the business', 'stays in until this loan is repaid.', 'A usual condition of a term loan.'],
    ['How the bank works it out', 'the usual way for a term loan.', 'How banks and chartered accountants usually work it for a term loan.'],
    ['The benchmark tested', `average ${x2(b.average)}, lowest year ${x2(b.minimum)}.`, 'The figures lenders most often quote; each lender sets its own.'],
  ];
  const sup = (ns) => ns ? `<sup>${ns.map((n) => `<a href="#n${n}" data-note="${n}" aria-label="Note ${n}">${n}</a>`).join(' ')}</sup>` : '';

  function statement(s) {
    const ys = s.years, b = s.benchmark, h = s.room && s.room.headroom;
    if (!ys.length || !s.total) return '';
    let h2 = 'Year by year, how the cash covers the loan.';
    if (h) h2 = h.amount >= 0 ? `${h.fy} is the tightest year: its cash is ${rs(h.amount)} above what ${x2(b.minimum)} needs.` : `${h.fy} falls ${rs(Math.abs(h.amount))} short of the cash ${x2(b.minimum)} needs.`;
    const top = Math.max(...ys.map((y) => Math.max(y.cash, y.service * b.minimum))) || 1;
    const bar = (y, i) => {
      const have = Math.max(y.cash, 0), tick = y.service * b.minimum, gap = tick > have ? tick - have : 0;
      return `<th scope="col"><button class="yr" data-y="${i}" aria-expanded="${i === openYear}" aria-label="${esc(y.fy)}${y.part ? ', ' + esc(y.part) : ''}: cash ${rs(y.cash)}, the loan takes ${rs(y.service)}, DSCR ${x2(y.dscr)}. Show its months.">
        <span class="bar${y.part ? ' part' : ''}" style="--have:${pc(have / top)};--need:${pc(Math.min(y.service, have) / top)};--tick:${pc(tick / top)}${gap ? `;--gap:${pc(gap / top)}` : ''}"><i class="need"></i>${gap ? '<i class="gap"></i>' : ''}<i class="tick"></i></span>
        <span class="fy"><span class="c">${esc(y.fy.slice(0, 2))}</span>${esc(y.fy.slice(2))}</span></button></th>`;
    };
    const cell = (key, v) => v === undefined ? '' : key === 'dscr' ? x2(v) : unit === 'lakh' ? lk(v) : inr(v);
    const body = ROWS.map(([key, brief, full, cls, ns]) => `<tr class="${cls}"><th scope="row"><span class="brief">${brief}</span><span class="full">${full}</span>${sup(ns)}</th>${ys.map((y) => {
      const c = key === 'dscr' ? [y.fy === (s.minimum && s.minimum.fy) ? 'low' : '', y.dscr < b.minimum ? 'bad' : ''].join(' ').trim() : '';
      return `<td${c ? ` class="${c}"` : ''}>${cell(key, y[key])}</td>`;
    }).join('')}<td${key === 'dscr' && s.total.dscr < b.average ? ' class="bad"' : ''}>${key === 'closing' ? '' : cell(key, s.total[key])}</td></tr>`).join('');
    const parts = ys.filter((y) => y.part);
    const m = s.marks, oy = openYear !== null ? ys[openYear] : null;
    const monthsBlock = oy ? `<div class="months" id="months"><div class="mh"><h3>${esc(oy.fy)}, month by month, in rupees</h3><button class="linkish" data-do="close">Close</button></div>
      <table class="mt"><thead><tr><th scope="col">Month</th><th scope="col">Paid</th><th scope="col">Repaid</th><th scope="col">Interest</th><th scope="col">Still owed</th></tr></thead><tbody>
      ${oy.months.map((x) => `<tr><th scope="row">${esc(x.month)}</th><td>${inr(x.paid)}</td><td>${inr(x.principal)}</td><td>${inr(x.interest)}</td><td>${inr(x.closing)}</td></tr>`).join('')}</tbody></table></div>` : '';
    const notes = NOTES(b);
    return `<h2 id="h-sheet">${esc(h2)}</h2>
      <div class="st-head"><span>Each column: the box is the year’s cash, the ink is what the loan takes, the tick is ${x2(b.minimum)} times that. Tap a year for its months.</span>
        <span class="unit" role="group" aria-label="Figures in"><button data-unit="lakh" aria-pressed="${unit === 'lakh'}">₹ lakh</button><button data-unit="rupees" aria-pressed="${unit === 'rupees'}">To the rupee</button></span></div>
      <div class="st-wrap"><table class="st ${unit}" style="--cols:${ys.length + 1}">
        <colgroup><col class="lab">${ys.map((y, i) => `<col${i === openYear ? ' class="on"' : ''}>`).join('')}<col></colgroup>
        <thead><tr><td></td>${ys.map(bar).join('')}<th scope="col" class="all">All years</th></tr></thead><tbody>${body}</tbody></table></div>
      ${monthsBlock}
      ${m ? `<p class="foot">${s.instalments} instalments: the first in ${esc(m.first)}, half repaid by ${esc(m.half)}, the last in ${esc(m.last)}.</p>` : ''}
      ${parts.length ? `<p class="foot">A dashed box is a part year (${parts.map((y) => `${esc(y.fy)}: ${esc(y.part.replace(/^part year, /, ''))}`).join('; ')}). A part year counts the whole year’s cash against only the instalments that fall in it, so its DSCR can run high.</p>` : ''}
      <p class="foot">Nil in every year, so left out<sup><a href="#n3" data-note="3" aria-label="Note 3">3</a></sup>: depreciation, other non-cash charges, interest on working capital. The downloaded statement lists every line.</p>
      <h3 style="margin-top:1.75rem">We filled in ${notes.length} things you were not asked, each the usual way.</h3>
      <ol class="notes">${notes.map(([what, val, why], i) => `<li id="n${i + 1}"><span><b>${what}:</b> ${val} <span class="why">${why}</span></span></li>`).join('')}</ol>
      <p class="foot"><a href="https://arthaganit.com/dscr/">Change them in Professional mode</a></p>`;
  }

  const setBox = (id, v) => { const el = $(id); if (document.activeElement !== el) el.value = v; el.style.width = Math.max(String(el.value).length, 2) + 0.6 + 'ch'; };
  function syncCase(s) {
    const n = facts.instalments, odd = n && n % 12 !== 0;
    setBox('f-profit', inr(facts.profit)); setBox('f-growth', String(facts.growthPct)); setBox('f-amount', inr(facts.amount)); setBox('f-rate', String(facts.ratePct));
    setBox('f-term', String(odd ? n : n ? n / 12 : facts.years)); $('c-unit').textContent = odd ? 'months' : 'years';
    $('c-span').textContent = s.marks ? `from ${s.marks.first} to ${s.marks.last}` : 'from Oct 2026';
    $('reset').hidden = JSON.stringify(facts) === JSON.stringify(BASE);
  }

  function render() {
    const s = sheet, live = s.state !== 'wait';
    $('answer').innerHTML = answer(s); pin(s); syncCase(s);
    $('room').hidden = !live; $('sheet').hidden = !live || !s.years.length;
    if (live) { $('room').innerHTML = room(s); $('sheet').innerHTML = statement(s); }
    const sb = $('f-sales'); if (sb) sb.style.width = Math.max(sb.value.length, 6) + 0.6 + 'ch';
    if (refocus && $(refocus)) $(refocus).focus({ preventScroll: true });
    refocus = null;
  }
  function update(next, why) {
    const before = facts;
    try { facts = next; const t = AG.work(facts); if (openYear !== null && openYear >= t.years.length) openYear = null; sheet = t; $('case-msg').textContent = ''; }
    catch (e) { facts = before; $('case-msg').textContent = why || 'That figure could not be worked. The page keeps the last one.'; }
    render();
  }

  const num = (v) => Number(String(v).replace(/[,\s₹%]/g, ''));
  const say = (t) => { $('case-msg').textContent = t; render(); };
  const FIELDS = {
    'f-profit': (n) => n >= 0 ? { ...facts, profit: n } : 'Type the profit in rupees, as 5,00,000.',
    'f-growth': (n) => n >= -50 && n <= 100 ? { ...facts, growthPct: n } : 'Type the growth as a per cent, between −50 and 100.',
    'f-amount': (n) => n > 0 ? { ...facts, amount: n } : 'Type the loan in rupees, as 10,00,000.',
    'f-rate': (n) => n > 0 && n <= 50 ? { ...facts, ratePct: n } : 'Type the rate as a per cent, up to 50.',
    'f-term': (n) => {
      const odd = facts.instalments && facts.instalments % 12 !== 0, f = { ...facts };
      if (!Number.isInteger(n)) return 'Type a whole number.';
      if (odd) { if (n < 6 || n > 360) return 'Type between 6 and 360 months.'; f.instalments = n; return f; }
      if (n < 1 || n > 30) return 'Type between 1 and 30 years.'; f.years = n; delete f.instalments; return f;
    },
    'f-sales': (n) => { const f = { ...facts }; if (n > 0) f.sales = n; else delete f.sales; return f; },
  };
  const setMonths = (n) => { const f = { ...facts }; if (n % 12 === 0) { f.years = n / 12; delete f.instalments; } else f.instalments = n; return f; };

  const dscr = $('v-dscr');
  dscr.addEventListener('change', (e) => {
    const id = e.target.id;
    if (id === 'f-drag') { refocus = 'f-drag'; update(setMonths(Number(e.target.value))); return; }
    if (!FIELDS[id]) return;
    const raw = e.target.value.trim(), n = num(raw);
    if (id === 'f-sales' && raw === '') { update(FIELDS[id](0)); return; }
    if (raw === '' || !Number.isFinite(n)) { e.target.blur(); say('Type a number.'); return; }
    const next = FIELDS[id](n);
    if (typeof next === 'string') { e.target.blur(); say(next); } else update(next);
  });
  dscr.addEventListener('input', (e) => {
    if (e.target.id === 'f-drag') $('o-drag').textContent = `${e.target.value} months: let go to work it out.`;
    else if (e.target.classList.contains('h')) e.target.style.width = Math.max(e.target.value.length, e.target.id === 'f-sales' ? 6 : 2) + 0.6 + 'ch';
  });
  dscr.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('h')) e.target.blur(); });
  dscr.addEventListener('focusin', (e) => { if (e.target.classList.contains('h')) e.target.select(); });
  dscr.addEventListener('click', (e) => {
    const note = e.target.closest('[data-note]');
    if (note) { e.preventDefault(); const li = $('n' + note.dataset.note); li.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); li.style.background = 'var(--wash)'; setTimeout(() => { li.style.background = ''; }, 1800); return; }
    const yr = e.target.closest('.yr');
    if (yr) { const i = Number(yr.dataset.y); openYear = openYear === i ? null : i; $('sheet').innerHTML = statement(sheet); const b = $('sheet').querySelector(`.yr[data-y="${i}"]`); if (b) b.focus({ preventScroll: true }); return; }
    const u = e.target.closest('[data-unit]');
    if (u) { unit = u.dataset.unit; $('sheet').innerHTML = statement(sheet); const b = $('sheet').querySelector(`[data-unit="${unit}"]`); if (b) b.focus({ preventScroll: true }); return; }
    const take = e.target.closest('[data-take]');
    if (take) { const k = take.dataset.take; $('said').textContent = `A drawing here, because this viewer blocks files: on the site, ${k === 'Print' ? 'this prints' : k + ' downloads'} the statement.`; return; }
    if (e.target.id === 'reset') { openYear = null; update({ ...BASE }); return; }
    const d = e.target.closest('[data-do]');
    if (!d) return;
    const v = Number(d.dataset.v);
    if (d.dataset.do === 'most') update({ ...facts, amount: v });
    else if (d.dataset.do === 'months') update(setMonths(v));
    else if (d.dataset.do === 'keep') { kept.push({ facts: { ...facts }, sheet }); render(); }
    else if (d.dataset.do === 'drop') { kept.splice(v, 1); render(); }
    else if (d.dataset.do === 'close') { const i = openYear; openYear = null; $('sheet').innerHTML = statement(sheet); const b = $('sheet').querySelector(`.yr[data-y="${i}"]`); if (b) b.focus({ preventScroll: true }); }
  });

  // ---------- The estimate, in the same parts (figures copied from today's page; not live) ----------
  function estimate() {
    const levels = [['Basic', 8.40, '₹8,40,271'], ['Standard', 12.47, '₹12,47,185'], ['Premium', 18.30, '₹18,30,111'], ['Luxury', 28.41, '₹28,41,479'], ['Bespoke', 54.71, '₹54,71,441']];
    const total = 840271;
    const secs = [['Kitchen', '5 items', 229125], ['Bathrooms', '14 items', 131647], ['Flooring', '6 items', 110693], ['Doors and windows', '9 items', 99866], ['Civil and repairs', '12 items', 88415],
      ['Electrical and lights', '23 items', 68945], ['Walls and paint', '7 items', 46081], ['Plumbing', '7 items', 41560], ['Waterproofing', '3 items', 23939]];
    const off = [['Ceiling', 'Nothing at this level'], ['Wardrobes and storage', 'Off'], ['Appliances', 'Off'], ['Smart home and security', 'Off'], ['Furniture', 'Off'], ['Soft furnishings', 'Off']];
    $('v-estimate').innerHTML = `<p class="drawn">The same parts on a different tool. The figures are the engine’s, copied from today’s estimate page for this case; this page is a drawing and does not work them again.</p>
    <div class="desk"><div class="spine">
      <header class="answer"><h1>The work will cost about ${N('₹8.4 lakh')}.</h1><p class="tail">A planning estimate. Exact: ₹8,40,271, which is ₹840 a sq ft of carpet area.</p>
        <div>${cover({ have: 9, need: 6.5, tick: 8.4, big: true, label: 'From ₹6.5 lakh with the cheapest choices to ₹9 lakh with the dearest; this estimate is ₹8.4 lakh' })}${ends(`cheapest choices ${N('₹6.5 lakh')}`, `dearest ${N('₹9 lakh')}`)}</div>
        <p class="key">Ink is what it costs whatever you pick. White is the room your choices have: 40 of the 86 items offer one at Basic. The tick is this estimate.</p>
        <ul class="levels">${levels.map(([n, v, x], i) => `<li${i ? '' : ' class="chosen"'}><span>${n}</span>${cover({ have: v, need: v, top: 54.71, label: `${n}: ${x}` })}<span class="n">${v.toFixed(2)}</span></li>`).join('')}</ul>
        <p class="key">Each level as a package, in ₹ lakh. The inked one is yours; tap another to switch.</p>
      </header>
      <div class="case"><p>Worked for a repair or renovation of a <span class="h">2 BHK</span> <span class="h">flat</span> in <span class="h">Pune</span>, <span class="h">1,000</span> sq ft of carpet area, at <span class="h">Basic</span>.</p></div>
    </div><div class="body">
      <section><h2>The kitchen is the largest part: ₹2,29,125 of ₹8,40,271.</h2>
        <table class="parts"><tbody>${secs.map(([n, it, v]) => `<tr><th scope="row">${n} <small>${it}</small></th><td class="m">${cover({ have: total, need: v, label: `${n}: ${inr(v)} of ${inr(total)}` })}</td><td class="amt">${inr(v)}</td></tr>`).join('')}
        ${off.map(([n, w]) => `<tr class="off"><th scope="row">${n}</th><td class="m"></td><td class="amt" style="font-family:var(--text);font-weight:400">${w}</td></tr>`).join('')}
        <tr class="total"><th scope="row">Total, ₹</th><td class="m"></td><td class="amt">8,40,271</td></tr></tbody></table>
        <p class="foot">Fixed works ₹8,17,993 and equipment ₹22,278. Each section opens to its items in place, as today.</p></section>
      <section><h2>One thing to check: 1,000 sq ft is large for a 2 BHK.</h2>
        <ul class="room"><li><p class="say">A 2 BHK is usually 650–850 sq ft of carpet area; yours is 1,000.</p></li>
        <li><p class="say">8 rooms: add or take out a room, size each, give one its own level.</p><button class="act quiet">Change the rooms</button></li>
        <li><p class="say">How this is worked out, and a contractor’s quotation with its items typed instead, sit here as today.</p></li></ul></section>
      <section><h2>The same figures, as a paper.</h2>
        <div class="block"><div class="wide"><span class="paper">Planning estimate</span></div>
          <div><label for="e-owner">Owner’s name</label><input id="e-owner" autocomplete="off"></div><div class="r"><label for="e-addr">Property’s address</label><input id="e-addr" autocomplete="off"></div>
          <div><label for="e-lender">Lender</label><input id="e-lender" autocomplete="off"></div><div class="r"><label for="e-by">Prepared by</label><input id="e-by" autocomplete="off"></div>
          <div class="wide take"><button class="act">PDF</button><button class="act quiet">Excel</button><button class="act quiet">Word</button><button class="act quiet">Print</button></div>
          <div class="wide take"><span style="flex:1 1 14rem;font-size:0.875rem">A bill of quantities with the rates left blank, for contractors to quote.</span><button class="act quiet">PDF</button><button class="act quiet">Excel</button><button class="act quiet">Word</button></div>
        </div></section>
    </div></div>`;
  }

  // ---------- The thinking ----------
  function thinking() {
    $('v-thinking').innerHTML = `/*THINK*/`;
  }

  // ---------- Views ----------
  const VIEWS = ['dscr', 'estimate', 'thinking'];
  let seen = true;
  function show() {
    const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'dscr';
    VIEWS.forEach((x) => { $('v-' + x).hidden = x !== v; });
    document.querySelectorAll('.strip a').forEach((a) => { if (a.dataset.v === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('pin').classList.toggle('show', v === 'dscr' && !seen);
    $('pin').dataset.view = v;
  }
  addEventListener('hashchange', () => { show(); scrollTo(0, 0); });
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { seen = es[0].isIntersecting; $('pin').classList.toggle('show', !seen && $('pin').dataset.view === 'dscr'); }).observe($('answer'));

  const d = new Date(), two = (n) => String(n).padStart(2, '0');
  $('r-date').textContent = `${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()}`;
  document.body.classList.add('first'); setTimeout(() => document.body.classList.remove('first'), 1600);
  sheet = AG.work(facts); render(); estimate(); thinking(); show();
})();
