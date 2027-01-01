// Skills first (Rahul, 27-11-2026, D-TECH-119): every message the owner sends starts with this note, so the first step
// of every task is to load the skills that match it, without asking, or to ask Rahul to fetch one.
//   --self-test  its case, run by hand.
const NOTE = 'Skills first (D-TECH-119): before any other step, load every skill in the list that matches this task, without asking: a set where several fit (a loop, or a film whose draft Rahul likes: film-craft; the first draft of a film is free of every film skill and lesson, and reads only docs/rows/FILMS.md, D-UX-469; a review: take-a-review; money: money-maths-checks; any word on the website, always: plain-finance-copy, D-UX-463; a page: show-dont-tell, smooth-flow and walk-and-space; any UI/UX design, always: frontend-design:frontend-design, D-TECH-139). If none fits and one would help, ask Rahul to fetch one. Name the skills loaded in one line.';
const out = () => JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: NOTE } });
if (process.argv.includes('--self-test')) {
  const ok = JSON.parse(out()).hookSpecificOutput.additionalContext.startsWith('Skills first');
  console.log(`skills first: ${ok ? '1 of 1' : '0 of 1'} cases`);
  process.exit(ok ? 0 : 1);
}
process.stdout.write(out());
