# Cases run: `samples.json`

Run through the engine on 2026-12-06. ✅ matches: 2 · • no expectation: 5.

Every figure in **the engine says** is the engine's; every figure in **the case says** is the case's own working, to be checked. A ⚠️ is a question for both of us, not a verdict on either.

| | case | tool | title |
|---|---|---|---|
| ✅ | [`sample-eligibility`](#case-sample-eligibility) | eligibility | A pension loan on a guaranteed pension of ₹60,000 a month |
| ✅ | [`sample-schedule`](#case-sample-schedule) | schedule | ₹10 lakh at 10% over 10 years, EMI |
| • | [`sample-dscr`](#case-sample-dscr) | dscr | A manufacturing company's new term loan |
| • | [`sample-report`](#case-sample-report) | report | A new unit's project report |
| • | [`sample-cma`](#case-sample-cma) | cma | A running business's CMA |
| • | [`sample-projections`](#case-sample-projections) | projections | A cash-credit renewal |
| • | [`sample-estimate`](#case-sample-estimate) | estimate | A 2,000 sq ft house on two floors in Pune |

<a id="case-sample-eligibility"></a>

## ✅ matches · `sample-eligibility` · eligibility: A pension loan on a guaranteed pension of ₹60,000 a month

*Aim:* The plain case: 40% of the gross pension kept, the rest over the 10 years asked

The engine's outcome: **answer**.

**The case against the engine**

| | reading | the case says | the engine says | note |
|---|---|---|---|---|
| ✅ | What the tool does | answer | answer |  |
| ✅ | The largest loan, the way it leads with (₹) `loan` | 27,24,000 | 27,24,000 |  |
| ✅ | That one EMI a month (₹) `emi` | 35,998 | 35,998 |  |

<details><summary>Every reading the engine gives</summary>

| id | reading | the engine |
|---|---|---:|
| `way` | The way the answer leads with | emi |
| `loan` | The largest loan, the way it leads with (₹) | 27,24,000 |
| `firstEmi` | Its first instalment a month (₹) | 35,998 |
| `lastEmi` | Its last instalment a month (₹) | 35,973 |
| `instalments` | Its instalments | 120 |
| `interest` | All interest over the loan (₹) | 15,95,735 |
| `emiLoan` | The largest loan on one EMI (₹) | 27,24,000 |
| `emi` | That one EMI a month (₹) | 35,998 |
| `counted` | Income counted a month, first month (₹) | 60,000 |
| `keep` | What the applicants keep a month (₹) | 24,000 |
| `running` | Running EMIs a month (₹) | 0 |
| `room` | Room for the new EMI a month (₹) | 36,000 |
| `longest` | The longest tenure possible (months) | 150 |

</details>

**What the tool says**

- assumed: pensionTax
- assumed: pensionKeep

<details><summary>The case's own working</summary>

> Kept: 40% of ₹60,000 = ₹24,000 (gross under ₹15 lakh a year); room ₹36,000 a month. At 10%, r = 10/1200, a(120) = (1 − (1+r)^−120) ÷ r = 75.671163. 36,000 × 75.671163 = 27,24,161.88, rounded down to the thousand: ₹27,24,000. (tests/eligibility.test.ts, ELIG9.) The EMI on it: 27,24,000 ÷ 75.671163 = 35,997.9, rounded up to the rupee: ₹35,998.

</details>

<details><summary>The case as run</summary>

```json
{
  "tool": "eligibility",
  "id": "sample-eligibility",
  "title": "A pension loan on a guaranteed pension of ₹60,000 a month",
  "aim": "The plain case: 40% of the gross pension kept, the rest over the 10 years asked",
  "input": {
    "loan": "pension",
    "today": "2026-12-06",
    "anyRunning": false,
    "ratePct": 10,
    "years": 10,
    "applicants": [
      {
        "dob": "1964-06-01",
        "exitAge": 75,
        "incomes": [
          {
            "kind": "pension",
            "verifiable": true,
            "continuous": true,
            "amount": 60000
          }
        ]
      }
    ]
  },
  "expect": {
    "outcome": "answer",
    "readings": {
      "loan": 2724000,
      "emi": 35998
    },
    "working": "Kept: 40% of ₹60,000 = ₹24,000 (gross under ₹15 lakh a year); room ₹36,000 a month. At 10%, r = 10/1200, a(120) = (1 − (1+r)^−120) ÷ r = 75.671163. 36,000 × 75.671163 = 27,24,161.88, rounded down to the thousand: ₹27,24,000. (tests/eligibility.test.ts, ELIG9.) The EMI on it: 27,24,000 ÷ 75.671163 = 35,997.9, rounded up to the rupee: ₹35,998."
  }
}
```

</details>

<details><summary>The engine's whole answer (long lists cut)</summary>

```json
{
  "lines": [
    {
      "who": 1,
      "kind": "pension",
      "label": "Guaranteed pension",
      "amount": 60000,
      "period": "month",
      "monthly": 60000,
      "counted": 60000,
      "why": "The guaranteed pension only, a month, before tax; no other income counts",
      "from": 1,
      "pension": {
        "by": "pension",
        "pay": 60000,
        "gross": 60000,
        "ratePct": 0,
        "commutePct": 0,
        "commuted": 0,
        "lump": 0,
        "paid": 60000,
        "tax": 0,
        "net": 60000
      },
      "exitAge": 75,
      "to": 150
    }
  ],
  "hold": 0,
  "stretches": [
    {
      "from": 1,
      "to": 120,
      "income": 60000,
      "keep": 24000,
      "running": 0,
      "room": 36000,
      "who": [
        1
      ]
    }
  ],
  "ways": {
    "emi": {
      "id": "emi",
      "largest": 2724000,
      "months": 120,
      "instalments": 120,
      "tiers": [
        {
          "from": 1,
          "to": 120,
          "income": 60000,
          "keep": 24000,
          "running": 0,
          "room": 36000,
          "who": [
            1
          ],
          "months": 120,
          "first": 35998,
          "last": 35973
        }
      ],
      "first": 35998,
      "last": 35973,
      "interest": 1595735,
      "worth": 2724161.881307553,
      "lowered": false,
      "roomWorth": 2724161.881307553,
      "room": 36000
    }
  },
  "missing": [],
  "provisional": false,
  "needs": {},
  "assumed": [
    "pensionTax",
    "pensionKeep"
  ],
  "ages": [
    62
  ],
  "longest": 150,
  "counted": 60000,
  "keep": 24000,
  "running": 0,
  "room": 36000,
  "horizon": {
    "months": 120,
    "byLoan": 120,
    "asked": 120,
    "byExit": 150,
    "sets": "asked"
  },
  "pension": {
    "gross": 60000,
    "tax": 0,
    "ratePct": 0,
    "keep": 24000,
    "own": false,
    "exitAge": 75
  },
  "main": "emi",
  "split": {
    "keep": 24000,
    "running": 0,
    "emi": 35998,
    "left": 2
  },
  "carries": 2724000
}
```

</details>

<a id="case-sample-schedule"></a>

## ✅ matches · `sample-schedule` · schedule: ₹10 lakh at 10% over 10 years, EMI

*Aim:* The plain EMI and its rounding up to the rupee

The engine's outcome: **answer**.

**The case against the engine**

| | reading | the case says | the engine says | note |
|---|---|---|---|---|
| ✅ | What the tool does | answer | answer |  |
| ✅ | The first instalment (₹) `first` | 13,216 | 13,216 |  |

<details><summary>Every reading the engine gives</summary>

| id | reading | the engine |
|---|---|---:|
| `first` | The first instalment (₹) | 13,216 |
| `last` | The last instalment (₹) | 13,026 |
| `largestInstalment` | The largest instalment (₹) | 13,216 |
| `interest` | All interest (₹) | 5,85,730 |
| `paid` | All paid (₹) | 15,85,730 |
| `count` | Instalments paid | 120 |
| `base` | The balance when the holiday ends (₹) | 10,00,000 |
| `added` | Interest added in the holiday (₹) | 0 |
| `prepaid` | Lump sums paid (₹) | 0 |
| `closing.Year 1` | The balance at the end of Year 1 (₹) | 9,38,647 |
| `closing.Year 2` | The balance at the end of Year 2 (₹) | 8,70,869 |
| `closing.Year 3` | The balance at the end of Year 3 (₹) | 7,95,995 |
| `closing.Year 4` | The balance at the end of Year 4 (₹) | 7,13,278 |
| `closing.Year 5` | The balance at the end of Year 5 (₹) | 6,21,902 |
| `closing.Year 6` | The balance at the end of Year 6 (₹) | 5,20,957 |
| `closing.Year 7` | The balance at the end of Year 7 (₹) | 4,09,440 |
| `closing.Year 8` | The balance at the end of Year 8 (₹) | 2,86,248 |
| `closing.Year 9` | The balance at the end of Year 9 (₹) | 1,50,154 |
| `closing.Year 10` | The balance at the end of Year 10 (₹) | 0 |

</details>

<details><summary>The case's own working</summary>

> EMI = P·r(1+r)^n ÷ ((1+r)^n − 1), P = 10,00,000, r = 10/1200, n = 120: (1+r)^120 = 2.707041; 10,00,000 × 0.0083333 × 2.707041 ÷ 1.707041 = 13,215.07; a lender rounds up to the rupee: ₹13,216.

</details>

<details><summary>The case as run</summary>

```json
{
  "tool": "schedule",
  "id": "sample-schedule",
  "title": "₹10 lakh at 10% over 10 years, EMI",
  "aim": "The plain EMI and its rounding up to the rupee",
  "input": {
    "amount": 1000000,
    "ratePct": 10,
    "tenureMonths": 120,
    "holidayMonths": 0,
    "every": 1,
    "kind": "emi"
  },
  "expect": {
    "outcome": "answer",
    "readings": {
      "first": 13216
    },
    "working": "EMI = P·r(1+r)^n ÷ ((1+r)^n − 1), P = 10,00,000, r = 10/1200, n = 120: (1+r)^120 = 2.707041; 10,00,000 × 0.0083333 × 2.707041 ÷ 1.707041 = 13,215.07; a lender rounds up to the rupee: ₹13,216."
  }
}
```

</details>

<details><summary>The engine's whole answer (long lists cut)</summary>

```json
{
  "rows": [
    {
      "k": 1,
      "year": "Year 1",
      "opening": 1000000,
      "interest": 8333,
      "principal": 4883,
      "paid": 13216,
      "closing": 995117,
      "ratePct": 10,
      "instalment": 1
    },
    {
      "k": 2,
      "year": "Year 1",
      "opening": 995117,
      "interest": 8293,
      "principal": 4923,
      "paid": 13216,
      "closing": 990194,
      "ratePct": 10,
      "instalment": 2
    },
    {
      "k": 3,
      "year": "Year 1",
      "opening": 990194,
      "interest": 8252,
      "principal": 4964,
      "paid": 13216,
      "closing": 985230,
      "ratePct": 10,
      "instalment": 3
    },
    {
      "k": 4,
      "year": "Year 1",
      "opening": 985230,
      "interest": 8210,
      "principal": 5006,
      "paid": 13216,
      "closing": 980224,
      "ratePct": 10,
      "instalment": 4
    },
    {
      "k": 5,
      "year": "Year 1",
      "opening": 980224,
      "interest": 8169,
      "principal": 5047,
      "paid": 13216,
      "closing": 975177,
      "ratePct": 10,
      "instalment": 5
    },
    {
      "k": 6,
      "year": "Year 1",
      "opening": 975177,
      "interest": 8126,
      "principal": 5090,
      "paid": 13216,
      "closing": 970087,
      "ratePct": 10,
      "instalment": 6
    },
    {
      "k": 7,
      "year": "Year 1",
      "opening": 970087,
      "interest": 8084,
      "principal": 5132,
      "paid": 13216,
      "closing": 964955,
      "ratePct": 10,
      "instalment": 7
    },
    {
      "k": 8,
      "year": "Year 1",
      "opening": 964955,
      "interest": 8041,
      "principal": 5175,
      "paid": 13216,
      "closing": 959780,
      "ratePct": 10,
      "instalment": 8
    },
    {
      "k": 9,
      "year": "Year 1",
      "opening": 959780,
      "interest": 7998,
      "principal": 5218,
      "paid": 13216,
      "closing": 954562,
      "ratePct": 10,
      "instalment": 9
    },
    {
      "k": 10,
      "year": "Year 1",
      "opening": 954562,
      "interest": 7955,
      "principal": 5261,
      "paid": 13216,
      "closing": 949301,
      "ratePct": 10,
      "instalment": 10
    },
    {
      "k": 11,
      "year": "Year 1",
      "opening": 949301,
      "interest": 7911,
      "principal": 5305,
      "paid": 13216,
      "closing": 943996,
      "ratePct": 10,
      "instalment": 11
    },
    {
      "k": 12,
      "year": "Year 1",
      "opening": 943996,
      "interest": 7867,
      "principal": 5349,
      "paid": 13216,
      "closing": 938647,
      "ratePct": 10,
      "instalment": 12
    },
    "… 12 more"
  ],
  "years": [
    {
      "year": "Year 1",
      "interest": 97239,
      "principal": 61353,
      "paid": 158592,
      "closing": 938647,
      "instalments": 12
    },
    {
      "year": "Year 2",
      "interest": 90814,
      "principal": 67778,
      "paid": 158592,
      "closing": 870869,
      "instalments": 12
    },
    {
      "year": "Year 3",
      "interest": 83718,
      "principal": 74874,
      "paid": 158592,
      "closing": 795995,
      "instalments": 12
    },
    {
      "year": "Year 4",
      "interest": 75875,
      "principal": 82717,
      "paid": 158592,
      "closing": 713278,
      "instalments": 12
    },
    {
      "year": "Year 5",
      "interest": 67216,
      "principal": 91376,
      "paid": 158592,
      "closing": 621902,
      "instalments": 12
    },
    {
      "year": "Year 6",
      "interest": 57647,
      "principal": 100945,
      "paid": 158592,
      "closing": 520957,
      "instalments": 12
    },
    {
      "year": "Year 7",
      "interest": 47075,
      "principal": 111517,
      "paid": 158592,
      "closing": 409440,
      "instalments": 12
    },
    {
      "year": "Year 8",
      "interest": 35400,
      "principal": 123192,
      "paid": 158592,
      "closing": 286248,
      "instalments": 12
    },
    {
      "year": "Year 9",
      "interest": 22498,
      "principal": 136094,
      "paid": 158592,
      "closing": 150154,
      "instalments": 12
    },
    {
      "year": "Year 10",
      "interest": 8248,
      "principal": 150154,
      "paid": 158402,
      "closing": 0,
      "instalments": 12
    }
  ],
  "count": 120,
  "planned": 120,
  "base": 1000000,
  "interest": 585730,
  "added": 0,
  "paid": 1585730,
  "prepaid": 0,
  "first": 13216,
  "last": 13026,
  "largest": 13216,
  "stretches": [
    {
      "from": 1,
      "to": 119,
      "amount": 13216
    },
    {
      "from": 120,
      "to": 120,
      "amount": 13026
    }
  ],
  "grows": [],
  "byFy": false,
  "rowsShown": 24
}
```

</details>

<a id="case-sample-dscr"></a>

## • no expectation · `sample-dscr` · dscr: A manufacturing company's new term loan

*Aim:* The usual business of the proving ground

The engine's outcome: **answer**.

<details><summary>Every reading the engine gives</summary>

| id | reading | the engine |
|---|---|---:|
| `average` | The average DSCR | 3.27 |
| `lowest` | The lowest DSCR | 2.42 |
| `lowestYear` | The year of the lowest | 2027-28 |
| `available` | Cash available, all years (₹) | 1,60,64,590.77 |
| `service` | Debt service, all years (₹) | 49,16,050.43 |
| `dscr.2026-27` | DSCR of 2026-27 | 4.53 |
| `dscr.2027-28` | DSCR of 2027-28 | 2.42 |
| `dscr.2028-29` | DSCR of 2028-29 | 2.64 |
| `dscr.2029-30` | DSCR of 2029-30 | 2.87 |
| `dscr.2030-31` | DSCR of 2030-31 | 3.13 |
| `dscr.2031-32` | DSCR of 2031-32 | 3.41 |
| `dscr.2032-33` | DSCR of 2032-33 | 4.95 |
| `tax.2026-27` | Tax of 2026-27 (₹) | 3,87,033.28 |
| `interestNew.2026-27` | The new loan's interest in 2026-27 (₹) | 2,74,700.90 |
| `tax.2027-28` | Tax of 2027-28 (₹) | 4,28,505.54 |
| `interestNew.2027-28` | The new loan's interest in 2027-28 (₹) | 3,34,919.18 |
| `tax.2028-29` | Tax of 2028-29 (₹) | 5,02,816.59 |
| `interestNew.2028-29` | The new loan's interest in 2028-29 (₹) | 2,84,909.12 |
| `tax.2029-30` | Tax of 2029-30 (₹) | 5,84,047.40 |
| `interestNew.2029-30` | The new loan's interest in 2029-30 (₹) | 2,29,387.78 |
| `tax.2030-31` | Tax of 2030-31 (₹) | 6,72,822.74 |
| `interestNew.2030-31` | The new loan's interest in 2030-31 (₹) | 1,67,747.80 |
| `tax.2031-32` | Tax of 2031-32 (₹) | 7,69,824.47 |
| `interestNew.2031-32` | The new loan's interest in 2031-32 (₹) | 99,314.88 |
| `tax.2032-33` | Tax of 2032-33 (₹) | 8,75,359.21 |
| `interestNew.2032-33` | The new loan's interest in 2032-33 (₹) | 25,070.77 |
| `largestLoan` | The largest loan that meets the target (₹) | 70,83,443 |

</details>

<details><summary>The case as run</summary>

```json
{
  "tool": "dscr",
  "id": "sample-dscr",
  "title": "A manufacturing company's new term loan",
  "aim": "The usual business of the proving ground",
  "input": {
    "proj": [
      {
        "fy": "2026-27",
        "pbdit": 2250000,
        "assetIncome": 0,
        "depreciation": 300000,
        "nonCash": 0,
        "interestOther": 137500,
        "leaseRentals": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "existingEmis": 0,
        "taxBy": "company"
      },
      {
        "fy": "2027-28",
        "pbdit": 2475000,
        "assetIncome": 0,
        "depreciation": 300000,
        "nonCash": 0,
        "interestOther": 137500,
        "leaseRentals": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "existingEmis": 0,
        "taxBy": "company"
      },
      {
        "fy": "2028-29",
        "pbdit": 2720250,
        "assetIncome": 0,
        "depreciation": 300000,
        "nonCash": 0,
        "interestOther": 137500,
        "leaseRentals": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "existingEmis": 0,
        "taxBy": "company"
      },
      {
        "fy": "2029-30",
        "pbdit": 2987483,
        "assetIncome": 0,
        "depreciation": 300000,
        "nonCash": 0,
        "interestOther": 137500,
        "leaseRentals": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "existingEmis": 0,
        "taxBy": "company"
      },
      {
        "fy": "2030-31",
        "pbdit": 3278574,
        "assetIncome": 0,
        "depreciation": 300000,
        "nonCash": 0,
        "interestOther": 137500,
        "leaseRentals": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "existingEmis": 0,
        "taxBy": "company"
      },
      {
        "fy": "2031-32",
        "pbdit": 3595558,
        "assetIncome": 0,
        "depreciation": 300000,
        "nonCash": 0,
        "interestOther": 137500,
        "leaseRentals": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "existingEmis": 0,
        "taxBy": "company"
      },
      {
        "fy": "2032-33",
        "pbdit": 3940635,
        "assetIncome": 0,
        "depreciation": 300000,
        "nonCash": 0,
        "interestOther": 137500,
        "leaseRentals": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "existingEmis": 0,
        "taxBy": "company"
      }
    ],
    "loan": {
      "amount": 3500000,
      "ratePct": 10.5,
      "disbursed": "2026-07",
      "moratoriumMonths": 6,
      "instalments": 72,
      "frequency": "monthly",
      "style": "emi"
    },
    "def": "common",
    "target": {
      "average": 1.5,
      "minimum": 1.25
    }
  }
}
```

</details>

<details><summary>The engine's whole answer (long lists cut)</summary>

```json
{
  "statement": {
    "rows": [
      {
        "fy": "2026-27",
        "available": 1725466.7227469492,
        "service": 380929.1846776445,
        "counted": true,
        "dscr": 4.529625957137148
      },
      {
        "fy": "2027-28",
        "available": 1908994.4585349597,
        "service": 788716.7387105783,
        "counted": true,
        "dscr": 2.420380302383148
      },
      {
        "fy": "2028-29",
        "available": 2079933.4073696872,
        "service": 788716.7387105782,
        "counted": true,
        "dscr": 2.637110771568048
      },
      {
        "fy": "2029-30",
        "available": 2265935.595600782,
        "service": 788716.7387105782,
        "counted": true,
        "dscr": 2.872939655503208
      },
      {
        "fy": "2030-31",
        "available": 2468251.2623183625,
        "service": 788716.7387105783,
        "counted": true,
        "dscr": 3.129452110213289
      },
      {
        "fy": "2031-32",
        "available": 2688233.5320128375,
        "service": 788716.7387105782,
        "counted": true,
        "dscr": 3.4083637383018597
      },
      {
        "fy": "2032-33",
        "available": 2927775.7942084884,
        "service": 591537.5540329237,
        "counted": true,
        "dscr": 4.949433513135051
      }
    ],
    "average": 3.267783964819004,
    "minimum": {
      "dscr": 2.420380302383148,
      "fy": "2027-28"
    },
    "notes": [],
    "total": {
      "available": 16064590.772792064,
      "service": 4916050.432263459,
      "figures": {
        "pat": 12548540.340528607,
        "depreciation": 2100000,
        "nonCash": 0,
        "interestTL": 1416050.4322634588,
        "principalTL": 3500000.000000001,
        "interestOther": 962500,
        "leaseRentals": 0,
        "existingEmis": 0,
        "interestAdded": 0
      }
    },
    "without": {
      "fy": "2032-33",
      "average": 3.0377560082463617,
      "available": 13136814.978583576,
      "service": 4324512.878230535
    },
    "withoutFirst": {
      "fy": "2026-27",
      "average": 3.1617950804905774,
      "available": 14339124.050045118,
      "service": 4535121.247585814
    },
    "withoutBoth": {
      "fy": "2026-27 and 2032-33",
      "average": 2.89364931559391,
      "available": 11411348.255836628,
      "service": 3943583.6935528913
    }
  },
  "profit": [
    {
      "fy": "2026-27",
      "pbdit": 2250000,
      "assetIncome": 0,
      "depreciation": 300000,
      "nonCash": 0,
      "interestTL": 274700.9009335241,
      "interestNew": 274700.9009335241,
      "interestRunning": 0,
      "interestOther": 137500,
      "pbt": 1537799.0990664759,
      "interestAdded": 0,
      "released": 0,
      "partnersAdded": 0,
      "taxProfit": 1537799.0990664759,
      "tax": 387033.2772530507,
      "pat": 1150765.821813425
    },
    {
      "fy": "2027-28",
      "pbdit": 2475000,
      "assetIncome": 0,
      "depreciation": 300000,
      "nonCash": 0,
      "interestTL": 334919.17726859485,
      "interestNew": 334919.17726859485,
      "interestRunning": 0,
      "interestOther": 137500,
      "pbt": 1702580.822731405,
      "interestAdded": 0,
      "released": 0,
      "partnersAdded": 0,
      "taxProfit": 1702580.822731405,
      "tax": 428505.5414650402,
      "pat": 1274075.2812663647
    },
    {
      "fy": "2028-29",
      "pbdit": 2720250,
      "assetIncome": 0,
      "depreciation": 300000,
      "nonCash": 0,
      "interestTL": 284909.1201910651,
      "interestNew": 284909.1201910651,
      "interestRunning": 0,
      "interestOther": 137500,
      "pbt": 1997840.8798089349,
      "interestAdded": 0,
      "released": 0,
      "partnersAdded": 0,
      "taxProfit": 1997840.8798089349,
      "tax": 502816.5926303128,
      "pat": 1495024.287178622
    },
    {
      "fy": "2029-30",
      "pbdit": 2987483,
      "assetIncome": 0,
      "depreciation": 300000,
      "nonCash": 0,
      "interestTL": 229387.78226629912,
      "interestNew": 229387.78226629912,
      "interestRunning": 0,
      "interestOther": 137500,
      "pbt": 2320595.2177337008,
      "interestAdded": 0,
      "released": 0,
      "partnersAdded": 0,
      "taxProfit": 2320595.2177337008,
      "tax": 584047.4043992179,
      "pat": 1736547.8133344827
    },
    {
      "fy": "2030-31",
      "pbdit": 3278574,
      "assetIncome": 0,
      "depreciation": 300000,
      "nonCash": 0,
      "interestTL": 167747.8013285222,
      "interestNew": 167747.8013285222,
      "interestRunning": 0,
      "interestOther": 137500,
      "pbt": 2673326.198671478,
      "interestAdded": 0,
      "released": 0,
      "partnersAdded": 0,
      "taxProfit": 2673326.198671478,
      "tax": 672822.7376816375,
      "pat": 2000503.4609898403
    },
    {
      "fy": "2031-32",
      "pbdit": 3595558,
      "assetIncome": 0,
      "depreciation": 300000,
      "nonCash": 0,
      "interestTL": 99314.88180561768,
      "interestNew": 99314.88180561768,
      "interestRunning": 0,
      "interestOther": 137500,
      "pbt": 3058743.118194382,
      "interestAdded": 0,
      "released": 0,
      "partnersAdded": 0,
      "taxProfit": 3058743.118194382,
      "tax": 769824.4679871623,
      "pat": 2288918.6502072196
    },
    {
      "fy": "2032-33",
      "pbdit": 3940635,
      "assetIncome": 0,
      "depreciation": 300000,
      "nonCash": 0,
      "interestTL": 25070.7684698358,
      "interestNew": 25070.7684698358,
      "interestRunning": 0,
      "interestOther": 137500,
      "pbt": 3478064.2315301644,
      "interestAdded": 0,
      "released": 0,
      "partnersAdded": 0,
      "taxProfit": 3478064.2315301644,
      "tax": 875359.2057915118,
      "pat": 2602705.025738653
    }
  ],
  "split": [
    {
      "fy": "2026-27",
      "interestNew": 274700.9009335241,
      "interestRunning": 0,
      "principalNew": 106228.2837441204,
      "principalRunning": 0
    },
    {
      "fy": "2027-28",
      "interestNew": 334919.17726859485,
      "interestRunning": 0,
      "principalNew": 453797.56144198345,
      "principalRunning": 0
    },
    {
      "fy": "2028-29",
      "interestNew": 284909.1201910651,
      "interestRunning": 0,
      "principalNew": 503807.61851951305,
      "principalRunning": 0
    },
    {
      "fy": "2029-30",
      "interestNew": 229387.78226629912,
      "interestRunning": 0,
      "principalNew": 559328.956444279,
      "principalRunning": 0
    },
    {
      "fy": "2030-31",
      "interestNew": 167747.8013285222,
      "interestRunning": 0,
      "principalNew": 620968.937382056,
      "principalRunning": 0
    },
    {
      "fy": "2031-32",
      "interestNew": 99314.88180561768,
      "interestRunning": 0,
      "principalNew": 689401.8569049605,
      "principalRunning": 0
    },
    {
      "fy": "2032-33",
      "interestNew": 25070.7684698358,
      "interestRunning": 0,
      "principalNew": 566466.7855630879,
      "principalRunning": 0
    }
  ]
}
```

</details>

<a id="case-sample-report"></a>

## • no expectation · `sample-report` · report: A new unit's project report

*Aim:* The usual business of the proving ground

The engine's outcome: **answer**.

<details><summary>Every reading the engine gives</summary>

| id | reading | the engine |
|---|---|---:|
| `projectCost` | The project cost (₹) | 51,08,998.29 |
| `fixedAssets` | Fixed assets (₹) | 48,00,000 |
| `marginMoney` | Margin for working capital (₹) | 17,123.29 |
| `termLoan` | The term loan (₹) | 35,00,000 |
| `promoter` | The promoters' money (₹) | 16,08,998.29 |
| `promoterPct` | The promoters' share (%) | 31.49 |
| `subsidy` | Subsidy (₹) | 0 |
| `wcLimit` | The working-capital limit (₹) | 12,50,000 |
| `average` | The average DSCR | 3.22 |
| `lowest` | The lowest DSCR | 2.51 |
| `lowestYear` | The year of the lowest | 2027-28 |
| `firstInstalment` | The first instalment (₹) | 65,726.39 |
| `loanInterest` | All interest on the term loan (₹) | 14,16,050.43 |
| `interestBeforeStart` | Interest before the first sale (₹) | 91,875 |
| `sales.2026-27` | Sales of 2026-27 (₹) | 62,50,000 |
| `pat.2026-27` | Profit after tax of 2026-27 (₹) | 4,64,231.93 |
| `dscr.2026-27` | DSCR of 2026-27 | 3.49 |
| `sales.2027-28` | Sales of 2027-28 (₹) | 1,35,00,000 |
| `pat.2027-28` | Profit after tax of 2027-28 (₹) | 10,09,810.94 |
| `dscr.2027-28` | DSCR of 2027-28 | 2.51 |
| `sales.2028-29` | Sales of 2028-29 (₹) | 1,45,80,000 |
| `pat.2028-29` | Profit after tax of 2028-29 (₹) | 12,92,948.05 |
| `dscr.2028-29` | DSCR of 2028-29 | 2.71 |
| `sales.2029-30` | Sales of 2029-30 (₹) | 1,57,46,400 |
| `pat.2029-30` | Profit after tax of 2029-30 (₹) | 15,87,994.70 |
| `dscr.2029-30` | DSCR of 2029-30 | 2.92 |
| `sales.2030-31` | Sales of 2030-31 (₹) | 1,70,06,112 |
| `pat.2030-31` | Profit after tax of 2030-31 (₹) | 18,98,043.10 |
| `dscr.2030-31` | DSCR of 2030-31 | 3.16 |
| `sales.2031-32` | Sales of 2031-32 (₹) | 1,83,66,600.96 |
| `pat.2031-32` | Profit after tax of 2031-32 (₹) | 22,56,106.77 |
| `dscr.2031-32` | DSCR of 2031-32 | 3.41 |
| `sales.2032-33` | Sales of 2032-33 (₹) | 1,98,35,929.04 |
| `pat.2032-33` | Profit after tax of 2032-33 (₹) | 26,04,135.66 |
| `dscr.2032-33` | DSCR of 2032-33 | 4.94 |

</details>

<details><summary>The case as run</summary>

```json
{
  "tool": "report",
  "id": "sample-report",
  "title": "A new unit's project report",
  "aim": "The usual business of the proving ground",
  "input": {
    "taxBy": "company",
    "cost": {
      "building": 1400000,
      "machinery": 3000000,
      "furniture": 400000,
      "preliminary": 200000
    },
    "loan": {
      "amount": 3500000,
      "ratePct": 10.5,
      "disbursed": "2026-07",
      "moratoriumMonths": 6,
      "instalments": 72,
      "frequency": "monthly",
      "style": "emi"
    },
    "salesBy": "typed",
    "sales": 12500000,
    "salesGrowthPct": 8,
    "monthsToStart": 3,
    "variablePct": 70,
    "fixedCosts": 1500000,
    "fixedGrowthPct": 5,
    "days": {
      "stock": 30,
      "debtors": 30,
      "creditors": 20
    },
    "wcLimit": 1250000,
    "wcRatePct": 11
  }
}
```

</details>

<details><summary>The engine's whole answer (long lists cut)</summary>

```json
{
  "start": "2026-10",
  "interestBeforeStart": 91875,
  "partFirst": {
    "fy": "2026-27",
    "months": 6
  },
  "cost": [
    {
      "id": "building",
      "label": "Building and civil works",
      "amount": 1400000
    },
    {
      "id": "machinery",
      "label": "Plant and machinery",
      "amount": 3000000
    },
    {
      "id": "furniture",
      "label": "Furniture and fixtures",
      "amount": 400000
    },
    {
      "id": "preliminary",
      "label": "Preliminary and pre-operative expenses",
      "amount": 200000
    },
    {
      "id": "idc",
      "label": "Interest on the term loan before sales start",
      "amount": 91875
    },
    {
      "id": "margin",
      "label": "Margin for working capital",
      "amount": 17123.28767123283
    }
  ],
  "fixedAssets": 4800000,
  "marginMoney": 17123.28767123283,
  "projectCost": 5108998.287671233,
  "finance": {
    "termLoan": 3500000,
    "interestAdded": 0,
    "earnings": 0,
    "subsidy": 0,
    "unsecured": 0,
    "promoter": 1608998.2876712326,
    "total": 5108998.287671233,
    "promoterPct": 31.493419983208508,
    "kept": 0
  },
  "idc": {
    "way": "paid",
    "total": 91875,
    "loan": 0,
    "promoters": 91875,
    "business": 0,
    "later": 0,
    "assets": 91875,
    "years": [
      {
        "fy": "2026-27",
        "before": 91875,
        "after": 182825.90093352413,
        "shown": [
          91875,
          182826
        ]
      }
    ]
  },
  "wcLimit": 1250000,
  "years": [
    {
      "fy": "2026-27",
      "months": 6,
      "sales": 6250000,
      "variable": 4375000,
      "fixed": 750000,
      "pbdit": 1125000,
      "depreciation": 321029.296875,
      "taxDepreciation": 642058.59375,
      "preliminary": 40000,
      "tlInterest": 182825.90093352413,
      "tlInterestNew": 182825.90093352413,
      "tlInterestRunning": 0,
      "wcInterest": 68750,
      "guaranteeFee": 0,
      "pbt": 512394.8021914759,
      "interestAdded": 0,
      "released": 0,
      "partnersAdded": 0,
      "taxProfit": 191365.50531647587,
      "tax": 48162.87037805065,
      "pat": 464231.9318134252,
      "capital": 1608998.2876712326,
      "subsidy": 0,
      "retained": 464231.9318134252,
      "drawnToDate": 0,
      "netWorth": 2073230.2194846577,
      "unsecured": 0,
      "termLoan": 3393771.7162558795,
      "wcLoan": 1250000,
      "creditors": 479452.05479452055,
      "liabilities": 7196453.990535057,
      "grossBlock": 4891875,
      "accumulated": 321029.296875,
      "netBlock": 4570845.703125,
      "preliminaryLeft": 160000,
      "stock": 719178.0821917808,
      "debtors": 1027397.2602739726,
      "cash": 719032.9449443044,
      "assets": 7196453.990535058,
      "flow": {
        "capital": 1608998.2876712326,
        "subsidy": 0,
        "unsecured": 0,
        "termLoan": 3500000,
        "pat": 464231.9318134252,
        "depreciation": 321029.296875,
        "preliminary": 40000,
        "wcLoan": 1250000,
        "creditors": 479452.05479452055,
        "sources": 7663711.571154178,
        "fixedAssets": 4891875,
        "preliminarySpent": 200000,
        "stock": 719178.0821917808,
        "debtors": 1027397.2602739726,
        "repaid": 106228.2837441204,
        "drawings": 0,
        "uses": 6944678.626209874,
        "net": 719032.9449443044,
        "opening": 0,
        "closing": 719032.9449443044
      },
      "available": 1008087.1296219493,
      "service": 289054.1846776445,
      "principal": 106228.2837441204,
      "principalRunning": 0,
      "servicePrincipal": 106228.2837441204,
      "serviceInterest": 182825.90093352413,
      "dscr": 3.4875368808314464,
      "counted": true,
      "contribution": 1875000,
      "fixedAll": 1362605.1978085241,
      "bepPct": 72.67227721645462,
      "bepSales": 4542017.326028413,
      "cashBepPct": 53.41738138312129,
      "currentRatio": 1.4256586533143305,
      "debtEquity": 1.7738438802048695,
      "tolTnw": 2.6777873979172124,
      "interestCover": 3.0367404043476722,
      "netMarginPct": 7.427710909014803,
      "facr": 1.3468335778835787,
      "ratioParts": {
        "currentRatio": {
          "top": 2465608.287410058,
          "bottom": 1729452.0547945206
        },
        "debtEquity": {
          "top": 3393771.7162558795,
          "bottom": 1913230.2194846577
        },
        "tolTnw": {
          "top": 5123223.771050399,
          "bottom": 1913230.2194846577
        },
        "interestCover": {
          "top": 763970.703125,
          "bottom": 251575.90093352413
        },
        "netMarginPct": {
          "top": 464231.9318134252,
          "bottom": 6250000
        },
        "facr": {
          "top": 4570845.703125,
          "bottom": 3393771.7162558795
        },
        "dscr": {
          "top": 1008087.1296219493,
          "bottom": 289054.1846776445
        },
        "grossMarginPct": {
          "top": 1875000,
          "bottom": 6250000
        },
        "ebitdaMarginPct": {
          "top": 1125000,
          "bottom": 6250000
        },
        "roce": {
          "top": 763970.703125,
          "bottom": 5467001.935740537
        },
        "roe": {
          "top": 464231.9318134252,
          "bottom": 2073230.2194846577
        },
        "assetTurnover": {
          "top": 6250000,
          "bottom": 7196453.990535058
        }
      },
      "grossMarginPct": 30,
      "ebitdaMarginPct": 18,
      "roce": 13.974216803007511,
      "roe": 22.391721259437325,
      "assetTurnover": 0.8684832847149643,
      "stockDays": 30,
      "debtorDays": 30.000000000000004,
      "creditorDays": 20,
      "books": {
        "fy": "2026-27",
        "months": 6,
        "sales": 6250000,
        "grossProfit": 1875000,
        "ebitda": 1125000,
        "coverProfit": 763970.703125,
        "interest": 251575.90093352413,
        "pbt": 512394.8021914759,
        "pat": 464231.9318134252,
        "currentAssets": 2465608.287410058,
        "currentLiabilities": 1729452.0547945206,
        "outside": 5123223.771050399,
        "termDebt": 3393771.7162558795,
        "netWorth": 2073230.2194846577,
        "tangibleWorth": 1913230.2194846577,
        "netBlock": 4570845.703125,
        "termLoans": 3393771.7162558795,
        "assets": 7196453.990535058,
        "capitalEmployed": 5467001.935740537,
        "stock": 719178.0821917808,
        "stockBase": 8750000,
        "debtors": 1027397.2602739726,
        "debtorBase": 12500000,
        "creditors": 479452.05479452055,
        "creditorBase": 8750000,
        "available": 1008087.1296219493,
        "service": 289054.1846776445,
        "contribution": 1875000,
        "fixedAll": 1362605.1978085241,
        "fixedCash": 1001575.9009335241
      },
      "security": 6317421.045590754,
      "secured": 4643771.716255879,
      "currentAssets": 1746575.3424657534,
      "gap": 1267123.2876712328,
      "mpbf": 830479.4520547944,
      "turnoverNeed": 1562500,
      "turnoverBank": 1250000
    },
    {
      "fy": "2027-28",
      "months": 12,
      "sales": 13500000,
      "variable": 9450000,
      "fixed": 1575000,
      "pbdit": 2475000,
      "depreciation": 598490.33203125,
      "taxDepreciation": 554922.0703125,
      "preliminary": 40000,
      "tlInterest": 334919.17726859485,
      "tlInterestNew": 334919.17726859485,
      "tlInterestRunning": 0,
      "wcInterest": 137499.99999999997,
      "guaranteeFee": 0,
      "pbt": 1364090.490700155,
      "interestAdded": 0,
      "released": 0,
      "partnersAdded": 0,
      "taxProfit": 1407658.752418905,
      "tax": 354279.55480879004,
      "pat": 1009810.9358913649,
      "capital": 1608998.2876712326,
      "subsidy": 0,
      "retained": 1474042.86770479,
      "drawnToDate": 0,
      "netWorth": 3083041.1553760227,
      "unsecured": 0,
      "termLoan": 2939974.154813896,
      "wcLoan": 1250000,
      "creditors": 517808.2191780822,
      "liabilities": 7790823.529368001,
      "grossBlock": 4891875,
      "accumulated": 919519.62890625,
      "netBlock": 3972355.37109375,
      "preliminaryLeft": 120000,
      "stock": 776712.3287671233,
      "debtors": 1109589.0410958903,
      "cash": 1812166.7884112373,
      "assets": 7790823.529368001,
      "flow": {
        "capital": 0,
        "subsidy": 0,
        "unsecured": 0,
        "termLoan": 0,
        "pat": 1009810.9358913649,
        "depreciation": 598490.33203125,
        "preliminary": 40000,
        "wcLoan": 0,
        "creditors": 38356.16438356164,
        "sources": 1686657.4323061765,
        "fixedAssets": 0,
        "preliminarySpent": 0,
        "stock": 57534.24657534249,
        "debtors": 82191.7808219177,
        "repaid": 453797.56144198345,
        "drawings": 0,
        "uses": 593523.5888392436,
        "net": 1093133.843466933,
        "opening": 719032.9449443044,
        "closing": 1812166.7884112373
      },
      "available": 1983220.4451912097,
      "service": 788716.7387105783,
      "principal": 453797.56144198345,
      "principalRunning": 0,
      "servicePrincipal": 453797.56144198345,
      "serviceInterest": 334919.17726859485,
      "dscr": 2.514490117749305,
      "counted": true,
      "contribution": 4050000,
      "fixedAll": 2685909.509299845,
      "bepPct": 66.31875331604556,
      "bepSales": 8953031.69766615,
      "cashBepPct": 50.5535599325579,
      "currentRatio": 2.0921206939482397,
      "debtEquity": 0.9922150927535127,
      "tolTnw": 1.58883462197289,
      "interestCover": 3.887457910974259,
      "netMarginPct": 7.480081006602703,
      "facr": 1.3511531605097409,
      "ratioParts": {
        "currentRatio": {
          "top": 3698468.158274251,
          "bottom": 1767808.2191780822
        },
        "debtEquity": {
          "top": 2939974.154813896,
          "bottom": 2963041.1553760227
        },
        "tolTnw": {
          "top": 4707782.373991978,
          "bottom": 2963041.1553760227
        },
        "interestCover": {
          "top": 1836509.66796875,
          "bottom": 472419.17726859485
        },
        "netMarginPct": {
          "top": 1009810.9358913649,
          "bottom": 13500000
        },
        "facr": {
          "top": 3972355.37109375,
          "bottom": 2939974.154813896
        },
        "dscr": {
          "top": 1983220.4451912097,
          "bottom": 788716.7387105783
        },
        "grossMarginPct": {
          "top": 4050000,
          "bottom": 13500000
        },
        "ebitdaMarginPct": {
          "top": 2475000,
          "bottom": 13500000
        },
        "roce": {
          "top": 1836509.66796875,
          "bottom": 6023015.310189919
        },
        "roe": {
          "top": 1009810.9358913649,
          "bottom": 3083041.1553760227
        },
        "assetTurnover": {
          "top": 13500000,
          "bottom": 7790823.529368001
        }
      },
      "grossMarginPct": 30,
      "ebitdaMarginPct": 18.333333333333332,
      "roce": 30.491532453216376,
      "roe": 32.75372870487042,
      "assetTurnover": 1.7328078282239223,
      "stockDays": 30,
      "debtorDays": 30,
      "creditorDays": 20,
      "books": {
        "fy": "2027-28",
        "months": 12,
        "sales": 13500000,
        "grossProfit": 4050000,
        "ebitda": 2475000,
        "coverProfit": 1836509.66796875,
        "interest": 472419.17726859485,
        "pbt": 1364090.490700155,
        "pat": 1009810.9358913649,
        "currentAssets": 3698468.158274251,
        "currentLiabilities": 1767808.2191780822,
        "outside": 4707782.373991978,
        "termDebt": 2939974.154813896,
        "netWorth": 3083041.1553760227,
        "tangibleWorth": 2963041.1553760227,
        "netBlock": 3972355.37109375,
        "termLoans": 2939974.154813896,
        "assets": 7790823.529368001,
        "capitalEmployed": 6023015.310189919,
        "stock": 776712.3287671233,
        "stockBase": 9450000,
        "debtors": 1109589.0410958903,
        "debtorBase": 13500000,
        "creditors": 517808.2191780822,
        "creditorBase": 9450000,
        "available": 1983220.4451912097,
        "service": 788716.7387105783,
        "contribution": 4050000,
        "fixedAll": 2685909.509299845,
        "fixedCash": 2047419.177268595
      },
      "security": 5858656.740956764,
      "secured": 4189974.154813896,
      "currentAssets": 1886301.3698630137,
      "gap": 1368493.1506849315,
      "mpbf": 896917.8082191781,
      "turnoverNeed": 3375000,
      "turnoverBank": 2700000
    },
    {
      "fy": "2028-29",
      "months": 12,
      "sales": 14580000.000000002,
      "variable": 10206000.000000002,
      "fixed": 1653750,
      "pbdit": 2720250,
      "depreciation": 517430.4345703125,
      "taxDepreciation": 479938.798828125,
      "preliminary": 40000,
      "tlInterest": 284909.1201910651,
      "tlInterestNew": 284909.1201910651,
      "tlInterestRunning": 0,
      "wcInterest": 137499.99999999997,
      "guaranteeFee": 0,
      "pbt": 1740410.4452386224,
      "interestAdded": 0,
      "released": 0,
      "partnersAdded": 0,
      "taxProfit": 1777902.0809808099,
      "tax": 447462.3957412503,
      "pat": 1292948.049497372,
      "capital": 1608998.2876712326,
      "subsidy": 0,
      "retained": 2766990.917202162,
      "drawnToDate": 0,
      "netWorth": 4375989.204873394,
      "unsecured": 0,
      "termLoan": 2436166.536294383,
      "wcLoan": 1250000,
      "creditors": 559232.8767123289,
      "liabilities": 8621388.617880106,
      "grossBlock": 4891875,
      "accumulated": 1436950.0634765625,
      "netBlock": 3454924.9365234375,
      "preliminaryLeft": 80000,
      "stock": 838849.3150684934,
      "debtors": 1198356.1643835618,
      "cash": 3049258.201904614,
      "assets": 8621388.617880106,
      "flow": {
        "capital": 0,
        "subsidy": 0,
        "unsecured": 0,
        "termLoan": 0,
        "pat": 1292948.049497372,
        "depreciation": 517430.4345703125,
        "preliminary": 40000,
        "wcLoan": 0,
        "creditors": 41424.65753424668,
        "sources": 1891803.1416019313,
        "fixedAssets": 0,
        "preliminarySpent": 0,
        "stock": 62136.98630137008,
        "debtors": 88767.12328767148,
        "repaid": 503807.61851951305,
        "drawings": 0,
        "uses": 654711.7281085546,
        "net": 1237091.4134933767,
        "opening": 1812166.7884112373,
        "closing": 3049258.201904614
      },
      "available": 2135287.6042587496,
      "service": 788716.7387105782,
      "principal": 503807.61851951305,
      "principalRunning": 0,
      "servicePrincipal": 503807.61851951305,
      "serviceInterest": 284909.1201910651,
      "dscr": 2.707293378544993,
      "counted": true,
      "contribution": 4374000,
      "fixedAll": 2633589.5547613776,
      "bepPct": 60.210094987685814,
      "bepSales": 8778631.849204592,
      "cashBepPct": 47.465914956357224,
      "currentRatio": 2.8113924673973445,
      "debtEquity": 0.5670792965519518,
      "tolTnw": 0.9882239480934233,
      "interestCover": 5.120200919079104,
      "netMarginPct": 8.867956443740548,
      "facr": 1.4181809351090886,
      "ratioParts": {
        "currentRatio": {
          "top": 5086463.681356669,
          "bottom": 1809232.8767123288
        },
        "debtEquity": {
          "top": 2436166.536294383,
          "bottom": 4295989.204873394
        },
        "tolTnw": {
          "top": 4245399.413006712,
          "bottom": 4295989.204873394
        },
        "interestCover": {
          "top": 2162819.5654296875,
          "bottom": 422409.1201910651
        },
        "netMarginPct": {
          "top": 1292948.049497372,
          "bottom": 14580000.000000002
        },
        "facr": {
          "top": 3454924.9365234375,
          "bottom": 2436166.536294383
        },
        "dscr": {
          "top": 2135287.6042587496,
          "bottom": 788716.7387105782
        },
        "grossMarginPct": {
          "top": 4374000,
          "bottom": 14580000.000000002
        },
        "ebitdaMarginPct": {
          "top": 2720250,
          "bottom": 14580000.000000002
        },
        "roce": {
          "top": 2162819.5654296875,
          "bottom": 6812155.741167777
        },
        "roe": {
          "top": 1292948.049497372,
          "bottom": 4375989.204873394
        },
        "assetTurnover": {
          "top": 14580000.000000002,
          "bottom": 8621388.617880106
        }
      },
      "grossMarginPct": 30,
      "ebitdaMarginPct": 18.657407407407405,
      "roce": 31.74941454082089,
      "roe": 29.546417711850353,
      "assetTurnover": 1.6911428826862285,
      "stockDays": 30.000000000000004,
      "debtorDays": 30,
      "creditorDays": 20,
      "books": {
        "fy": "2028-29",
        "months": 12,
        "sales": 14580000.000000002,
        "grossProfit": 4374000,
        "ebitda": 2720250,
        "coverProfit": 2162819.5654296875,
        "interest": 422409.1201910651,
        "pbt": 1740410.4452386224,
        "pat": 1292948.049497372,
        "currentAssets": 5086463.681356669,
        "currentLiabilities": 1809232.8767123288,
        "outside": 4245399.413006712,
        "termDebt": 2436166.536294383,
        "netWorth": 4375989.204873394,
        "tangibleWorth": 4295989.204873394,
        "netBlock": 3454924.9365234375,
        "termLoans": 2436166.536294383,
        "assets": 8621388.617880106,
        "capitalEmployed": 6812155.741167777,
        "stock": 838849.3150684934,
        "stockBase": 10206000.000000002,
        "debtors": 1198356.1643835618,
        "debtorBase": 14580000.000000002,
        "creditors": 559232.8767123289,
        "creditorBase": 10206000.000000002,
        "available": 2135287.6042587496,
        "service": 788716.7387105782,
        "contribution": 4374000,
        "fixedAll": 2633589.5547613776,
        "fixedCash": 2076159.1201910651
      },
      "security": 5492130.415975492,
      "secured": 3686166.536294383,
      "currentAssets": 2037205.4794520552,
      "gap": 1477972.6027397262,
      "mpbf": 968671.2328767126,
      "turnoverNeed": 3645000.0000000005,
      "turnoverBank": 2916000.0000000005
    },
    {
      "fy": "2029-30",
      "months": 12,
      "sales": 15746400.000000002,
      "variable": 11022480.000000002,
      "fixed": 1736437.5,
      "pbdit": 2987482.5,
      "depreciation": 447658.1564941406,
      "taxDepreciation": 415377.51416015625,
      "preliminary": 40000,
      "tlInterest": 229387.78226629912,
      "tlInterestNew": 229387.78226629912,
      "tlInterestRunning": 0,
      "wcInterest": 137499.99999999997,
      "guaranteeFee": 0,
      "pbt": 2132936.56123956,
      "interestAdded": 0,
      "released": 0,
      "partnersAdded": 0,
      "taxProfit": 2165217.2035735445,
      "tax": 544941.8657953897,
      "pat": 1587994.6954441704,
      "capital": 1608998.2876712326,
      "subsidy": 0,
      "retained": 4354985.612646332,
      "drawnToDate": 0,
      "netWorth": 5963983.900317565,
      "unsecured": 0,
      "termLoan": 1876837.5798501044,
      "wcLoan": 1250000,
      "creditors": 603971.5068493151,
      "liabilities": 9694792.987016983,
      "grossBlock": 4891875,
      "accumulated": 1884608.2199707031,
      "netBlock": 3007266.780029297,
      "preliminaryLeft": 40000,
      "stock": 905957.2602739728,
      "debtors": 1294224.6575342468,
      "cash": 4447344.289179468,
      "assets": 9694792.987016983,
      "flow": {
        "capital": 0,
        "subsidy": 0,
        "unsecured": 0,
        "termLoan": 0,
        "pat": 1587994.6954441704,
        "depreciation": 447658.1564941406,
        "preliminary": 40000,
        "wcLoan": 0,
        "creditors": 44738.63013698626,
        "sources": 2120391.4820752973,
        "fixedAssets": 0,
        "preliminarySpent": 0,
        "stock": 67107.9452054794,
        "debtors": 95868.49315068498,
        "repaid": 559328.956444279,
        "drawings": 0,
        "uses": 722305.3948004434,
        "net": 1398086.0872748538,
        "opening": 3049258.201904614,
        "closing": 4447344.289179468
      },
      "available": 2305040.6342046103,
      "service": 788716.7387105782,
      "principal": 559328.956444279,
      "principalRunning": 0,
      "servicePrincipal": 559328.956444279,
      "serviceInterest": 229387.78226629912,
      "dscr": 2.9225202421505236,
      "counted": true,
      "contribution": 4723920,
      "fixedAll": 2590983.43876044,
      "bepPct": 54.84816505699588,
      "bepSales": 8636611.462534802,
      "cashBepPct": 44.524997931089,
      "currentRatio": 3.585560070599282,
      "debtEquity": 0.3168201688984154,
      "tolTnw": 0.6297804230189457,
      "interestCover": 6.813593868032938,
      "netMarginPct": 10.0848111025007,
      "facr": 1.6023052885958706,
      "ratioParts": {
        "currentRatio": {
          "top": 6647526.206987687,
          "bottom": 1853971.506849315
        },
        "debtEquity": {
          "top": 1876837.5798501044,
          "bottom": 5923983.900317565
        },
        "tolTnw": {
          "top": 3730809.0866994197,
          "bottom": 5923983.900317565
        },
        "interestCover": {
          "top": 2499824.3435058594,
          "bottom": 366887.7822662991
        },
        "netMarginPct": {
          "top": 1587994.6954441704,
          "bottom": 15746400.000000002
        },
        "facr": {
          "top": 3007266.780029297,
          "bottom": 1876837.5798501044
        },
        "dscr": {
          "top": 2305040.6342046103,
          "bottom": 788716.7387105782
        },
        "grossMarginPct": {
          "top": 4723920,
          "bottom": 15746400.000000002
        },
        "ebitdaMarginPct": {
          "top": 2987482.5,
          "bottom": 15746400.000000002
        },
        "roce": {
          "top": 2499824.3435058594,
          "bottom": 7840821.480167669
        },
        "roe": {
          "top": 1587994.6954441704,
          "bottom": 5963983.900317565
        },
        "assetTurnover": {
          "top": 15746400.000000002,
          "bottom": 9694792.987016983
        }
      },
      "grossMarginPct": 30,
      "ebitdaMarginPct": 18.97247942386831,
      "roce": 31.882173951145777,
      "roe": 26.62640815243674,
      "assetTurnover": 1.624212092108328,
      "stockDays": 30,
      "debtorDays": 30,
      "creditorDays": 20,
      "books": {
        "fy": "2029-30",
        "months": 12,
        "sales": 15746400.000000002,
        "grossProfit": 4723920,
        "ebitda": 2987482.5,
        "coverProfit": 2499824.3435058594,
        "interest": 366887.7822662991,
        "pbt": 2132936.56123956,
        "pat": 1587994.6954441704,
        "currentAssets": 6647526.206987687,
        "currentLiabilities": 1853971.506849315,
        "outside": 3730809.0866994197,
        "termDebt": 1876837.5798501044,
        "netWorth": 5963983.900317565,
        "tangibleWorth": 5923983.900317565,
        "netBlock": 3007266.780029297,
        "termLoans": 1876837.5798501044,
        "assets": 9694792.987016983,
        "capitalEmployed": 7840821.480167669,
        "stock": 905957.2602739728,
        "stockBase": 11022480.000000002,
        "debtors": 1294224.6575342468,
        "debtorBase": 15746400.000000004,
        "creditors": 603971.5068493151,
        "creditorBase": 11022480.000000002,
        "available": 2305040.6342046103,
        "service": 788716.7387105782,
        "contribution": 4723920,
        "fixedAll": 2590983.43876044,
        "fixedCash": 2103325.2822662992
      },
      "security": 5207448.697837517,
      "secured": 3126837.5798501046,
      "currentAssets": 2200181.91780822,
      "gap": 1596210.4109589048,
      "mpbf": 1046164.9315068495,
      "turnoverNeed": 3936600.0000000005,
      "turnoverBank": 3149280.0000000005
    },
    {
      "fy": "2030-31",
      "months": 12,
      "sales": 17006112.000000004,
      "variable": 11904278.400000002,
      "fixed": 1823259.375,
      "pbdit": 3278574.2250000015,
      "depreciation": 387567.491418457,
      "taxDepreciation": 359757.46867675777,
      "preliminary": 40000,
      "tlInterest": 167747.8013285222,
      "tlInterestNew": 167747.8013285222,
      "tlInterestRunning": 0,
      "wcInterest": 137499.99999999997,
      "guaranteeFee": 0,
      "pbt": 2545758.932253022,
      "interestAdded": 0,
      "released": 0,
      "partnersAdded": 0,
      "taxProfit": 2573568.9549947213,
      "tax": 647715.8345930715,
      "pat": 1898043.0976599506,
      "capital": 1608998.2876712326,
      "subsidy": 0,
      "retained": 6253028.710306283,
      "drawnToDate": 0,
      "netWorth": 7862026.997977516,
      "unsecured": 0,
      "termLoan": 1255868.6424680483,
      "wcLoan": 1250000,
      "creditors": 652289.2273972605,
      "liabilities": 11020184.867842825,
      "grossBlock": 4891875,
      "accumulated": 2272175.7113891602,
      "netBlock": 2619699.2886108398,
      "preliminaryLeft": 0,
      "stock": 978433.8410958906,
      "debtors": 1397762.6301369867,
      "cash": 6024289.107999107,
      "assets": 11020184.867842823,
      "flow": {
        "capital": 0,
        "subsidy": 0,
        "unsecured": 0,
        "termLoan": 0,
        "pat": 1898043.0976599506,
        "depreciation": 387567.491418457,
        "preliminary": 40000,
        "wcLoan": 0,
        "creditors": 48317.720547945355,
        "sources": 2373928.309626353,
        "fixedAssets": 0,
        "preliminarySpent": 0,
        "stock": 72476.58082191786,
        "debtors": 103537.97260273993,
        "repaid": 620968.937382056,
        "drawings": 0,
        "uses": 796983.4908067138,
        "net": 1576944.8188196393,
        "opening": 4447344.289179468,
        "closing": 6024289.107999107
      },
      "available": 2493358.39040693,
      "service": 788716.7387105783,
      "principal": 620968.937382056,
      "principalRunning": 0,
      "servicePrincipal": 620968.937382056,
      "serviceInterest": 167747.8013285222,
      "dscr": 3.1612849937522047,
      "counted": true,
      "contribution": 5101833.6000000015,
      "fixedAll": 2556074.6677469793,
      "bepPct": 50.10109831388814,
      "bepSales": 8520248.89248993,
      "cashBepPct": 41.72043510647861,
      "currentRatio": 4.415987568160521,
      "debtEquity": 0.15973853088918633,
      "tolTnw": 0.4016976627882015,
      "interestCover": 9.339974673603482,
      "netMarginPct": 11.16094670939454,
      "facr": 2.0859659999652314,
      "ratioParts": {
        "currentRatio": {
          "top": 8400485.579231985,
          "bottom": 1902289.2273972605
        },
        "debtEquity": {
          "top": 1255868.6424680483,
          "bottom": 7862026.997977516
        },
        "tolTnw": {
          "top": 3158157.8698653085,
          "bottom": 7862026.997977516
        },
        "interestCover": {
          "top": 2851006.7335815444,
          "bottom": 305247.80132852215
        },
        "netMarginPct": {
          "top": 1898043.0976599506,
          "bottom": 17006112.000000004
        },
        "facr": {
          "top": 2619699.2886108398,
          "bottom": 1255868.6424680483
        },
        "dscr": {
          "top": 2493358.39040693,
          "bottom": 788716.7387105783
        },
        "grossMarginPct": {
          "top": 5101833.6000000015,
          "bottom": 17006112.000000004
        },
        "ebitdaMarginPct": {
          "top": 3278574.2250000015,
          "bottom": 17006112.000000004
        },
        "roce": {
          "top": 2851006.7335815444,
          "bottom": 9117895.640445564
        },
        "roe": {
          "top": 1898043.0976599506,
          "bottom": 7862026.997977516
        },
        "assetTurnover": {
          "top": 17006112.000000004,
          "bottom": 11020184.867842823
        }
      },
      "grossMarginPct": 30.000000000000004,
      "ebitdaMarginPct": 19.278799439871975,
      "roce": 31.268253619123726,
      "roe": 24.14190511108925,
      "assetTurnover": 1.5431784678698328,
      "stockDays": 30,
      "debtorDays": 30.000000000000004,
      "creditorDays": 20.000000000000004,
      "books": {
        "fy": "2030-31",
        "months": 12,
        "sales": 17006112.000000004,
        "grossProfit": 5101833.6000000015,
        "ebitda": 3278574.2250000015,
        "coverProfit": 2851006.7335815444,
        "interest": 305247.80132852215,
        "pbt": 2545758.932253022,
        "pat": 1898043.0976599506,
        "currentAssets": 8400485.579231985,
        "currentLiabilities": 1902289.2273972605,
        "outside": 3158157.8698653085,
        "termDebt": 1255868.6424680483,
        "netWorth": 7862026.997977516,
        "tangibleWorth": 7862026.997977516,
        "netBlock": 2619699.2886108398,
        "termLoans": 1255868.6424680483,
        "assets": 11020184.867842823,
        "capitalEmployed": 9117895.640445564,
        "stock": 978433.8410958906,
        "stockBase": 11904278.400000002,
        "debtors": 1397762.6301369867,
        "debtorBase": 17006112.000000004,
        "creditors": 652289.2273972605,
        "creditorBase": 11904278.400000002,
        "available": 2493358.39040693,
        "service": 788716.7387105783,
        "contribution": 5101833.6000000015,
        "fixedAll": 2556074.6677469793,
        "fixedCash": 2128507.176328522
      },
      "security": 4995895.759843716,
      "secured": 2505868.6424680483,
      "currentAssets": 2376196.471232877,
      "gap": 1723907.2438356166,
      "mpbf": 1129858.1260273973,
      "turnoverNeed": 4251528.000000001,
      "turnoverBank": 3401222.4000000004
    },
    {
      "fy": "2031-32",
      "months": 12,
      "sales": 18366600.960000005,
      "variable": 12856620.672000002,
      "fixed": 1914422.34375,
      "pbdit": 3595557.9442500025,
      "depreciation": 335784.6202642822,
      "taxDepreciation": 311811.7718518066,
      "preliminary": 0,
      "tlInterest": 99314.88180561768,
      "tlInterestNew": 99314.88180561768,
      "tlInterestRunning": 0,
      "wcInterest": 137499.99999999997,
      "guaranteeFee": 0,
      "pbt": 3022958.442180102,
      "interestAdded": 0,
      "released": 0,
      "partnersAdded": 0,
      "taxProfit": 3046931.290592578,
      "tax": 766851.66721634,
      "pat": 2256106.774963762,
      "capital": 1608998.2876712326,
      "subsidy": 0,
      "retained": 8509135.485270046,
      "drawnToDate": 0,
      "netWorth": 10118133.772941278,
      "unsecured": 0,
      "termLoan": 566466.7855630878,
      "wcLoan": 1250000,
      "creditors": 704472.3655890413,
      "liabilities": 12639072.924093407,
      "grossBlock": 4891875,
      "accumulated": 2607960.3316534422,
      "netBlock": 2283914.6683465578,
      "preliminaryLeft": 0,
      "stock": 1056708.548383562,
      "debtors": 1509583.6405479456,
      "cash": 7788866.066815341,
      "assets": 12639072.924093407,
      "flow": {
        "capital": 0,
        "subsidy": 0,
        "unsecured": 0,
        "termLoan": 0,
        "pat": 2256106.774963762,
        "depreciation": 335784.6202642822,
        "preliminary": 0,
        "wcLoan": 0,
        "creditors": 52183.138191780774,
        "sources": 2644074.533419825,
        "fixedAssets": 0,
        "preliminarySpent": 0,
        "stock": 78274.70728767128,
        "debtors": 111821.0104109589,
        "repaid": 689401.8569049605,
        "drawings": 0,
        "uses": 879497.5746035906,
        "net": 1764576.9588162345,
        "opening": 6024289.107999107,
        "closing": 7788866.066815341
      },
      "available": 2691206.277033662,
      "service": 788716.7387105782,
      "principal": 689401.8569049605,
      "principalRunning": 0,
      "servicePrincipal": 689401.8569049605,
      "serviceInterest": 99314.88180561768,
      "dscr": 3.412132829123597,
      "counted": true,
      "contribution": 5509980.2880000025,
      "fixedAll": 2487021.8458199003,
      "bepPct": 45.136674104557144,
      "bepSales": 8290072.819399666,
      "cashBepPct": 39.04255756124435,
      "currentRatio": 5.298186067023771,
      "debtEquity": 0.0559853030484711,
      "tolTnw": 0.24915060501510922,
      "interestCover": 13.765069573040627,
      "netMarginPct": 12.283746894034778,
      "facr": 4.0318598134156565,
      "ratioParts": {
        "currentRatio": {
          "top": 10355158.255746849,
          "bottom": 1954472.3655890413
        },
        "debtEquity": {
          "top": 566466.7855630878,
          "bottom": 10118133.772941278
        },
        "tolTnw": {
          "top": 2520939.1511521293,
          "bottom": 10118133.772941278
        },
        "interestCover": {
          "top": 3259773.32398572,
          "bottom": 236814.88180561765
        },
        "netMarginPct": {
          "top": 2256106.774963762,
          "bottom": 18366600.960000005
        },
        "facr": {
          "top": 2283914.6683465578,
          "bottom": 566466.7855630878
        },
        "dscr": {
          "top": 2691206.277033662,
          "bottom": 788716.7387105782
        },
        "grossMarginPct": {
          "top": 5509980.2880000025,
          "bottom": 18366600.960000005
        },
        "ebitdaMarginPct": {
          "top": 3595557.9442500025,
          "bottom": 18366600.960000005
        },
        "roce": {
          "top": 3259773.32398572,
          "bottom": 10684600.558504365
        },
        "roe": {
          "top": 2256106.774963762,
          "bottom": 10118133.772941278
        },
        "assetTurnover": {
          "top": 18366600.960000005,
          "bottom": 12639072.924093407
        }
      },
      "grossMarginPct": 30.000000000000004,
      "ebitdaMarginPct": 19.5766105665422,
      "roce": 30.509079924294564,
      "roe": 22.297657113382144,
      "assetTurnover": 1.4531604549087156,
      "stockDays": 30.000000000000004,
      "debtorDays": 30.000000000000004,
      "creditorDays": 20,
      "books": {
        "fy": "2031-32",
        "months": 12,
        "sales": 18366600.960000005,
        "grossProfit": 5509980.2880000025,
        "ebitda": 3595557.9442500025,
        "coverProfit": 3259773.32398572,
        "interest": 236814.88180561765,
        "pbt": 3022958.442180102,
        "pat": 2256106.774963762,
        "currentAssets": 10355158.255746849,
        "currentLiabilities": 1954472.3655890413,
        "outside": 2520939.1511521293,
        "termDebt": 566466.7855630878,
        "netWorth": 10118133.772941278,
        "tangibleWorth": 10118133.772941278,
        "netBlock": 2283914.6683465578,
        "termLoans": 566466.7855630878,
        "assets": 12639072.924093407,
        "capitalEmployed": 10684600.558504365,
        "stock": 1056708.548383562,
        "stockBase": 12856620.672000002,
        "debtors": 1509583.6405479456,
        "debtorBase": 18366600.960000005,
        "creditors": 704472.3655890413,
        "creditorBase": 12856620.672000002,
        "available": 2691206.277033662,
        "service": 788716.7387105782,
        "contribution": 5509980.2880000025,
        "fixedAll": 2487021.8458199003,
        "fixedCash": 2151237.2255556183
      },
      "security": 4850206.857278066,
      "secured": 1816466.7855630878,
      "currentAssets": 2566292.1889315075,
      "gap": 1861819.8233424663,
      "mpbf": 1220246.7761095895,
      "turnoverNeed": 4591650.240000001,
      "turnoverBank": 3673320.192000001
    },
    {
      "fy": "2032-33",
      "months": 12,
      "sales": 19835929.036800005,
      "variable": 13885150.325760001,
      "fixed": 2010143.4609375,
      "pbdit": 3940635.250102503,
      "depreciation": 291133.9545273743,
      "taxDepreciation": 270456.1372029419,
      "preliminary": 0,
      "tlInterest": 25070.7684698358,
      "tlInterestNew": 25070.7684698358,
      "tlInterestRunning": 0,
      "wcInterest": 137499.99999999997,
      "guaranteeFee": 0,
      "pbt": 3486930.5271052932,
      "interestAdded": 0,
      "released": 0,
      "partnersAdded": 0,
      "taxProfit": 3507608.344429726,
      "tax": 882794.8681260735,
      "pat": 2604135.65897922,
      "capital": 1608998.2876712326,
      "subsidy": 0,
      "retained": 11113271.144249266,
      "drawnToDate": 0,
      "netWorth": 12722269.431920499,
      "unsecured": 0,
      "termLoan": 0,
      "wcLoan": 1250000,
      "creditors": 760830.1548361644,
      "liabilities": 14733099.586756663,
      "grossBlock": 4891875,
      "accumulated": 2899094.2861808166,
      "netBlock": 1992780.7138191834,
      "preliminaryLeft": 0,
      "stock": 1141245.2322542467,
      "debtors": 1630350.3317917811,
      "cash": 9968723.30889145,
      "assets": 14733099.586756662,
      "flow": {
        "capital": 0,
        "subsidy": 0,
        "unsecured": 0,
        "termLoan": 0,
        "pat": 2604135.65897922,
        "depreciation": 291133.9545273743,
        "preliminary": 0,
        "wcLoan": 0,
        "creditors": 56357.789247123175,
        "sources": 2951627.4027537173,
        "fixedAssets": 0,
        "preliminarySpent": 0,
        "stock": 84536.68387068482,
        "debtors": 120766.69124383549,
        "repaid": 566466.7855630879,
        "drawings": 0,
        "uses": 771770.1606776082,
        "net": 2179857.242076109,
        "opening": 7788866.066815341,
        "closing": 9968723.30889145
      },
      "available": 2920340.38197643,
      "service": 591537.5540329237,
      "principal": 566466.7855630879,
      "principalRunning": 0,
      "servicePrincipal": 566466.7855630879,
      "serviceInterest": 25070.7684698358,
      "dscr": 4.936863876293964,
      "counted": true,
      "contribution": 5950778.711040003,
      "fixedAll": 2463848.18393471,
      "bepPct": 41.40379442044668,
      "bepSales": 8212827.279782363,
      "cashBepPct": 36.5114270738462,
      "currentRatio": 6.335850316495535,
      "debtEquity": 0,
      "tolTnw": 0.15805593220584843,
      "interestCover": 22.44869314407083,
      "netMarginPct": 13.128377572575381,
      "ratioParts": {
        "currentRatio": {
          "top": 12740318.872937478,
          "bottom": 2010830.1548361643
        },
        "debtEquity": {
          "top": 0,
          "bottom": 12722269.431920499
        },
        "tolTnw": {
          "top": 2010830.1548361643,
          "bottom": 12722269.431920499
        },
        "interestCover": {
          "top": 3649501.295575129,
          "bottom": 162570.76846983578
        },
        "netMarginPct": {
          "top": 2604135.65897922,
          "bottom": 19835929.036800005
        },
        "facr": {
          "top": 1992780.7138191834,
          "bottom": 0
        },
        "dscr": {
          "top": 2920340.38197643,
          "bottom": 591537.5540329237
        },
        "grossMarginPct": {
          "top": 5950778.711040003,
          "bottom": 19835929.036800005
        },
        "ebitdaMarginPct": {
          "top": 3940635.250102503,
          "bottom": 19835929.036800005
        },
        "roce": {
          "top": 3649501.295575129,
          "bottom": 12722269.431920499
        },
        "roe": {
          "top": 2604135.65897922,
          "bottom": 12722269.431920499
        },
        "assetTurnover": {
          "top": 19835929.036800005,
          "bottom": 14733099.586756662
        }
      },
      "grossMarginPct": 30.00000000000001,
      "ebitdaMarginPct": 19.866149161916034,
      "roce": 28.685929936513034,
      "roe": 20.469112628957355,
      "assetTurnover": 1.3463513851918976,
      "stockDays": 30,
      "debtorDays": 30,
      "creditorDays": 20,
      "books": {
        "fy": "2032-33",
        "months": 12,
        "sales": 19835929.036800005,
        "grossProfit": 5950778.711040003,
        "ebitda": 3940635.250102503,
        "coverProfit": 3649501.295575129,
        "interest": 162570.76846983578,
        "pbt": 3486930.5271052932,
        "pat": 2604135.65897922,
        "currentAssets": 12740318.872937478,
        "currentLiabilities": 2010830.1548361643,
        "outside": 2010830.1548361643,
        "termDebt": 0,
        "netWorth": 12722269.431920499,
        "tangibleWorth": 12722269.431920499,
        "netBlock": 1992780.7138191834,
        "termLoans": 0,
        "assets": 14733099.586756662,
        "capitalEmployed": 12722269.431920499,
        "stock": 1141245.2322542467,
        "stockBase": 13885150.325760001,
        "debtors": 1630350.3317917811,
        "debtorBase": 19835929.036800005,
        "creditors": 760830.1548361644,
        "creditorBase": 13885150.325760001,
        "available": 2920340.38197643,
        "service": 591537.5540329237,
        "contribution": 5950778.711040003,
        "fixedAll": 2463848.18393471,
        "fixedCash": 2172714.2294073356
      },
      "security": 4764376.2778652115,
      "secured": 1250000,
      "currentAssets": 2771595.564046028,
      "gap": 2010765.4092098637,
      "mpbf": 1317866.5181983565,
      "turnoverNeed": 4958982.259200001,
      "turnoverBank": 3967185.8073600004
    }
  ],
  "average": 3.2205588459298498,
  "lowest": {
    "dscr": 2.514490117749305,
    "fy": "2027-28"
  },
  "without": {
    "fy": "2032-33",
    "average": 2.9806945086432353,
    "available": 12616200.480717111,
    "service": 4232637.878230535
  },
  "withoutFirst": {
    "fy": "2026-27",
    "average": 3.203542516268013,
    "available": 14528453.73307159,
    "service": 4535121.247585814
  },
  "withoutBoth": {
    "fy": "2026-27 and 2032-33",
    "average": 2.9435443122641245,
    "available": 11608113.35109516,
    "service": 3943583.6935528913
  },
  "loanInterest": 1416050.4322634595,
  "firstInstalment": 65726.39489254818,
  "lastInstalment": 65726.39489253817,
  "debt": {
    "years": [
      {
        "fy": "2026-27",
        "interest": 274700.9009335241,
        "principal": 106228.2837441204,
        "closing": 3393771.7162558795
      },
      {
        "fy": "2027-28",
        "interest": 334919.17726859485,
        "principal": 453797.56144198345,
        "closing": 2939974.154813896
      },
      {
        "fy": "2028-29",
        "interest": 284909.1201910651,
        "principal": 503807.61851951305,
        "closing": 2436166.536294383
      },
      {
        "fy": "2029-30",
        "interest": 229387.78226629912,
        "principal": 559328.956444279,
        "closing": 1876837.5798501044
      },
      {
        "fy": "2030-31",
        "interest": 167747.8013285222,
        "principal": 620968.937382056,
        "closing": 1255868.6424680483
      },
      {
        "fy": "2031-32",
        "interest": 99314.88180561768,
        "principal": 689401.8569049605,
        "closing": 566466.7855630878
      },
      {
        "fy": "2032-33",
        "interest": 25070.7684698358,
        "principal": 566466.7855630879,
        "closing": 0
      }
    ],
    "level": 65726.39489254789,
    "totalInterest": 1416050.4322634595
  },
  "loanTerms": {
    "amount": 3500000,
    "ratePct": 10.5,
    "disbursed": "2026-07",
    "moratoriumMonths": 6,
    "instalments": 72,
    "frequency": "monthly",
    "style": "emi"
  }
}
```

</details>

<a id="case-sample-cma"></a>

## • no expectation · `sample-cma` · cma: A running business's CMA

*Aim:* The usual business of the proving ground

The engine's outcome: **answer**.

<details><summary>Every reading the engine gives</summary>

| id | reading | the engine |
|---|---|---:|
| `limit` | The working-capital limit, turnover method (₹) | 21,60,742 |
| `proposed` | The limit proposed (₹) | 12,50,000 |
| `over` | Proposed above the limit (₹) | 0 |
| `sales.a3` | Sales, 2025-26 (₹) | 1,25,00,000 |
| `netProfit.a3` | Net profit, 2025-26 (₹) | 10,83,750 |
| `currentRatio.a3` | Current ratio, 2025-26 | 0.72 |
| `tolTnw.a3` | TOL/TNW, 2025-26 | 5.91 |
| `sales.est` | Sales, 2026-27 (₹) | 1,29,90,381 |
| `netProfit.est` | Net profit, 2026-27 (₹) | 11,61,706 |
| `currentRatio.est` | Current ratio, 2026-27 | 1.11 |
| `tolTnw.est` | TOL/TNW, 2026-27 | 2.25 |
| `dscr.est` | DSCR, 2026-27 | 1.90 |
| `sales.proj` | Sales, 2027-28 (₹) | 1,35,00,000 |
| `netProfit.proj` | Net profit, 2027-28 (₹) | 12,89,599 |
| `currentRatio.proj` | Current ratio, 2027-28 | 1.54 |
| `tolTnw.proj` | TOL/TNW, 2027-28 | 1.20 |
| `dscr.proj` | DSCR, 2027-28 | 2.09 |

</details>

**What the tool says**

- the estimate and projection years worked by the engine from the audited years
- 1 audited year given of the three asked, so the projection is tested against less of the past
- Sales growth is not tested: it needs two audited years
- 2026-27: the net working capital, ₹2,45,068, is below the borrower’s 5% margin of ₹6,49,519, short by ₹4,04,451; the limit is worked on the 5% margin

<details><summary>The case as run</summary>

```json
{
  "tool": "cma",
  "id": "sample-cma",
  "title": "A running business's CMA",
  "aim": "The usual business of the proving ground",
  "input": {
    "startYear": 2026,
    "existingLimit": 0,
    "figures": {
      "a3": {
        "sales": 12500000,
        "otherIncome": 0,
        "materials": 7000000,
        "otherDirect": 1750000,
        "employees": 900000,
        "sga": 600000,
        "depreciation": 300000,
        "wcInterest": 137500,
        "tlInterest": 367500,
        "tax": 361250,
        "drawings": 0,
        "capital": 869177,
        "reserves": 0,
        "promoterLoans": 0,
        "termLoans": 3500000,
        "tlDue12": 583333,
        "bankWc": 1250000,
        "creditors": 383562,
        "otherCl": 0,
        "netBlock": 4400000,
        "nonCurrent": 0,
        "stock": 575342,
        "debtors": 1027397,
        "cash": 0,
        "otherCa": 0
      }
    },
    "taxBy": "company",
    "estSales": 13500000
  }
}
```

</details>

<details><summary>The engine's whole answer (long lists cut)</summary>

```json
{
  "years": [
    {
      "id": "a3",
      "fy": "2025-26",
      "kind": "audited",
      "f": {
        "sales": 12500000,
        "otherIncome": 0,
        "materials": 7000000,
        "otherDirect": 1750000,
        "employees": 900000,
        "sga": 600000,
        "depreciation": 300000,
        "wcInterest": 137500,
        "tlInterest": 367500,
        "tax": 361250,
        "drawings": 0,
        "capital": 869177,
        "reserves": 0,
        "promoterLoans": 0,
        "termLoans": 3500000,
        "tlDue12": 583333,
        "bankWc": 1250000,
        "creditors": 383562,
        "otherCl": 0,
        "netBlock": 4400000,
        "nonCurrent": 0,
        "stock": 575342,
        "debtors": 1027397,
        "cash": 0,
        "otherCa": 0
      },
      "costOfSales": 9050000,
      "grossProfit": 3450000,
      "pbit": 1950000,
      "pbdit": 2250000,
      "interest": 505000,
      "opPbt": 1445000,
      "pbt": 1445000,
      "netProfit": 1083750,
      "retained": 1083750,
      "currentLiabilities": 2216895,
      "termLiabilities": 2916667,
      "netWorth": 869177,
      "outside": 5133562,
      "liabilities": 6002739,
      "currentAssets": 1602739,
      "assets": 6002739,
      "nwc": -614156,
      "currentRatio": 0.7229656794751217,
      "tolTnw": 5.906233137784364,
      "debtEquity": 3.355665186722612,
      "interestCover": 4.455445544554456,
      "netMarginPct": 8.67,
      "stockDays": 23.204401104972376,
      "debtorDays": 29.9999924,
      "creditorDays": 20.000018571428573,
      "available": 1751250,
      "facr": 1.2571428571428571,
      "security": 6002739,
      "secured": 4750000,
      "securityCover": 1.2637345263157895,
      "books": {
        "fy": "2025-26",
        "sales": 12500000,
        "grossProfit": 3450000,
        "ebitda": 2250000,
        "coverProfit": 2250000,
        "interest": 505000,
        "pbt": 1445000,
        "pat": 1083750,
        "currentAssets": 1602739,
        "currentLiabilities": 2216895,
        "outside": 5133562,
        "termDebt": 2916667,
        "netWorth": 869177,
        "tangibleWorth": 869177,
        "netBlock": 4400000,
        "termLoans": 3500000,
        "assets": 6002739,
        "capitalEmployed": 3785844,
        "stock": 575342,
        "stockBase": 9050000,
        "debtors": 1027397,
        "debtorBase": 12500000,
        "creditors": 383562,
        "creditorBase": 7000000,
        "available": 1751250,
        "security": 6002739,
        "secured": 4750000,
        "read": false
      }
    },
    {
      "id": "est",
      "fy": "2026-27",
      "kind": "estimate",
      "f": {
        "sales": 12990381,
        "materials": 7274613,
        "otherDirect": 1818653,
        "employees": 935307,
        "sga": 623538,
        "otherIncome": 0,
        "depreciation": 280851,
        "netBlock": 4119149,
        "tlInterest": 367500,
        "wcInterest": 137500,
        "tax": 390713,
        "drawings": 0,
        "capital": 869177,
        "promoterLoans": 0,
        "nonCurrent": 0,
        "otherCa": 0,
        "otherCl": 0,
        "reserves": 1161706,
        "termLoans": 2916667,
        "tlDue12": 583333,
        "stock": 595947,
        "debtors": 1067702,
        "creditors": 398609,
        "bankWc": 1250000,
        "cash": 813361
      },
      "costOfSales": 9374117,
      "grossProfit": 3616264,
      "pbit": 2057419,
      "pbdit": 2338270,
      "interest": 505000,
      "opPbt": 1552419,
      "pbt": 1552419,
      "netProfit": 1161706,
      "retained": 1161706,
      "growthPct": 3.9230480000000068,
      "currentLiabilities": 2231942,
      "termLiabilities": 2333334,
      "netWorth": 2030883,
      "outside": 4565276,
      "liabilities": 6596159,
      "currentAssets": 2477010,
      "assets": 6596159,
      "nwc": 245068,
      "currentRatio": 1.109800344274179,
      "tolTnw": 2.2479266407764507,
      "debtEquity": 1.1489258613125424,
      "interestCover": 4.630237623762376,
      "netMarginPct": 8.942816996668535,
      "stockDays": 23.20438874402784,
      "debtorDays": 29.999984603992754,
      "creditorDays": 20.00000343660893,
      "available": 1810057,
      "principal": 583333,
      "service": 950833,
      "dscr": 1.9036539539540591,
      "dscrAll": 1.7894863061213802,
      "facr": 1.4122794957394862,
      "security": 5782798,
      "secured": 4166667,
      "securityCover": 1.3878714089702873,
      "books": {
        "fy": "2026-27",
        "sales": 12990381,
        "grossProfit": 3616264,
        "ebitda": 2338270,
        "coverProfit": 2338270,
        "interest": 505000,
        "pbt": 1552419,
        "pat": 1161706,
        "currentAssets": 2477010,
        "currentLiabilities": 2231942,
        "outside": 4565276,
        "termDebt": 2333334,
        "netWorth": 2030883,
        "tangibleWorth": 2030883,
        "netBlock": 4119149,
        "termLoans": 2916667,
        "assets": 6596159,
        "capitalEmployed": 4364217,
        "stock": 595947,
        "stockBase": 9374117,
        "debtors": 1067702,
        "debtorBase": 12990381,
        "creditors": 398609,
        "creditorBase": 7274613,
        "available": 1810057,
        "service": 950833,
        "security": 5782798,
        "secured": 4166667,
        "read": true
      }
    },
    {
      "id": "proj",
      "fy": "2027-28",
      "kind": "projection",
      "f": {
        "sales": 13500000,
        "materials": 7560000,
        "otherDirect": 1890000,
        "employees": 972000,
        "sga": 648000,
        "otherIncome": 0,
        "depreciation": 262924,
        "netBlock": 3856225,
        "tlInterest": 306250,
        "wcInterest": 137500,
        "tax": 433727,
        "drawings": 0,
        "capital": 869177,
        "promoterLoans": 0,
        "nonCurrent": 0,
        "otherCa": 0,
        "otherCl": 0,
        "reserves": 2451305,
        "termLoans": 2333334,
        "tlDue12": 583333,
        "stock": 617487,
        "debtors": 1109589,
        "creditors": 414247,
        "bankWc": 1250000,
        "cash": 1734762
      },
      "costOfSales": 9712924,
      "grossProfit": 3787076,
      "pbit": 2167076,
      "pbdit": 2430000,
      "interest": 443750,
      "opPbt": 1723326,
      "pbt": 1723326,
      "netProfit": 1289599,
      "retained": 1289599,
      "growthPct": 3.9230489082652698,
      "currentLiabilities": 2247580,
      "termLiabilities": 1750001,
      "netWorth": 3320482,
      "outside": 3997581,
      "liabilities": 7318063,
      "currentAssets": 3461838,
      "assets": 7318063,
      "nwc": 1214258,
      "currentRatio": 1.5402512925012681,
      "tolTnw": 1.2039158772732392,
      "debtEquity": 0.5270322200210692,
      "interestCover": 5.476056338028169,
      "netMarginPct": 9.552585185185185,
      "stockDays": 23.20441866939348,
      "debtorDays": 29.99999888888889,
      "creditorDays": 20.000020502645505,
      "available": 1858773,
      "principal": 583333,
      "service": 889583,
      "dscr": 2.089487996061076,
      "dscrAll": 1.9436335719703277,
      "facr": 1.6526673849521758,
      "security": 5583301,
      "secured": 3583334,
      "securityCover": 1.5581302217432145,
      "books": {
        "fy": "2027-28",
        "sales": 13500000,
        "grossProfit": 3787076,
        "ebitda": 2430000,
        "coverProfit": 2430000,
        "interest": 443750,
        "pbt": 1723326,
        "pat": 1289599,
        "currentAssets": 3461838,
        "currentLiabilities": 2247580,
        "outside": 3997581,
        "termDebt": 1750001,
        "netWorth": 3320482,
        "tangibleWorth": 3320482,
        "netBlock": 3856225,
        "termLoans": 2333334,
        "assets": 7318063,
        "capitalEmployed": 5070483,
        "stock": 617487,
        "stockBase": 9712924,
        "debtors": 1109589,
        "debtorBase": 13500000,
        "creditors": 414247,
        "creditorBase": 7560000,
        "available": 1858773,
        "service": 889583,
        "security": 5583301,
        "secured": 3583334,
        "read": true
      }
    }
  ],
  "flow": [
    {
      "fy": "2026-27",
      "netProfit": 1161706,
      "depreciation": 280851,
      "capitalIn": 0,
      "termUp": 0,
      "promoterUp": 0,
      "assetsSold": 0,
      "nonCurrentDown": 0,
      "sources": 1442557,
      "termDown": 583333,
      "capex": 0,
      "nonCurrentUp": 0,
      "drawings": 0,
      "capitalOut": 0,
      "promoterDown": 0,
      "uses": 583333,
      "longTerm": 859224,
      "caUp": 874271,
      "clUp": 15047,
      "gapUp": 859224,
      "net": 0,
      "bankUp": 0
    },
    {
      "fy": "2027-28",
      "netProfit": 1289599,
      "depreciation": 262924,
      "capitalIn": 0,
      "termUp": 0,
      "promoterUp": 0,
      "assetsSold": 0,
      "nonCurrentDown": 0,
      "sources": 1552523,
      "termDown": 583333,
      "capex": 0,
      "nonCurrentUp": 0,
      "drawings": 0,
      "capitalOut": 0,
      "promoterDown": 0,
      "uses": 583333,
      "longTerm": 969190,
      "caUp": 984828,
      "clUp": 15638,
      "gapUp": 969190,
      "net": 0,
      "bankUp": 0
    }
  ],
  "turnover": [
    {
      "fy": "2026-27",
      "turnover": 12990381,
      "need": 3247595.25,
      "margin": 649519.05,
      "nwc": 245068,
      "onMargin": 2598076.2,
      "onNwc": 3002527.25,
      "limit": 2598076.2,
      "short": 404451.05000000005
    },
    {
      "fy": "2027-28",
      "turnover": 13500000,
      "need": 3375000,
      "margin": 675000,
      "nwc": 1214258,
      "onMargin": 2700000,
      "onNwc": 2160742,
      "limit": 2160742,
      "short": 0
    }
  ],
  "limit": 2160742,
  "existingLimit": 0,
  "proposed": 1250000,
  "over": 0,
  "flags": [
    {
      "id": "audited",
      "text": "1 audited year given of the three asked, so the projection is tested against less of the past"
    },
    {
      "id": "growth",
      "text": "Sales growth is not tested: it needs two audited years"
    },
    {
      "id": "margin-2026-27",
      "text": "2026-27: the net working capital, ₹2,45,068, is below the borrower’s 5% margin of ₹6,49,519, short by ₹4,04,451; the limit is worked on the 5% margin"
    }
  ],
  "aboveLine": false
}
```

</details>

<a id="case-sample-projections"></a>

## • no expectation · `sample-projections` · projections: A cash-credit renewal

*Aim:* The usual business of the proving ground

The engine's outcome: **answer**.

<details><summary>Every reading the engine gives</summary>

| id | reading | the engine |
|---|---|---:|
| `limit` | The working-capital limit (₹) | 22,10,314 |
| `limitFy` | The year the limit is for | 2027-28 |
| `growthPct` | Sales growth a year (%) | 8 |
| `sales.last` | Sales, 2025-26 (₹) | 1,25,00,000 |
| `netProfit.last` | Net profit, 2025-26 (₹) | 10,83,750 |
| `currentRatio.last` | Current ratio, 2025-26 | 0.72 |
| `sales.est` | Sales, 2026-27 (₹) | 1,35,00,000 |
| `netProfit.est` | Net profit, 2026-27 (₹) | 12,53,267 |
| `currentRatio.est` | Current ratio, 2026-27 | 1.15 |
| `dscr.est` | DSCR, 2026-27 | 2.03 |
| `sales.p1` | Sales, 2027-28 (₹) | 1,45,80,000 |
| `netProfit.p1` | Net profit, 2027-28 (₹) | 14,18,466 |
| `currentRatio.p1` | Current ratio, 2027-28 | 1.44 |
| `dscr.p1` | DSCR, 2027-28 | 2.28 |
| `sales.p2` | Sales, 2028-29 (₹) | 1,57,46,400 |
| `netProfit.p2` | Net profit, 2028-29 (₹) | 16,35,896 |
| `currentRatio.p2` | Current ratio, 2028-29 | 2.20 |
| `dscr.p2` | DSCR, 2028-29 | 2.63 |
| `sales.p3` | Sales, 2029-30 (₹) | 1,70,06,112 |
| `netProfit.p3` | Net profit, 2029-30 (₹) | 19,54,139 |
| `currentRatio.p3` | Current ratio, 2029-30 | 4.92 |
| `dscr.p3` | DSCR, 2029-30 | 3.17 |
| `gap.est` | Funds still to find, est (₹) | 0 |
| `gap.p1` | Funds still to find, p1 (₹) | 0 |
| `gap.p2` | Funds still to find, p2 (₹) | 0 |
| `gap.p3` | Funds still to find, p3 (₹) | 0 |

</details>

**What the tool says**

- 2026-27: the net working capital, ₹3,36,629, is below the borrower’s 5% margin of ₹6,75,000, short by ₹3,38,371; the limit is worked on the 5% margin

<details><summary>The case as run</summary>

```json
{
  "tool": "projections",
  "id": "sample-projections",
  "title": "A cash-credit renewal",
  "aim": "The usual business of the proving ground",
  "input": {
    "startYear": 2026,
    "audited": true,
    "past": {
      "last": {
        "sales": 12500000,
        "otherIncome": 0,
        "materials": 7000000,
        "otherDirect": 1750000,
        "employees": 900000,
        "sga": 600000,
        "depreciation": 300000,
        "wcInterest": 137500,
        "tlInterest": 367500,
        "tax": 361250,
        "drawings": 0,
        "capital": 869177,
        "reserves": 0,
        "promoterLoans": 0,
        "termLoans": 3500000,
        "tlDue12": 583333,
        "bankWc": 1250000,
        "creditors": 383562,
        "otherCl": 0,
        "netBlock": 4400000,
        "nonCurrent": 0,
        "stock": 575342,
        "debtors": 1027397,
        "cash": 0,
        "otherCa": 0
      }
    },
    "growthPct": 8,
    "borrower": "company"
  }
}
```

</details>

<details><summary>The engine's whole answer (long lists cut)</summary>

```json
{
  "figures": {
    "est": {
      "sales": 13500000,
      "otherIncome": 0,
      "materials": 7560000,
      "otherDirect": 1890000,
      "employees": 972000,
      "sga": 648000,
      "stock": 621369,
      "debtors": 1109589,
      "creditors": 414247,
      "otherCa": 0,
      "otherCl": 0,
      "depreciation": 280851,
      "netBlock": 4119149,
      "termLoans": 2916667,
      "tlInterest": 336875,
      "tlDue12": 583333,
      "capital": 869177,
      "promoterLoans": 0,
      "nonCurrent": 0,
      "wcInterest": 137500,
      "tax": 421507,
      "drawings": 0,
      "reserves": 1253267,
      "bankWc": 1250000,
      "cash": 853251
    },
    "p1": {
      "sales": 14580000,
      "otherIncome": 0,
      "materials": 8164800,
      "otherDirect": 2041200,
      "employees": 1049760,
      "sga": 699840,
      "stock": 671079,
      "debtors": 1198356,
      "creditors": 447387,
      "otherCa": 0,
      "otherCl": 0,
      "depreciation": 262924,
      "netBlock": 3856225,
      "termLoans": 2333334,
      "tlInterest": 275625,
      "tlDue12": 583333,
      "capital": 869177,
      "promoterLoans": 0,
      "nonCurrent": 0,
      "wcInterest": 190317,
      "tax": 477068,
      "drawings": 0,
      "reserves": 2671733,
      "bankWc": 2210314,
      "cash": 2806285
    },
    "p2": {
      "sales": 15746400,
      "otherIncome": 0,
      "materials": 8817984,
      "otherDirect": 2204496,
      "employees": 1133741,
      "sga": 755827,
      "stock": 724765,
      "debtors": 1294224,
      "creditors": 483178,
      "otherCa": 0,
      "otherCl": 0,
      "depreciation": 246142,
      "netBlock": 3610083,
      "termLoans": 1750001,
      "tlInterest": 214375,
      "tlDue12": 583333,
      "capital": 869177,
      "promoterLoans": 0,
      "nonCurrent": 0,
      "wcInterest": 187744,
      "tax": 550195,
      "drawings": 0,
      "reserves": 4307629,
      "bankWc": 1203209,
      "cash": 2984122
    },
    "p3": {
      "sales": 17006112,
      "otherIncome": 0,
      "materials": 9523423,
      "otherDirect": 2380856,
      "employees": 1224440,
      "sga": 816293,
      "stock": 782746,
      "debtors": 1397762,
      "creditors": 521832,
      "otherCa": 0,
      "otherCl": 0,
      "depreciation": 230431,
      "netBlock": 3379652,
      "termLoans": 1166668,
      "tlInterest": 153125,
      "tlDue12": 583333,
      "capital": 869177,
      "promoterLoans": 0,
      "nonCurrent": 0,
      "wcInterest": 66176,
      "tax": 657229,
      "drawings": 0,
      "reserves": 6261768,
      "bankWc": 0,
      "cash": 3259285
    }
  },
  "gap": {
    "est": 0,
    "p1": 0,
    "p2": 0,
    "p3": 0
  },
  "bankAt": {
    "est": 1250000,
    "p1": 2210314,
    "p2": 1203209,
    "p3": 0
  },
  "repaid": {
    "est": 583333,
    "p1": 583333,
    "p2": 583333,
    "p3": 583333
  },
  "loans": {
    "by": "books",
    "due": 583333
  },
  "rates": {
    "tl": 10.5,
    "tlFrom": "books",
    "wc": 11,
    "wcFrom": "books"
  },
  "drawings": {
    "pct": 0
  },
  "years": [
    {
      "id": "last",
      "fy": "2025-26",
      "kind": "audited",
      "f": {
        "sales": 12500000,
        "otherIncome": 0,
        "materials": 7000000,
        "otherDirect": 1750000,
        "employees": 900000,
        "sga": 600000,
        "depreciation": 300000,
        "wcInterest": 137500,
        "tlInterest": 367500,
        "tax": 361250,
        "drawings": 0,
        "capital": 869177,
        "reserves": 0,
        "promoterLoans": 0,
        "termLoans": 3500000,
        "tlDue12": 583333,
        "bankWc": 1250000,
        "creditors": 383562,
        "otherCl": 0,
        "netBlock": 4400000,
        "nonCurrent": 0,
        "stock": 575342,
        "debtors": 1027397,
        "cash": 0,
        "otherCa": 0
      },
      "costOfSales": 9050000,
      "grossProfit": 3450000,
      "pbit": 1950000,
      "pbdit": 2250000,
      "interest": 505000,
      "opPbt": 1445000,
      "pbt": 1445000,
      "netProfit": 1083750,
      "retained": 1083750,
      "currentLiabilities": 2216895,
      "termLiabilities": 2916667,
      "netWorth": 869177,
      "outside": 5133562,
      "liabilities": 6002739,
      "currentAssets": 1602739,
      "assets": 6002739,
      "nwc": -614156,
      "currentRatio": 0.7229656794751217,
      "tolTnw": 5.906233137784364,
      "debtEquity": 3.355665186722612,
      "interestCover": 4.455445544554456,
      "netMarginPct": 8.67,
      "stockDays": 23.204401104972376,
      "debtorDays": 29.9999924,
      "creditorDays": 20.000018571428573,
      "available": 1751250,
      "facr": 1.2571428571428571,
      "security": 6002739,
      "secured": 4750000,
      "securityCover": 1.2637345263157895,
      "books": {
        "fy": "2025-26",
        "sales": 12500000,
        "grossProfit": 3450000,
        "ebitda": 2250000,
        "coverProfit": 2250000,
        "interest": 505000,
        "pbt": 1445000,
        "pat": 1083750,
        "currentAssets": 1602739,
        "currentLiabilities": 2216895,
        "outside": 5133562,
        "termDebt": 2916667,
        "netWorth": 869177,
        "tangibleWorth": 869177,
        "netBlock": 4400000,
        "termLoans": 3500000,
        "assets": 6002739,
        "capitalEmployed": 3785844,
        "stock": 575342,
        "stockBase": 9050000,
        "debtors": 1027397,
        "debtorBase": 12500000,
        "creditors": 383562,
        "creditorBase": 7000000,
        "available": 1751250,
        "security": 6002739,
        "secured": 4750000,
        "read": false
      }
    },
    {
      "id": "est",
      "fy": "2026-27",
      "kind": "estimate",
      "f": {
        "sales": 13500000,
        "otherIncome": 0,
        "materials": 7560000,
        "otherDirect": 1890000,
        "employees": 972000,
        "sga": 648000,
        "stock": 621369,
        "debtors": 1109589,
        "creditors": 414247,
        "otherCa": 0,
        "otherCl": 0,
        "depreciation": 280851,
        "netBlock": 4119149,
        "termLoans": 2916667,
        "tlInterest": 336875,
        "tlDue12": 583333,
        "capital": 869177,
        "promoterLoans": 0,
        "nonCurrent": 0,
        "wcInterest": 137500,
        "tax": 421507,
        "drawings": 0,
        "reserves": 1253267,
        "bankWc": 1250000,
        "cash": 853251
      },
      "costOfSales": 9730851,
      "grossProfit": 3769149,
      "pbit": 2149149,
      "pbdit": 2430000,
      "interest": 474375,
      "opPbt": 1674774,
      "pbt": 1674774,
      "netProfit": 1253267,
      "retained": 1253267,
      "growthPct": 8.000000000000007,
      "currentLiabilities": 2247580,
      "termLiabilities": 2333334,
      "netWorth": 2122444,
      "outside": 4580914,
      "liabilities": 6703358,
      "currentAssets": 2584209,
      "assets": 6703358,
      "nwc": 336629,
      "currentRatio": 1.1497739791242136,
      "tolTnw": 2.1583203137515055,
      "debtEquity": 1.0993618677336128,
      "interestCover": 5.122529644268774,
      "netMarginPct": 9.28345925925926,
      "stockDays": 23.30728165501661,
      "debtorDays": 29.99999888888889,
      "creditorDays": 20.000020502645505,
      "available": 1870993,
      "principal": 583333,
      "service": 920208,
      "dscr": 2.033228357067098,
      "dscrAll": 1.8989106634345208,
      "facr": 1.4122794957394862,
      "security": 5850107,
      "secured": 4166667,
      "securityCover": 1.4040255676779545,
      "books": {
        "fy": "2026-27",
        "sales": 13500000,
        "grossProfit": 3769149,
        "ebitda": 2430000,
        "coverProfit": 2430000,
        "interest": 474375,
        "pbt": 1674774,
        "pat": 1253267,
        "currentAssets": 2584209,
        "currentLiabilities": 2247580,
        "outside": 4580914,
        "termDebt": 2333334,
        "netWorth": 2122444,
        "tangibleWorth": 2122444,
        "netBlock": 4119149,
        "termLoans": 2916667,
        "assets": 6703358,
        "capitalEmployed": 4455778,
        "stock": 621369,
        "stockBase": 9730851,
        "debtors": 1109589,
        "debtorBase": 13500000,
        "creditors": 414247,
        "creditorBase": 7560000,
        "available": 1870993,
        "service": 920208,
        "security": 5850107,
        "secured": 4166667,
        "read": true
      }
    },
    {
      "id": "p1",
      "fy": "2027-28",
      "kind": "projection",
      "f": {
        "sales": 14580000,
        "otherIncome": 0,
        "materials": 8164800,
        "otherDirect": 2041200,
        "employees": 1049760,
        "sga": 699840,
        "stock": 671079,
        "debtors": 1198356,
        "creditors": 447387,
        "otherCa": 0,
        "otherCl": 0,
        "depreciation": 262924,
        "netBlock": 3856225,
        "termLoans": 2333334,
        "tlInterest": 275625,
        "tlDue12": 583333,
        "capital": 869177,
        "promoterLoans": 0,
        "nonCurrent": 0,
        "wcInterest": 190317,
        "tax": 477068,
        "drawings": 0,
        "reserves": 2671733,
        "bankWc": 2210314,
        "cash": 2806285
      },
      "costOfSales": 10468924,
      "grossProfit": 4111076,
      "pbit": 2361476,
      "pbdit": 2624400,
      "interest": 465942,
      "opPbt": 1895534,
      "pbt": 1895534,
      "netProfit": 1418466,
      "retained": 1418466,
      "growthPct": 8.000000000000007,
      "currentLiabilities": 3241034,
      "termLiabilities": 1750001,
      "netWorth": 3540910,
      "outside": 4991035,
      "liabilities": 8531945,
      "currentAssets": 4675720,
      "assets": 8531945,
      "nwc": 1434686,
      "currentRatio": 1.4426630513595353,
      "tolTnw": 1.4095345546766227,
      "debtEquity": 0.4942235188129605,
      "interestCover": 5.632460692532547,
      "netMarginPct": 9.728847736625514,
      "stockDays": 23.397231176766592,
      "debtorDays": 29.99999588477366,
      "creditorDays": 20.00003123162845,
      "available": 1957015,
      "principal": 583333,
      "service": 858958,
      "dscr": 2.2783593609932034,
      "dscrAll": 2.0464911486502584,
      "facr": 1.6526673849521758,
      "security": 5725660,
      "secured": 4543648,
      "securityCover": 1.2601460324391327,
      "books": {
        "fy": "2027-28",
        "sales": 14580000,
        "grossProfit": 4111076,
        "ebitda": 2624400,
        "coverProfit": 2624400,
        "interest": 465942,
        "pbt": 1895534,
        "pat": 1418466,
        "currentAssets": 4675720,
        "currentLiabilities": 3241034,
        "outside": 4991035,
        "termDebt": 1750001,
        "netWorth": 3540910,
        "tangibleWorth": 3540910,
        "netBlock": 3856225,
        "termLoans": 2333334,
        "assets": 8531945,
        "capitalEmployed": 5290911,
        "stock": 671079,
        "stockBase": 10468924,
        "debtors": 1198356,
        "debtorBase": 14580000,
        "creditors": 447387,
        "creditorBase": 8164800,
        "available": 1957015,
        "service": 858958,
        "security": 5725660,
        "secured": 4543648,
        "read": true
      }
    },
    {
      "id": "p2",
      "fy": "2028-29",
      "kind": "projection",
      "f": {
        "sales": 15746400,
        "otherIncome": 0,
        "materials": 8817984,
        "otherDirect": 2204496,
        "employees": 1133741,
        "sga": 755827,
        "stock": 724765,
        "debtors": 1294224,
        "creditors": 483178,
        "otherCa": 0,
        "otherCl": 0,
        "depreciation": 246142,
        "netBlock": 3610083,
        "termLoans": 1750001,
        "tlInterest": 214375,
        "tlDue12": 583333,
        "capital": 869177,
        "promoterLoans": 0,
        "nonCurrent": 0,
        "wcInterest": 187744,
        "tax": 550195,
        "drawings": 0,
        "reserves": 4307629,
        "bankWc": 1203209,
        "cash": 2984122
      },
      "costOfSales": 11268622,
      "grossProfit": 4477778,
      "pbit": 2588210,
      "pbdit": 2834352,
      "interest": 402119,
      "opPbt": 2186091,
      "pbt": 2186091,
      "netProfit": 1635896,
      "retained": 1635896,
      "growthPct": 8.000000000000007,
      "currentLiabilities": 2269720,
      "termLiabilities": 1166668,
      "netWorth": 5176806,
      "outside": 3436388,
      "liabilities": 8613194,
      "currentAssets": 5003111,
      "assets": 8613194,
      "nwc": 2733391,
      "currentRatio": 2.204285550640608,
      "tolTnw": 0.6638046702928408,
      "debtEquity": 0.22536444286303176,
      "interestCover": 7.048540357456375,
      "netMarginPct": 10.389015902047452,
      "stockDays": 23.475738648434564,
      "debtorDays": 29.999984758420972,
      "creditorDays": 20.0000328873357,
      "available": 2096413,
      "principal": 583333,
      "service": 797708,
      "dscr": 2.6280456006458506,
      "dscrAll": 2.317877481602351,
      "facr": 2.062903392626633,
      "security": 5629072,
      "secured": 2953210,
      "securityCover": 1.9060859200666393,
      "books": {
        "fy": "2028-29",
        "sales": 15746400,
        "grossProfit": 4477778,
        "ebitda": 2834352,
        "coverProfit": 2834352,
        "interest": 402119,
        "pbt": 2186091,
        "pat": 1635896,
        "currentAssets": 5003111,
        "currentLiabilities": 2269720,
        "outside": 3436388,
        "termDebt": 1166668,
        "netWorth": 5176806,
        "tangibleWorth": 5176806,
        "netBlock": 3610083,
        "termLoans": 1750001,
        "assets": 8613194,
        "capitalEmployed": 6343474,
        "stock": 724765,
        "stockBase": 11268622,
        "debtors": 1294224,
        "debtorBase": 15746400,
        "creditors": 483178,
        "creditorBase": 8817984,
        "available": 2096413,
        "service": 797708,
        "security": 5629072,
        "secured": 2953210,
        "read": true
      }
    },
    {
      "id": "p3",
      "fy": "2029-30",
      "kind": "projection",
      "f": {
        "sales": 17006112,
        "otherIncome": 0,
        "materials": 9523423,
        "otherDirect": 2380856,
        "employees": 1224440,
        "sga": 816293,
        "stock": 782746,
        "debtors": 1397762,
        "creditors": 521832,
        "otherCa": 0,
        "otherCl": 0,
        "depreciation": 230431,
        "netBlock": 3379652,
        "termLoans": 1166668,
        "tlInterest": 153125,
        "tlDue12": 583333,
        "capital": 869177,
        "promoterLoans": 0,
        "nonCurrent": 0,
        "wcInterest": 66176,
        "tax": 657229,
        "drawings": 0,
        "reserves": 6261768,
        "bankWc": 0,
        "cash": 3259285
      },
      "costOfSales": 12134710,
      "grossProfit": 4871402,
      "pbit": 2830669,
      "pbdit": 3061100,
      "interest": 219301,
      "opPbt": 2611368,
      "pbt": 2611368,
      "netProfit": 1954139,
      "retained": 1954139,
      "growthPct": 8.000000000000007,
      "currentLiabilities": 1105165,
      "termLiabilities": 583335,
      "netWorth": 7130945,
      "outside": 1688500,
      "liabilities": 8819445,
      "currentAssets": 5439793,
      "assets": 8819445,
      "nwc": 4334628,
      "currentRatio": 4.922154610397542,
      "tolTnw": 0.2367848861546401,
      "debtEquity": 0.08180332340243825,
      "interestCover": 13.958440681985035,
      "netMarginPct": 11.49080401211047,
      "stockDays": 23.544220669468,
      "debtorDays": 29.99998647545071,
      "creditorDays": 20.00002310093755,
      "available": 2337695,
      "principal": 583333,
      "service": 736458,
      "dscr": 3.1742407577893106,
      "dscrAll": 2.9949777856407778,
      "facr": 2.896841260752845,
      "security": 5560160,
      "secured": 1166668,
      "securityCover": 4.7658459818903065,
      "books": {
        "fy": "2029-30",
        "sales": 17006112,
        "grossProfit": 4871402,
        "ebitda": 3061100,
        "coverProfit": 3061100,
        "interest": 219301,
        "pbt": 2611368,
        "pat": 1954139,
        "currentAssets": 5439793,
        "currentLiabilities": 1105165,
        "outside": 1688500,
        "termDebt": 583335,
        "netWorth": 7130945,
        "tangibleWorth": 7130945,
        "netBlock": 3379652,
        "termLoans": 1166668,
        "assets": 8819445,
        "capitalEmployed": 7714280,
        "stock": 782746,
        "stockBase": 12134710,
        "debtors": 1397762,
        "debtorBase": 17006112,
        "creditors": 521832,
        "creditorBase": 9523423,
        "available": 2337695,
        "service": 736458,
        "security": 5560160,
        "secured": 1166668,
        "read": true
      }
    }
  ],
  "turnover": [
    {
      "fy": "2026-27",
      "turnover": 13500000,
      "need": 3375000,
      "margin": 675000,
      "nwc": 336629,
      "onMargin": 2700000,
      "onNwc": 3038371,
      "limit": 2700000,
      "short": 338371
    },
    {
      "fy": "2027-28",
      "turnover": 14580000,
      "need": 3645000,
      "margin": 729000,
      "nwc": 1434686,
      "onMargin": 2916000,
      "onNwc": 2210314,
      "limit": 2210314,
      "short": 0
    },
    {
      "fy": "2028-29",
      "turnover": 15746400,
      "need": 3936600,
      "margin": 787320,
      "nwc": 2733391,
      "onMargin": 3149280,
      "onNwc": 1203209,
      "limit": 1203209,
      "short": 0
    },
    {
      "fy": "2029-30",
      "turnover": 17006112,
      "need": 4251528,
      "margin": 850305.6,
      "nwc": 4334628,
      "onMargin": 3401222.4,
      "onNwc": -83100,
      "limit": 0,
      "short": 0
    }
  ],
  "flow": [
    {
      "fy": "2026-27",
      "netProfit": 1253267,
      "depreciation": 280851,
      "capitalIn": 0,
      "termUp": 0,
      "promoterUp": 0,
      "assetsSold": 0,
      "nonCurrentDown": 0,
      "sources": 1534118,
      "termDown": 583333,
      "capex": 0,
      "nonCurrentUp": 0,
      "drawings": 0,
      "capitalOut": 0,
      "promoterDown": 0,
      "uses": 583333,
      "longTerm": 950785,
      "caUp": 981470,
      "clUp": 30685,
      "gapUp": 950785,
      "net": 0,
      "bankUp": 0
    },
    {
      "fy": "2027-28",
      "netProfit": 1418466,
      "depreciation": 262924,
      "capitalIn": 0,
      "termUp": 0,
      "promoterUp": 0,
      "assetsSold": 0,
      "nonCurrentDown": 0,
      "sources": 1681390,
      "termDown": 583333,
      "capex": 0,
      "nonCurrentUp": 0,
      "drawings": 0,
      "capitalOut": 0,
      "promoterDown": 0,
      "uses": 583333,
      "longTerm": 1098057,
      "caUp": 2091511,
      "clUp": 33140,
      "gapUp": 2058371,
      "net": -960314,
      "bankUp": 960314
    },
    {
      "fy": "2028-29",
      "netProfit": 1635896,
      "depreciation": 246142,
      "capitalIn": 0,
      "termUp": 0,
      "promoterUp": 0,
      "assetsSold": 0,
      "nonCurrentDown": 0,
      "sources": 1882038,
      "termDown": 583333,
      "capex": 0,
      "nonCurrentUp": 0,
      "drawings": 0,
      "capitalOut": 0,
      "promoterDown": 0,
      "uses": 583333,
      "longTerm": 1298705,
      "caUp": 327391,
      "clUp": 35791,
      "gapUp": 291600,
      "net": 1007105,
      "bankUp": -1007105
    },
    {
      "fy": "2029-30",
      "netProfit": 1954139,
      "depreciation": 230431,
      "capitalIn": 0,
      "termUp": 0,
      "promoterUp": 0,
      "assetsSold": 0,
      "nonCurrentDown": 0,
      "sources": 2184570,
      "termDown": 583333,
      "capex": 0,
      "nonCurrentUp": 0,
      "drawings": 0,
      "capitalOut": 0,
      "promoterDown": 0,
      "uses": 583333,
      "longTerm": 1601237,
      "caUp": 436682,
      "clUp": 38654,
      "gapUp": 398028,
      "net": 1203209,
      "bankUp": -1203209
    }
  ],
  "limit": 2210314,
  "limitFy": "2027-28",
  "estGrowthPct": 8,
  "growthPct": 8,
  "borrower": "company",
  "flags": [
    {
      "id": "margin-2026-27",
      "text": "2026-27: the net working capital, ₹3,36,629, is below the borrower’s 5% margin of ₹6,75,000, short by ₹3,38,371; the limit is worked on the 5% margin"
    }
  ],
  "aboveLine": false
}
```

</details>

<a id="case-sample-estimate"></a>

## • no expectation · `sample-estimate` · estimate: A 2,000 sq ft house on two floors in Pune

*Aim:* The plain build

The engine's outcome: **answer**.

<details><summary>Every reading the engine gives</summary>

| id | reading | the engine |
|---|---|---:|
| `total` | The estimate, all in (₹) | 39,39,760.19 |
| `perSqft` | A square foot (₹) | 1,969.88 |
| `carpetSqft` | Carpet area (sq ft) | 1,570.28 |
| `builtSqm` | Built-up area (sq m) | 185.81 |
| `section.structure` | Structure (₹) | 20,78,765.04 |
| `section.waterproofing` | Waterproofing (₹) | 46,494.09 |
| `section.exterior` | Terrace, exterior and stairs (₹) | 3,26,276.77 |
| `section.flooring` | Flooring (₹) | 1,71,077.56 |
| `section.walls` | Walls and paint (₹) | 69,009.74 |
| `section.ceiling` | Ceiling (₹) | 0 |
| `section.bathrooms` | Bathrooms (₹) | 2,17,750.95 |
| `section.kitchen` | Kitchen (₹) | 2,74,361.04 |
| `section.doors` | Doors and windows (₹) | 1,37,989.18 |
| `section.electrical` | Electrical and lights (₹) | 86,244.20 |
| `section.plumbing` | Plumbing (₹) | 56,847.90 |
| `section.outside` | Outside works (₹) | 2,90,783.90 |
| `section.water` | Water (₹) | 1,84,159.82 |

</details>

**What the tool says**

- Not in this estimate yet: a borewell; the plan's approval fees, the labour cess and the electricity and water connections.
- A 3 BHK is usually 850–1200 sq ft of carpet area; yours is 1570.
- The structure's materials and labour are rules of thumb for each sq ft of built-up area (as reported). A structural engineer's design and quantities replace them; more floors, poor soil or seismic zone IV or V usually need more steel. IS 456's lowest grade of reinforced concrete is M25 in the ground and the rain, and M30 in coastal air, as in Mumbai and Chennai (as reported).
- The rooms are planned floor by floor: each of the 2 floors has 785 sq ft of carpet area (the built-up area less the outer walls and the stair), its rooms and its passage sharing it; the shared rooms on the ground floor, the main bedroom on the floor above.
- The compound wall runs round all four sides of the plot and the paving covers all the open ground round the house: take off a side that a neighbour's wall already closes, or a garden left unpaved.
- Rainwater harvesting is one recharge pit with a filter: many cities require it on a new house and some size it by the roof, so check your city's rule.
- The walls and ceilings to paint come to 4.05 times the carpet area, outside the usual 2.5–3.5: check the room sizes.
- A ground floor has no balcony: the balcony is the sit-out at the front door, open on its other sides.

<details><summary>The case as run</summary>

```json
{
  "tool": "estimate",
  "id": "sample-estimate",
  "title": "A 2,000 sq ft house on two floors in Pune",
  "aim": "The plain build",
  "input": {
    "kind": "build",
    "floors": 2,
    "city": "pune",
    "area": 2000,
    "bhk": "3",
    "level": 1
  }
}
```

</details>

<details><summary>The engine's whole answer (long lists cut)</summary>

```json
{
  "total": 3939760.19,
  "sections": [
    {
      "id": "structure",
      "name": "Structure",
      "on": true,
      "slider": false,
      "level": null,
      "amount": 2078765.04,
      "lines": 10
    },
    {
      "id": "waterproofing",
      "name": "Waterproofing",
      "on": true,
      "slider": false,
      "level": null,
      "amount": 46494.09,
      "lines": 4
    },
    {
      "id": "exterior",
      "name": "Terrace, exterior and stairs",
      "on": true,
      "slider": true,
      "level": 1,
      "amount": 326276.77,
      "lines": 6
    },
    {
      "id": "flooring",
      "name": "Flooring",
      "on": true,
      "slider": true,
      "level": 1,
      "amount": 171077.56,
      "lines": 8
    },
    {
      "id": "walls",
      "name": "Walls and paint",
      "on": true,
      "slider": true,
      "level": 1,
      "amount": 69009.74,
      "lines": 10
    },
    {
      "id": "ceiling",
      "name": "Ceiling",
      "on": true,
      "slider": true,
      "level": 1,
      "amount": 0,
      "lines": 0
    },
    {
      "id": "bathrooms",
      "name": "Bathrooms",
      "on": true,
      "slider": true,
      "level": 1,
      "amount": 217750.95,
      "lines": 21
    },
    {
      "id": "kitchen",
      "name": "Kitchen",
      "on": true,
      "slider": true,
      "level": 1,
      "amount": 274361.04,
      "lines": 5
    },
    {
      "id": "wardrobes",
      "name": "Wardrobes and storage",
      "on": false,
      "slider": true,
      "level": 1,
      "amount": 0,
      "lines": 0
    },
    {
      "id": "doors",
      "name": "Doors and windows",
      "on": true,
      "slider": true,
      "level": 1,
      "amount": 137989.18,
      "lines": 12
    },
    {
      "id": "electrical",
      "name": "Electrical and lights",
      "on": true,
      "slider": true,
      "level": 1,
      "amount": 86244.2,
      "lines": 31
    },
    {
      "id": "plumbing",
      "name": "Plumbing",
      "on": true,
      "slider": false,
      "level": null,
      "amount": 56847.9,
      "lines": 9
    },
    "… 6 more"
  ],
  "stages": [
    {
      "id": "foundation",
      "name": "Foundation and plinth",
      "what": "Excavation, footings and columns to the plinth, the plinth beam and filling, and the anti-termite treatment",
      "amount": 494944.06,
      "share": 0.12562796620369931
    },
    {
      "id": "slab-1",
      "name": "Ground floor roof slab",
      "what": "The floor's columns, beams and roof slab",
      "amount": 445449.65,
      "share": 0.11306516856803916
    },
    {
      "id": "slab-2",
      "name": "First floor roof slab",
      "what": "The floor's columns, beams and roof slab",
      "amount": 445449.65,
      "share": 0.11306516856803916
    },
    {
      "id": "walls",
      "name": "Walls and plaster",
      "what": "The brick walls of every floor, and the plaster inside and out",
      "amount": 692921.68,
      "share": 0.17587915166988885
    },
    {
      "id": "finishing",
      "name": "Finishing",
      "what": "Floors, tiles, doors and windows, wiring, plumbing, the bathrooms and the kitchen, paint, the terrace's waterproofing and the stairs' finish",
      "amount": 1386051.43,
      "share": 0.3518111161989278
    },
    {
      "id": "outside",
      "name": "Outside works and water",
      "what": "The compound wall, gate and paving; the sump, overhead tank, septic tank or sewer connection, and rainwater harvesting",
      "amount": 474943.72,
      "share": 0.1205514287914057
    }
  ],
  "assumptions": [
    "The house: G+1: 2 floors of 1000 sq ft, 10.78 × 8.62 m outside with 230 mm outer walls, and a 2.5 × 4.5 m stair on each floor, the top one rising to a 2.70 m cabin on the terrace; 1570 sq ft of carpet area left for the rooms",
    "Floor to floor: 3.05 m: the ceiling and a 150 mm slab; a 1.00 m parapet on the terrace",
    "The plot: 50.12 × 34.85 ft, 1,746 sq ft: the house's outline with 3 m in front, 1.5 m behind and 1 m on each side",
    "Structure: For each sq ft of built-up area and of the stair cabin: 0.4 bags of cement, 3.5 kg of steel, 1.4 cft of sand, 1.75 cft of aggregate and 9 bricks, and the labour by stage",
    "Outside works: A brick compound wall 1.50 m high round the plot, 48.79 m with a 3.00 m gate, painted on both faces; the open ground round the house paved, 746 sq ft",
    "Water: 5 people at 135 litres a day: a sump of 3,000 litres (3 days), an overhead tank of 750 litres (a day), a septic tank of 7,250 litres with a soak pit, and a rainwater recharge pit",
    "Stages: The structure split 23.81% to the foundation and plinth, 42.86% to the frame and slabs, alike for each floor, and 33.33% to the walls and plaster; the finishes, outside works and water from the estimate's own lines",
    "Rooms: Living and dining 463 sq ft; Main bedroom 204 sq ft; Bedroom 2 166 sq ft; Bedroom 3 166 sq ft; Kitchen 139 sq ft; Bathroom 2 (attached) 66 sq ft; Bathroom 3 66 sq ft; Bathroom 1 65 sq ft; Passage and foyer 79 sq ft; Passage (first floor) 79 sq ft; Sit-out 115 sq ft",
    "Bathrooms: 3",
    "Ceiling height: 2.90 m",
    "Sections: Structure, Waterproofing, Terrace, exterior and stairs, Flooring, Walls and paint, Ceiling, Bathrooms, Kitchen, Doors and windows, Electrical and lights, Plumbing, Outside works, Water",
    "City: Pune: labour and fitted rates × 0.915",
    "… 3 more"
  ],
  "flags": [
    {
      "text": "Not in this estimate yet: a borewell; the plan's approval fees, the labour cess and the electricity and water connections.",
      "decides": false,
      "n": 3939760.19
    },
    {
      "text": "A 3 BHK is usually 850–1200 sq ft of carpet area; yours is 1570.",
      "decides": false,
      "n": 3939760.19
    },
    {
      "text": "The structure's materials and labour are rules of thumb for each sq ft of built-up area (as reported). A structural engineer's design and quantities replace them; more floors, poor soil or seismic zone IV or V usually need more steel. IS 456's lowest grade of reinforced concrete is M25 in the ground and the rain, and M30 in coastal air, as in Mumbai and Chennai (as reported).",
      "decides": false,
      "n": 2078765.04
    },
    {
      "text": "The rooms are planned floor by floor: each of the 2 floors has 785 sq ft of carpet area (the built-up area less the outer walls and the stair), its rooms and its passage sharing it; the shared rooms on the ground floor, the main bedroom on the floor above.",
      "decides": false,
      "n": 1050804.16
    },
    {
      "text": "The compound wall runs round all four sides of the plot and the paving covers all the open ground round the house: take off a side that a neighbour's wall already closes, or a garden left unpaved.",
      "decides": false,
      "n": 290783.9
    },
    {
      "text": "Rainwater harvesting is one recharge pit with a filter: many cities require it on a new house and some size it by the roof, so check your city's rule.",
      "decides": false,
      "n": 184159.82
    },
    {
      "text": "The walls and ceilings to paint come to 4.05 times the carpet area, outside the usual 2.5–3.5: check the room sizes.",
      "decides": false,
      "n": 87217.23
    },
    {
      "text": "A ground floor has no balcony: the balcony is the sit-out at the front door, open on its other sides.",
      "decides": false,
      "n": 30976.06
    }
  ]
}
```

</details>

## For the reviewer (ChatGPT or Rahul)

For each case marked ⚠️ or ❌: say who is right, the engine or the case, with the working and the rule (RBI, the Income-tax Act, a scheme's guidelines). Where the case was wrong, give the corrected expectation. Where the engine looks wrong, say what it should do, in one line. Then propose the next cases: the edges these results suggest are weakest. Return new cases in the same JSON shape as `cases/PROMPT.md`.
