# Finished copy

A calculator, a report or a dashboard writes its sentences from pieces of code:

    `Cash is ${a} against interest of ${b}: ${c} short.`

Nobody reads it whole until a user does. Then it says "₹37 lakh against interest of ₹12 lakh: ₹23 lakh short". The words are plain and the sum is right, but the ₹60 lakh that the test asks for is missing, so the sentence reads as wrong. A list of banned words cannot catch this. Arithmetic can.

## What it does

1. **Prints every sentence finished**, with its figures, into one file you can read: the copy deck. It also bends each case one field at a time (nil, a quarter, half, three times), because the worst sentences come from cases nobody tried.
2. **Checks each sentence against itself.** A shortfall must be the difference between two amounts the reader can see. No "undefined", no "₹0 short", no "1 days", nothing said twice.
3. **Shows every changed sentence in the pull request**, whole, before and after.
4. **Finds the callout that does not explain itself.** `calloutGaps` in `scripts/copy-rules.mjs` says which part is missing: the rule, its reason, the reader's figures, or what to do. The reason is asked for apart, because it is the part most often left out: on the first site, 18 of 54 notes named a bank's rule and never said why. The same file holds a word check for Indian credit English: `₹40,000 a month` for `per month`, a bare `Loan 1`, circular English such as `obtention`, US terms such as `DTI`.
5. **Gives each part one named reader**, an agent that says each sentence back in its own words.

On the first site it ran on, it read 15,879 sentences and found 21 at fault. Reviews and a list of about 200 banned phrases had passed all of them.

## Start

    node scripts/copy-deck.mjs scripts/example-cases.mjs copy/deck.txt --write

    node scripts/copy-rules.mjs copy/deck.txt

Then write your own cases file. It exports `cases()`, which returns your real sentences by part and by case. Run the same command without `--write` in your tests: it fails on a fault, or when a sentence changed and the deck was not written again.

It needs Node 22 or later and nothing else. Where the project has Vite, the cases file can be TypeScript.

## What it cannot do

It proves that a sentence is complete and agrees with its own figures. It cannot prove that a sentence is easy to read. For that, read the lines that changed in the deck. There are usually a few in each pull request.
