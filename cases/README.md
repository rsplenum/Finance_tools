# Cases from ChatGPT (CASES1)

1. **Hand ChatGPT `cases/PROMPT.md`** (the whole file). Ask it for, say, 20 cases for one tool, in one JSON file.
2. **Put the file under `cases/in/`** on any branch (on GitHub: Add file, Upload files). Any name ending `.json`.
3. **The `cases` Action runs** (Actions tab, about two minutes) and writes `cases/out/<the same name>.md` back to the branch:
   each case's verdict (✅ matches, ⚠️ differs, ❌ breaks, ⛔ cannot run), its figures beside the engine's, what the tool
   says, and the engine's whole answer. The run's page sums it up; the sheets are also a download there.
4. **Read the sheet, then hand it to ChatGPT** as it is: it ends with what we ask the reviewer to do. A ⚠️ is a question
   for both: either the engine or the case is wrong.

Here: `npm run cases` runs every file under `cases/in/`; `npm run cases -- prompt` writes the prompt again after the
engine changes (a test fails when it is stale). Every person and business in a case is made up: no real name, PAN or GSTIN.
