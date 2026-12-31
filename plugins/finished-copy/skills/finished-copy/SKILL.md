---
name: finished-copy
description: How to write and check the sentences a product builds from data (a result, a note, an error, a verdict, a report) so that none misleads or confuses. Use it whenever you write or change a sentence that holds a figure, a name or a date, when a user says the words are confusing, wrong or read like a machine, and when setting up a copy deck in a project.
---

# Finished copy

Two different faults hide under "the copy is bad". Each has its own cure.

| Fault | Cause | Cure |
|---|---|---|
| **It misleads**: "₹37 lakh against ₹12 lakh: ₹23 lakh short" | The sentence is typed a second time beside the sum, and leaves out an amount. Nobody saw it with figures in it | Engineering: build it from facts, print it finished, check its arithmetic |
| **It is hard to read**: "Banks size the EMI after that" | No one reader in mind; clipped to be short; a clever verb in place of the usual one | Writing: one named reader, sentences the owner approved, one relation a sentence |

A list of banned words cures neither. It holds yesterday's mistake, and the next one uses other words. Keep one only to stop a known mistake from coming back.

## Set it up once

1. **Name the reader of each part**, one person: "a shop owner who has never read a balance sheet closely". Not "borrowers, agents and accountants".
2. **Collect five sentences the owner wrote or approved.** They are the voice. Put them, with the reader, in the project's own instructions.
3. **Write a cases file**: a module that exports `cases()`, `{ [part]: { [case]: ["[id] sentence", …] } }`, by calling the code that makes the real sentences. Export `swept()` with `sweep(base)` from `copy-deck.mjs` for the bent cases. A copy of the sentence typed into the cases file proves nothing. See `scripts/example-cases.mjs` in this plugin.
4. **Copy `scripts/copy-deck.mjs` into the project**, write the deck, commit it, and add the check to the tests.
5. **Fix what it finds in the sentence or the function behind it.** Never edit the deck, and never loosen a check to pass.

## Write a sentence

1. Say it aloud first: who does what, why, and what can the reader do about it?
2. **Say every amount you compare**: what there is, what is needed, the gap. One relation a sentence. If it needs more, write another sentence.
3. Use the verb people already use for that thing. Keep "because", "so", "your" and "the".
4. Decide what it says when a figure is nil, one or below zero: usually another sentence, or none.
5. Where two places say the same relation, both call one function that is given the facts.
6. Mention only what this reader has.
7. **A callout has three parts, in order**: the rule and its reason, the reader's own figures, what they can do. "Your loan is ₹5.13 lakh smaller" is one part of three. "Because the loan must end by retirement at age 60 (22 years left instead of 30), your maximum eligible loan drops by ₹5.13 lakh (from ₹61.42 lakh to ₹56.29 lakh). Adding a younger earning co-applicant can extend the tenure" is all three. Where the button right under it is the action, do not say it twice.
8. **A result is not a reason.** "You must pay 40% yourself, so the bank lends at most 60%" states the rule twice. The reason is what goes wrong without the rule: "so that the property still covers the loan if prices fall". Keep the trade's rules and their reasons in one table, so that a writer looks one up and never guesses.
9. **Where the lowest of several limits decides a result, name it and give the next one.** The reader's cure depends on which it is.

## The voice: the expert across the desk

Between two bad voices there is a third. *Clipped machine copy* turns code into words and leaves out why ("Loan closure net benefit positive"). *Official English* is accurate and nobody speaks it ("availment of the facility is subject to requisite margin"). Write as the calm expert with the reader's file open: the exact term of the trade, in a plain, active sentence that gives the cause. Keep a short table of the trade's terms, each with the machine word and the official word it replaces, and why the thing exists; and about twelve before-and-after pairs, which teach more than any rule.

For Indian loans `scripts/copy-rules.mjs` holds that table's bans as a check, with `calloutGaps`, which names the part a callout lacks: the rule, its reason, the reader's figures or the action. For another trade or country, keep `calloutGaps` and write your own list.

## Before it ships

1. Write the deck again and read the lines its diff shows, at reading speed.
2. Say each back in your own words, then compare that with its figures. If you had to supply an amount or a step yourself, rewrite it.
3. Run `node scripts/copy-rules.mjs <files>` over the finished lines (Indian credit English), and `calloutGaps` in a test over every callout the code can raise, the bent cases included. List the callouts from the code's own type or enum, never by searching for the calls: one built another way is then missed.
4. Work every figure in your own examples and style guide a second time. Writers copy them.
5. For more than a few lines, give them to the `plain-reader` agent, with the reader's name and none of your reasons.
6. When a user or the owner finds a bad sentence the deck passed, teach `faults` to catch that kind, with the bad sentence and its cure as a test.

**What this cannot promise.** It shows that a sentence is complete and agrees with its own figures. Whether it is easy to read, a person judges, from the few changed lines.
