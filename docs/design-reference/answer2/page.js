// Places and formats what AG.work and AG.plans return; it works nothing out. A position may be drawn (a bar's height,
// the lender's mark); every figure printed is the engine's own.
(() => {
  const { work, plans, fmt, borrowers } = AG, { inr, rs } = fmt;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const x2 = (v) => v.toFixed(2);
  const n = (t) => `<span class="n">${t}</span>`;
  const paise = (v) => '₹' + v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const term = (m) => { const y = Math.floor(m / 12), r = m % 12, ys = y ? `${y} year${y > 1 ? 's' : ''}` : ''; return r ? `${ys}${ys ? ' ' : ''}${r} month${r > 1 ? 's' : ''}` : ys; };
  const pct = (v) => (v === undefined ? '' : ` (${Math.round(v)}%)`);
  const lower = (t) => t.charAt(0).toLowerCase() + t.slice(1).replace(/\.$/, '');

  const BASE = { borrower: 'firm', profit: 500000, growthPct: 10, amount: 1000000, ratePct: 12, years: 5, disbursed: '2026-10' };
  const CASES = [
    ['₹10 lakh over 5 years', BASE],
    ['It falls short', { ...BASE, profit: 300000 }],
    ['It cannot carry it', { ...BASE, profit: 0 }],
    ['Seven years, sales given', { ...BASE, years: 7, sales: 4000000 }],
    ['Crores', { ...BASE, profit: 25000000, amount: 80000000 }],
    ['Thousands', { ...BASE, profit: 60000, amount: 90000 }],
    ['A figure still missing', { ...BASE, profit: NaN }],
  ];
  let start = BASE, facts = { ...BASE }, sheet, opts = [], used = null;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // 1. Can it carry the loan? The word, then the engine's own sentence.
  const WORD = { carries: 'Yes.', short: 'Not as asked.', cannot: 'No.', wait: 'Not yet.' };
  const said = (s) => { const w = s.words || {}, h = w.hero; return h ? `${esc(h.who)} ${esc(h.lead)} ${n(esc(h.figure))}${h.tail ? ', ' + esc(lower(h.tail)) : ''}.` : esc(w.verdict || ''); };
  const fy = (t) => `<span class="nw">${esc(t)}</span>`;
  const answer = (s) => `<section aria-labelledby="h-answer"><h1 class="qa" id="h-answer"><span class="q">Can my business carry this loan?</span> <span class="a"><b>${WORD[s.state]}</b> ${said(s)}</span></h1></section>`;

  // 2. Why? One sentence in rupees, the years drawn, then the lender's tests with a plain YES or NO.
  function why(s) {
    const ys = s.years, b = s.benchmark, low = s.minimum, h = s.room && s.room.headroom;
    if (s.state === 'wait' || !ys.length || !low) return '';
    const tests = [[`The lowest year, ${fy(low.fy)}`, b.minimum, low.dscr, 'the lowest year']];
    if (s.average !== undefined) tests.push(['The average over the loan', b.average, s.average, 'the average over the loan']);
    if (s.averageWithout) tests.push([`The average without ${fy(s.averageWithout.fy)}, a part year`, b.average, s.averageWithout.value, `the average without ${esc(s.averageWithout.fy)}, a part year,`]);
    const fail = tests.find((t) => t[2] < t[1]);
    let a;
    if (h && h.amount < 0) a = `In ${fy(h.fy)} the cash is ${n(rs(-h.amount))} short of what lenders look for.`;
    else if (s.state !== 'carries' && fail) a = `Each year passes, but ${fail[3]} is ${n(x2(fail[2]))}, and lenders look for ${n(x2(fail[1]))}.`;
    else if (h) a = `Even in the tightest year, ${fy(h.fy)}, the cash is ${n(rs(h.amount))} above what lenders look for.`;
    else a = 'Every year’s cash covers what the loan takes.';
    const top = Math.max(...ys.map((y) => Math.max(y.cash, y.service * b.minimum))) || 1, f = (v) => (v / top).toFixed(4);
    const cols = ys.map((y) => {
      const cash = Math.max(y.cash, 0), mark = y.service * b.minimum, gap = Math.max(mark - cash, 0);
      const cls = [y.part ? 'part' : '', y.fy === low.fy ? 'low' : '', y.dscr < b.minimum ? 'bad' : ''].join(' ').trim();
      return `<div${cls ? ` class="${cls}"` : ''}><div class="plot" style="--cash:${f(cash)};--due:${f(Math.min(y.service, cash))};--mark:${f(mark)};--gap:${f(gap)}"><i class="cash"></i><i class="due"></i>${gap ? '<i class="gap"></i>' : ''}<i class="mark"></i></div>
        <div class="lab">${n(x2(y.dscr))}<span class="fy"><span class="c">${esc(y.fy.slice(0, 2))}</span>${esc(y.fy.slice(2))}</span></div></div>`;
    }).join('');
    const t = ys.find((y) => y.fy === low.fy), parts = ys.filter((y) => y.part), bad = t.dscr < b.minimum;
    const partNote = parts.length ? ` A dashed box is a part year (${partsText(parts, true)}).` : '';
    return `<section aria-labelledby="h-why"><h2 class="qa" id="h-why"><span class="q">${s.state === 'carries' ? 'Why?' : 'Why not?'}</span> <span class="a">${a}</span></h2>
      <div class="years${ys.length > 6 ? ' many' : ''}" style="--n:${ys.length}" role="img" aria-label="Each year’s cash against what the loan takes. ${ys.map((y) => `${y.fy}: ${x2(y.dscr)}`).join(', ')}.">${cols}</div>
      <div class="key"><span class="t">${esc(t.fy)}, ${bad ? 'the lowest year' : 'the tightest year'}</span>
        <span class="sw"></span><span>Cash to pay the loan</span><span class="v n">${rs(t.cash)}</span>
        <span class="sw due"></span><span>What the loan takes</span><span class="v n">${rs(t.service)}</span>
        <span class="sw mark"></span><span>The lender’s mark, ${x2(b.minimum)} times that</span><span></span>
        ${bad ? '<span class="sw gap"></span><span>Short of the mark</span><span></span>' : ''}</div>
      <p class="aside">Under each year: its cash for every ₹1 the loan takes. Banks call it the DSCR.${partNote}${s.words && s.words.note ? ' ' + esc(s.words.note) : ''}</p>
      <table class="tests"><caption>The lender’s tests</caption>
        <thead><tr><th scope="col">Cash for every ₹1 the loan takes</th><th scope="col">Lenders look for</th><th scope="col">Yours</th><th scope="col"><span class="sr">Passes</span></th></tr></thead>
        <tbody>${tests.map(([label, want, mine]) => `<tr${mine < want ? ' class="no"' : ''}><th scope="row">${label}</th><td class="n">${x2(want)}</td><td class="n mine">${x2(mine)}</td><td class="yn">${mine < want ? 'NO' : 'YES'}</td></tr>`).join('')}</tbody></table>
    </section>`;
  }

  // When it falls short, what would make it work comes straight after the answer: the ready plans, one button each.
  // The part years, each with the engine's own count; said once for all only when the counts are the same.
  function partsText(ps, short) {
    const t = (y) => esc(short ? y.part.replace(/^part year, /, '') : y.part);
    return ps.every((y) => y.part === ps[0].part) ? `${ps.map((y) => esc(y.fy)).join(' and ')}: ${t(ps[0])}${ps.length > 1 ? ' each' : ''}` : ps.map((y) => `${esc(y.fy)}: ${t(y)}`).join('; ');
  }
  function fix(s) {
    const rise = s.room && s.room.profitRise;
    if (used) return `<p class="using"><span>Now using “${esc(used.title)}”. You asked for ${rs(used.was.amount)} over ${term(used.was.instalments || used.was.years * 12)}.</span><button class="linkish" id="undo">Go back to that</button></p>`;
    if (s.state !== 'short' && s.state !== 'cannot') return '';
    const now = (o, label) => (o.rows.find((x) => x.label === label) || {});
    const line = (o) => {
      const loan = now(o, 'The loan'), over = now(o, 'Repay over'), own = now(o, 'Your own money'), each = now(o, 'Each instalment');
      const bits = [loan.was ? `a loan of ${loan.now}` : '', over.was ? `over ${over.now}` : '', own.was ? `${own.now} of your own` : ''].filter(Boolean).join(', ');
      return `${bits}${each.now ? `; ${each.now}` : ''}.`;
    };
    let q = 'What would make it work?', a = 'A change to the figures you gave.';
    if (opts.length) a = opts.length === 1 ? 'This.' : `Any of these ${['', '', 'two', 'three', 'four'][opts.length] || opts.length}.`;
    else if (rise) { q = 'What would it take?'; a = `More profit. In ${fy(rise.fy)}, the lowest year, ${n(rs(rise.amount))} more${pct(rise.pct)} brings that year alone to the lender’s mark.`; }
    return `<section aria-labelledby="h-fix"><h2 class="qa" id="h-fix"><span class="q">${q}</span> <span class="a">${a}</span></h2>
      ${opts.length ? `<ul class="plans">${opts.map((o, i) => `<li><span><b>${esc(o.title)}:</b> ${esc(line(o))}</span><span class="more">${esc(o.more)}</span><button class="btn${opts.length > 1 ? ' quiet' : ''}" data-plan="${i}">Use this</button></li>`).join('')}</ul>` : ''}</section>`;
  }

  // 3. What would change it? The answer in a sentence, then the borrower's own figures, each changed where it stands.
  function change(s) {
    const r = s.room || {}, fall = r.profitFall, rise = r.profitRise;
    let q = 'What would change it?', a = 'Change any figure below; the answer follows.';
    if (s.state === 'carries' && fall) { q = 'How much room is there?'; a = `The tightest year, ${fy(fall.fy)}, holds the lender’s mark until profit is ${n(rs(fall.amount))} lower${pct(fall.pct)}${r.rateRise ? `, or interest ${n(x2(r.rateRise.points))} points higher` : ''}.${!r.rateRise && r.rateBeyond ? ` Interest would have to rise ${esc(r.rateBeyond)}.` : ''}${s.average !== undefined || s.averageWithout ? ' The average over the loan has its own mark.' : ''}`; }
    if (s.state === 'short' || s.state === 'cannot') { q = 'What else could I change?'; a = 'Any figure here; the answer follows.'; }
    if (s.state === 'wait') { q = 'What is missing?'; a = 'The figure marked in red.'; }
    $('h-change').innerHTML = `<span class="q">${q}</span> <span class="a">${a}</span>`;
    $('plans').innerHTML = '';
    // Beside each figure, what the engine says about it that the page has not said yet.
    const set = (id, html, bad) => { const el = $(id); el.innerHTML = html || ''; el.classList.toggle('bad', !!bad); };
    set('n-profit', s.state === 'short' && rise && opts.length ? `The lowest year, ${esc(rise.fy)}, needs ${rs(rise.amount)} more profit${pct(rise.pct)} to reach the lender’s mark.` : '');
    set('n-amount', s.emi && s.instalments ? `${s.instalments} instalments of ${paise(s.emi)} a month; ${rs(s.totalInterest)} interest in all.` : '');
    const few = s.shortest && s.state === 'carries' && s.instalments ? s.shortest.instalments : undefined;
    set('n-term', few === undefined ? '' : few < s.instalments ? `${term(few)} is the shortest that still passes.` : few === s.instalments ? 'This is the shortest that passes.' : '');
    set('n-when', s.marks ? `First instalment ${esc(s.marks.first)}, the last ${esc(s.marks.last)}.` : '');
    const st = s.stress || [], extra = facts.sales !== undefined ? (s.needs || []).filter((x) => !/^Profit/.test(x)) : [];
    set('n-sales', st.map((x) => `${esc(x.label)}: ${x.minimum === undefined ? 'not worked' : `the lowest year is ${x2(x.minimum)}${x.fy ? ` (${esc(x.fy)})` : ''}, ${x.meets ? 'and still pays the loan' : '<span style="color:var(--short)">which does not pay the loan in full</span>'}`}.`).concat(s.state === 'wait' ? [] : extra.map(esc)).join('<br>'));
  }

  // 4. What do I hand the lender? The statement itself, as a sheet.
  const ROWS = [
    ['pbdit', 'Profit before interest, depreciation and tax', ''],
    ['interest', 'Less: interest on this loan', ''],
    ['pbt', 'Profit before tax', 'sum'],
    ['tax', 'Less: tax', ''],
    ['pat', 'Profit after tax', ''],
    ['interest', 'Add back: interest on this loan', ''],
    ['cash', 'Cash to pay the loan (A)', 'sum'],
    ['principal', 'Instalments on this loan (principal)', 'gapline'],
    ['interest', 'Interest on this loan', ''],
    ['service', 'What the loan takes (B)', 'sum'],
    ['dscr', 'DSCR, A ÷ B', 'result'],
    ['closing', 'Still owed at the year’s end', 'gapline'],
  ];
  const NOTES = (b) => [
    ['Profit as sales grow', 'grows in step with sales.', 'Only the growth in sales is asked, so profit keeps this year’s share of sales.'],
    ['Extra income from what the loan buys', 'none, beyond the growth.', 'Leaving it out errs low, on the careful side.'],
    ['Other non-cash costs and lease rent', 'none.', 'Few small businesses have them.'],
    ['The profit the tax sees', 'the profit as the books give it.', 'Most businesses pay their dues on time and pay partners within the Act’s limits; either one unmet raises the tax.'],
    ['Money the owners lent the business', 'stays in until this loan is repaid.', 'A usual condition of a term loan.'],
    ['How the bank works it out', 'the usual way for a term loan.', 'How banks and chartered accountants usually work it.'],
    ['The benchmark tested', `average ${x2(b.average)}, lowest year ${x2(b.minimum)}.`, 'The figures lenders most often quote; each lender sets its own.'],
  ];
  function paper(s) {
    const ys = s.years, b = s.benchmark, el = $('paper');
    el.hidden = s.state === 'wait' || !ys.length || !s.total;
    if (el.hidden) { el.innerHTML = ''; return; }
    const big = Math.max(s.asked, ...ys.map((y) => y.pbdit)), u = big >= 1e7 ? ['₹ crore', 1e7] : big >= 1e5 ? ['₹ lakh', 1e5] : ['rupees', 1];
    const sc = (v) => (u[1] === 1 ? inr(v) : (v / u[1]).toFixed(2));
    const dc = (y) => [y.fy === s.minimum.fy ? 'low' : '', y.dscr < b.minimum ? 'bad' : ''].join(' ').trim();
    const wide = `<div style="overflow-x:auto" class="wide-only"><table class="st"><thead><tr><th scope="col">In rupees</th>${ys.map((y) => `<th scope="col">${esc(y.fy)}${y.part ? '<small>part year</small>' : ''}</th>`).join('')}<th scope="col" class="all">All years</th></tr></thead>
      <tbody>${ROWS.map(([k, label, cls]) => `<tr class="${cls}"><th scope="row">${label}</th>${ys.map((y) => `<td${k === 'dscr' && dc(y) ? ` class="${dc(y)}"` : ''}>${y[k] === undefined ? '' : k === 'dscr' ? x2(y[k]) : inr(y[k])}</td>`).join('')}<td class="all${k === 'dscr' && s.total.dscr < b.average ? ' bad' : ''}">${k === 'closing' ? '' : k === 'dscr' ? x2(s.total.dscr) : inr(s.total[k])}</td></tr>`).join('')}</tbody></table></div>`;
    const tall = `<table class="st tall tall-only${u[0] === 'rupees' ? ' tight' : ''}"><thead><tr><th scope="col">In ${u[0]}</th><th scope="col">Profit</th><th scope="col">Tax</th><th scope="col">Cash<small>A</small></th><th scope="col">Loan<small>takes, B</small></th><th scope="col">DSCR<small>A ÷ B</small></th></tr></thead>
      <tbody>${ys.map((y) => `<tr><th scope="row">${esc(y.fy)}${y.part ? '*' : ''}</th><td>${sc(y.pbdit)}</td><td>${sc(y.tax)}</td><td>${sc(y.cash)}</td><td>${sc(y.service)}</td><td${dc(y) ? ` class="${dc(y)}"` : ''}>${x2(y.dscr)}</td></tr>`).join('')}
      <tr class="tot"><th scope="row">All years</th><td>${sc(s.total.pbdit)}</td><td>${sc(s.total.tax)}</td><td>${sc(s.total.cash)}</td><td>${sc(s.total.service)}</td><td${s.total.dscr < b.average ? ' class="bad"' : ''}>${x2(s.total.dscr)}</td></tr></tbody></table>`;
    const parts = ys.filter((y) => y.part), who = (borrowers.find((x) => x.id === facts.borrower) || {}).label || '';
    el.innerHTML = `<h2 class="qa" id="h-paper"><span class="q">What do I hand the lender?</span> <span class="a">${s.state === 'carries' ? 'This statement, as it stands.' : 'This statement. It shows the shortfall as plainly as this page does.'}</span></h2>
      <div class="sheet"><div class="head"><div><h3>Statement of debt service cover (DSCR)</h3>
        <p class="sub">${esc(who)}. A term loan of ${rs(s.asked)} at ${facts.ratePct}% a year${s.emi ? `, repaid in ${s.instalments} monthly instalments of ${paise(s.emi)}` : ''}${s.marks ? `, ${esc(s.marks.first)} to ${esc(s.marks.last)}` : ''}.</p></div></div>
        ${wide}${tall}
        <p class="foot">${parts.length ? `<span class="tall-only">* </span>${partsText(parts)}. ` : ''}<span class="tall-only">The whole statement, line by line and to the rupee, is in the files below. </span>Nil in every year, so left out: depreciation, other non-cash charges, interest on working capital. The files also carry the loan month by month.</p>
        <h4>Filled in for you, each the usual way</h4>
        <ol class="notes">${NOTES(b).map(([what, val, whyso]) => `<li><span><b>${what}:</b> ${val} <span class="why">${whyso}</span></span></li>`).join('')}</ol>
        <div class="take"><a class="btn" href="https://arthaganit.com/dscr/">PDF</a><a class="btn quiet" href="https://arthaganit.com/dscr/">Excel</a><a class="btn quiet" href="https://arthaganit.com/dscr/">Word</a></div>
        <p class="foot">In this proposal the three files open the live page, where they are made today. Print is there too.</p></div>`;
  }

  const sized = CSS.supports('field-sizing', 'content');
  const setBox = (id, v) => { const el = $(id); if (document.activeElement !== el) el.value = v; if (!sized) el.style.width = Math.max(String(el.value).length, 2) + 1 + 'ch'; };
  function render() {
    const s = sheet, m = facts.instalments, odd = m && m % 12 !== 0;
    document.body.dataset.state = s.state;
    $('main').innerHTML = answer(s) + fix(s) + why(s);
    change(s); paper(s);
    setBox('f-profit', Number.isFinite(facts.profit) ? inr(facts.profit) : ''); setBox('f-growth', String(facts.growthPct)); setBox('f-amount', inr(facts.amount)); setBox('f-rate', String(facts.ratePct));
    setBox('f-term', String(odd ? m : m ? m / 12 : facts.years)); $('u-term').textContent = odd ? 'months' : 'years';
    setBox('f-sales', facts.sales === undefined ? '' : inr(facts.sales));
    $('f-when').value = facts.disbursed; $('f-who').value = facts.borrower;
    $('f-profit').setAttribute('aria-invalid', String(!Number.isFinite(facts.profit)));
    $('reset-line').hidden = same(facts, start);
    const pin = $('pin'); pin.dataset.state = s.state; pin.firstElementChild.innerHTML = `<b>${WORD[s.state]}</b> ${said(s)}`;
    if (seen) seen.disconnect();
    seen = new IntersectionObserver(([e]) => pin.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0)); seen.observe($('h-answer'));
  }
  let seen;
  function run() { sheet = work(facts); opts = sheet.state === 'short' ? plans(facts) : []; render(); }

  // A figure changes where it stands; the page works again on leaving the box.
  const NUM = { 'f-profit': 'profit', 'f-growth': 'growthPct', 'f-amount': 'amount', 'f-rate': 'ratePct', 'f-sales': 'sales' };
  $('facts').addEventListener('change', (e) => {
    const el = e.target, raw = el.value.replace(/[₹,\s]/g, ''), v = Number(raw);
    if (el.id in NUM) {
      const key = NUM[el.id];
      if (raw === '' && key === 'sales') delete facts.sales;
      else if (raw === '' && key === 'profit') facts.profit = NaN;
      else if (raw === '' || !Number.isFinite(v) || v < 0) { el.setAttribute('aria-invalid', 'true'); return; }
      else facts[key] = v;
      el.removeAttribute('aria-invalid');
    } else if (el.id === 'f-term') {
      if (!Number.isInteger(v) || v < 1) { el.setAttribute('aria-invalid', 'true'); return; }
      el.removeAttribute('aria-invalid');
      if ($('u-term').textContent === 'months') facts.instalments = v; else { facts.years = v; delete facts.instalments; }
    } else if (el.id === 'f-when') { if (!el.value) return; facts.disbursed = el.value; }
    else if (el.id === 'f-who') facts.borrower = el.value;
    used = null; run();
  });
  $('facts').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); });
  $('facts').addEventListener('input', (e) => { if (!sized && e.target.tagName === 'INPUT' && e.target.type !== 'month') e.target.style.width = Math.max(e.target.value.length, 2) + 1 + 'ch'; });
  document.addEventListener('click', (e) => {
    const p = e.target.closest('[data-plan]');
    if (p) { const o = opts[+p.dataset.plan]; used = { title: o.title, was: { ...facts } }; facts = { ...facts, amount: o.amount, instalments: o.instalments }; run(); $('h-answer').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    else if (e.target.id === 'undo') { facts = { ...used.was }; used = null; run(); }
    else if (e.target.id === 'reset') { facts = { ...start }; used = null; run(); }  });

  $('f-who').innerHTML = borrowers.map((b) => `<option value="${esc(b.id)}">${esc(b.label)}</option>`).join('');
  $('case').innerHTML = CASES.map(([label], i) => `<option value="${i}">${esc(label)}</option>`).join('');
  $('case').addEventListener('change', (e) => { start = CASES[+e.target.value][1]; facts = { ...start }; used = null; run(); });

  function tab() {
    const b = location.hash === '#benchmark';
    $('view-page').hidden = b; $('view-benchmark').hidden = !b; $('pin').hidden = b; $('case').parentElement.hidden = b;
    document.querySelectorAll('[data-tab]').forEach((a) => a.setAttribute('aria-current', String((a.dataset.tab === 'benchmark') === b ? 'page' : 'false')));
    scrollTo(0, 0);
  }
  addEventListener('hashchange', tab);
  const at = new URLSearchParams(location.search).get('case'); if (at && CASES[+at]) { $('case').value = at; start = CASES[+at][1]; facts = { ...start }; }
  run(); tab();
  setTimeout(() => $('view-page').classList.remove('first'), 1500);
})();
