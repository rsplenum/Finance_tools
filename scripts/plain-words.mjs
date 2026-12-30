/**
 * The phrases Rahul has corrected on this site, each with the words to write in its place (UX-114, 30-12-2026). One
 * list: `npm run slop` holds every string in `site/src`, `engine` and `worker/src` to it, built or not, on screen or in a
 * branch that shows only in one case; `tests/plain-words.test.ts` holds the eligibility's finished sentences to it, with
 * their figures in. Skill `plain-finance-copy` teaches how to write; this list only stops an old mistake coming back.
 *
 * To add one: rewrite the phrase everywhere it stands, then add its line here with a bad and a plain sentence in the test.
 */
const PAID = '(?:EMIs?|loans?|limits?|instalments?|repayments?|debt|credit|term loan|cash credit)';
export const PLAIN = [
  [/\blenders?\b(?!\.\w| of (?:the )?(?:promoters|unsecured))/i, 'say bank or banks'],
  [/\bsiz(?:e|es|ed|ing) (?:(?:the|a|an|your|its|this|each|any|some) )?(?:(?:new|home|term|cash credit|credit|loan) )?(?:EMIs?|loans?|limits?)\b(?! of)/i, 'say banks decide the loan, banks set the EMI'],
  [/\b(?:loan|limit|EMI)s? (?:is |are |was |were |be )?sized\b/i, 'say the loan is decided by, the limit is worked out from'],
  [new RegExp(`\\bcarr(?:y|ies|ied|ying) (?:(?:the|a|an|your|its|this|that|every|all|both|new|existing|x) ){0,2}${PAID}\\b`, 'i'), 'say service the EMI, repay the loan'],
  [/\b(?:income|incomes|salary|profit|rent|pension) (?:can |could |would |will )?carr(?:y|ies)\b(?! \S+ ?%)/i, 'say your income supports, your income can repay'],
  [/\b(?:take|takes|taken|taking|took) (?:(?!\boff\b)[^.;:]){0,45}\boff (?:the|your|its|it|their) ?(?:income|limit|loan|surplus|gap|need|profit|price|value|FOIR)\b/i, 'say deduct … from'],
  [/\bEMIs? (?:come|comes|coming) off\b/i, 'say the EMI is deducted from'],
  [/\b(?:room for|(?:less|more|no|enough|the) room (?:for|in|under|left)) (?:the |a |an |your )?(?:new )?(?:EMIs?|loans?|one)\b/i, 'say repayment capacity for the new loan'],
  [/\bfrees? (?:up )?(?:the |its |your |a |an )?(?:whole |full |running )?(?:EMI|room)\b/i, 'say the EMI is no longer deducted'],
  [/\bEMI (?:load|burden)\b/i, 'say running EMIs, all your EMIs together'],
  [/\bone of the incomes? stops?\b/i, 'name the income and the age it stops at'],
  [/\badds nothing\b/i, 'say does not increase your loan'],
  [/\bnet extra cash\b/i, 'say how much extra the borrower has for the purchase'],
  [/(?:₹|\bx|\d[\d,.]*(?: ?(?:L|Cr|lakh|crore))?|\bEMIs?|\bincome|\bsalary|\brent|\bpaid|\bcost|\bcosts) an? (?:month|year)\b(?! (?:ago|before|after|later|earlier|or more|or two|end|of|at|is|whose|when|with|the))/i, 'say per month, per year'],
  // Found by the readers on 30-12-2026, most of them made by changing "lender" to "bank" and "a year" to "per year" by machine.
  [/\bbanks? (?:who|of (?:the |these )?(?:promoters?|unsecured|loans))\b/i, 'a bank is not a person, and a private lender is not a bank: name who lent the money'],
  [/\b(?:kept|held|stored) per (?:month|year)\b/i, 'say kept for one year, retained each month'],
  [/\bper (?:month|year) an? (?:person|user|seat)\b/i, 'say per person per month'],
  [/\bEMIs? joins?\b/i, 'say the EMI is added to'],
  [/\btake-home (?:pay )?(?:comes out|the bank leaves)\b/i, 'say your minimum take-home pay is deducted'],
  [/\bcomes? out of (?:the same|that) (?:share|limit)\b/i, 'say is counted within the same limit'],
  [/\bthe rest to EMIs\b/i, 'say allows the rest for EMIs'],
  [/\bwork the limit\b(?! out)/i, 'say work out the limit'],
];
/** The corrections a string needs: `"the words": what to write`. */
export const plainHits = (s) => PLAIN.flatMap(([re, say]) => { const m = s.match(re); return m ? [`"${m[0].trim()}": ${say}`] : []; });
