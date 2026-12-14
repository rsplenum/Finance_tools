# Cases run: `chatgpt-dscr-01.json`

Run through the engine on 2026-12-14. ⚠️ differs: 10.

Every figure in **the engine says** is the engine's; every figure in **the case says** is the case's own working, to be checked. A ⚠️ is a question for both of us, not a verdict on either.

| | case | tool | title |
|---|---|---|---|
| ⚠️ | [`dscr-ordinary-01`](#case-dscr-ordinary-01) | dscr | Standard manufacturing term loan |
| ⚠️ | [`dscr-ordinary-02`](#case-dscr-ordinary-02) | dscr | Company with increasing operating profits |
| ⚠️ | [`dscr-ordinary-03`](#case-dscr-ordinary-03) | dscr | Business with an existing term loan |
| ⚠️ | [`dscr-edge-01`](#case-dscr-edge-01) | dscr | Zero operating profit |
| ⚠️ | [`dscr-edge-02`](#case-dscr-edge-02) | dscr | Operating loss during repayment |
| ⚠️ | [`dscr-edge-03`](#case-dscr-edge-03) | dscr | High interest rate and quarterly repayment |
| ⚠️ | [`dscr-edge-04`](#case-dscr-edge-04) | dscr | Moratorium followed by repayment |
| ⚠️ | [`dscr-inconsistent-01`](#case-dscr-inconsistent-01) | dscr | Negative sanctioned loan amount |
| ⚠️ | [`dscr-inconsistent-02`](#case-dscr-inconsistent-02) | dscr | Zero repayment instalments |
| ⚠️ | [`dscr-inconsistent-03`](#case-dscr-inconsistent-03) | dscr | Projection period shorter than loan repayment period |

<a id="case-dscr-ordinary-01"></a>

## ⚠️ differs · `dscr-ordinary-01` · dscr: Standard manufacturing term loan

*Aim:* Verify basic DSCR calculation, equal-principal repayment and aggregate coverage.

The engine's outcome: **needs**.

**The case against the engine**

| | reading | the case says | the engine says | note |
|---|---|---|---|---|
| ⚠️ | What the tool does | answer | needs |  |
| ⚠️ | available `available` | 21,00,000 | — | the engine gives no such reading for this case |
| ⚠️ | service `service` | 12,00,000 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2026-27 `dscr.2026-27` | 1.50 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2027-28 `dscr.2027-28` | 1.75 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2028-29 `dscr.2028-29` | 2 | — | the engine gives no such reading for this case |
| ⚠️ | average `average` | 1.75 | — | the engine gives no such reading for this case |
| ⚠️ | lowest `lowest` | 1.50 | — | the engine gives no such reading for this case |
| ⚠️ | lowestYear `lowestYear` | 2026-27 | — | the engine gives no such reading for this case |

**What the tool says**

- Extra income from the new asset for 2026-27
- Other non-cash charges for 2026-27
- Interest on other term loans for 2026-27
- Instalments of other term loans for 2026-27
- Existing EMIs (interest and principal) for 2026-27
- Extra income from the new asset for 2027-28
- Other non-cash charges for 2027-28
- Interest on other term loans for 2027-28
- Instalments of other term loans for 2027-28
- Existing EMIs (interest and principal) for 2027-28
- Extra income from the new asset for 2028-29
- Other non-cash charges for 2028-29
- Interest on other term loans for 2028-29
- Instalments of other term loans for 2028-29
- Existing EMIs (interest and principal) for 2028-29

<details><summary>The case's own working</summary>

> Loan principal = ₹12,00,000. Twelve quarterly equal-principal instalments mean principal per instalment = 12,00,000 / 12 = ₹1,00,000. Annual principal repayment = 4 × 1,00,000 = ₹4,00,000. Interest is zero because the contractual rate is zero. Annual debt service is therefore ₹4,00,000 in each of the three years. Assuming zero tax and no other debt service, annual cash available is PBIDT as supplied. Year 1 DSCR = 6,00,000 / 4,00,000 = 1.50. Year 2 = 7,00,000 / 4,00,000 = 1.75. Year 3 = 8,00,000 / 4,00,000 = 2.00. Total cash available = ₹21,00,000. Total debt service = ₹12,00,000. Aggregate DSCR = 21,00,000 / 12,00,000 = 1.75. Lowest DSCR = 1.50 in FY 2026-27.

</details>

<details><summary>The case as run</summary>

```json
{
  "tool": "dscr",
  "id": "dscr-ordinary-01",
  "title": "Standard manufacturing term loan",
  "aim": "Verify basic DSCR calculation, equal-principal repayment and aggregate coverage.",
  "input": {
    "proj": [
      {
        "fy": "2026-27",
        "pbdit": 600000,
        "depreciation": 100000,
        "interestOther": 0,
        "taxPct": 0
      },
      {
        "fy": "2027-28",
        "pbdit": 700000,
        "depreciation": 100000,
        "interestOther": 0,
        "taxPct": 0
      },
      {
        "fy": "2028-29",
        "pbdit": 800000,
        "depreciation": 100000,
        "interestOther": 0,
        "taxPct": 0
      }
    ],
    "loan": {
      "amount": 1200000,
      "ratePct": 0,
      "disbursed": "2026-07",
      "moratoriumMonths": 0,
      "instalments": 12,
      "frequency": "quarterly",
      "style": "equal-principal",
      "holidayInterest": "paid"
    },
    "def": {
      "interest": "term-loans",
      "leases": "no",
      "years": "repayment",
      "average": "totals"
    }
  },
  "expect": {
    "outcome": "answer",
    "readings": {
      "available": 2100000,
      "service": 1200000,
      "dscr.2026-27": 1.5,
      "dscr.2027-28": 1.75,
      "dscr.2028-29": 2,
      "average": 1.75,
      "lowest": 1.5,
      "lowestYear": "2026-27"
    },
    "working": "Loan principal = ₹12,00,000. Twelve quarterly equal-principal instalments mean principal per instalment = 12,00,000 / 12 = ₹1,00,000. Annual principal repayment = 4 × 1,00,000 = ₹4,00,000. Interest is zero because the contractual rate is zero. Annual debt service is therefore ₹4,00,000 in each of the three years. Assuming zero tax and no other debt service, annual cash available is PBIDT as supplied. Year 1 DSCR = 6,00,000 / 4,00,000 = 1.50. Year 2 = 7,00,000 / 4,00,000 = 1.75. Year 3 = 8,00,000 / 4,00,000 = 2.00. Total cash available = ₹21,00,000. Total debt service = ₹12,00,000. Aggregate DSCR = 21,00,000 / 12,00,000 = 1.75. Lowest DSCR = 1.50 in FY 2026-27."
  }
}
```

</details>

<a id="case-dscr-ordinary-02"></a>

## ⚠️ differs · `dscr-ordinary-02` · dscr: Company with increasing operating profits

*Aim:* Verify that the engine correctly incorporates depreciation, tax and interest into cash available and debt service.

The engine's outcome: **needs**.

**The case against the engine**

| | reading | the case says | the engine says | note |
|---|---|---|---|---|
| ⚠️ | What the tool does | answer | needs |  |
| ⚠️ | available `available` | 45,00,000 | — | the engine gives no such reading for this case |
| ⚠️ | service `service` | 12,00,000 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2026-27 `dscr.2026-27` | 3 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2027-28 `dscr.2027-28` | 3.75 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2028-29 `dscr.2028-29` | 4.50 | — | the engine gives no such reading for this case |
| ⚠️ | average `average` | 3.75 | — | the engine gives no such reading for this case |
| ⚠️ | lowest `lowest` | 3 | — | the engine gives no such reading for this case |
| ⚠️ | lowestYear `lowestYear` | 2026-27 | — | the engine gives no such reading for this case |

**What the tool says**

- Extra income from the new asset for 2026-27
- Other non-cash charges for 2026-27
- Interest on other term loans for 2026-27
- Instalments of other term loans for 2026-27
- Existing EMIs (interest and principal) for 2026-27
- Extra income from the new asset for 2027-28
- Other non-cash charges for 2027-28
- Interest on other term loans for 2027-28
- Instalments of other term loans for 2027-28
- Existing EMIs (interest and principal) for 2027-28
- Extra income from the new asset for 2028-29
- Other non-cash charges for 2028-29
- Interest on other term loans for 2028-29
- Instalments of other term loans for 2028-29
- Existing EMIs (interest and principal) for 2028-29

<details><summary>The case's own working</summary>

> The loan has twelve quarterly equal-principal instalments. Principal per instalment = ₹12,00,000 / 12 = ₹1,00,000. Annual principal repayment = ₹4,00,000. Interest = nil. Debt service over three years = ₹12,00,000. With tax at zero and no other obligations, annual cash available equals PBIDT. Year 1: 12,00,000 / 4,00,000 = 3.00. Year 2: 15,00,000 / 4,00,000 = 3.75. Year 3: 18,00,000 / 4,00,000 = 4.50. Aggregate available cash = ₹45,00,000. Aggregate debt service = ₹12,00,000. Average DSCR using totals = 45,00,000 / 12,00,000 = 3.75. All years exceed the minimum target of 1.25 and the aggregate exceeds 1.50. This case also checks that depreciation is not incorrectly deducted twice from operating cash.

</details>

<details><summary>The case as run</summary>

```json
{
  "tool": "dscr",
  "id": "dscr-ordinary-02",
  "title": "Company with increasing operating profits",
  "aim": "Verify that the engine correctly incorporates depreciation, tax and interest into cash available and debt service.",
  "input": {
    "proj": [
      {
        "fy": "2026-27",
        "pbdit": 1200000,
        "depreciation": 200000,
        "interestOther": 0,
        "taxPct": 0
      },
      {
        "fy": "2027-28",
        "pbdit": 1500000,
        "depreciation": 200000,
        "interestOther": 0,
        "taxPct": 0
      },
      {
        "fy": "2028-29",
        "pbdit": 1800000,
        "depreciation": 200000,
        "interestOther": 0,
        "taxPct": 0
      }
    ],
    "loan": {
      "amount": 1200000,
      "ratePct": 0,
      "disbursed": "2026-07",
      "moratoriumMonths": 0,
      "instalments": 12,
      "frequency": "quarterly",
      "style": "equal-principal"
    },
    "def": {
      "interest": "term-loans",
      "leases": "no",
      "years": "repayment",
      "average": "totals"
    },
    "target": {
      "average": 1.5,
      "minimum": 1.25
    }
  },
  "expect": {
    "outcome": "answer",
    "readings": {
      "available": 4500000,
      "service": 1200000,
      "dscr.2026-27": 3,
      "dscr.2027-28": 3.75,
      "dscr.2028-29": 4.5,
      "average": 3.75,
      "lowest": 3,
      "lowestYear": "2026-27"
    },
    "working": "The loan has twelve quarterly equal-principal instalments. Principal per instalment = ₹12,00,000 / 12 = ₹1,00,000. Annual principal repayment = ₹4,00,000. Interest = nil. Debt service over three years = ₹12,00,000. With tax at zero and no other obligations, annual cash available equals PBIDT. Year 1: 12,00,000 / 4,00,000 = 3.00. Year 2: 15,00,000 / 4,00,000 = 3.75. Year 3: 18,00,000 / 4,00,000 = 4.50. Aggregate available cash = ₹45,00,000. Aggregate debt service = ₹12,00,000. Average DSCR using totals = 45,00,000 / 12,00,000 = 3.75. All years exceed the minimum target of 1.25 and the aggregate exceeds 1.50. This case also checks that depreciation is not incorrectly deducted twice from operating cash."
  }
}
```

</details>

<a id="case-dscr-ordinary-03"></a>

## ⚠️ differs · `dscr-ordinary-03` · dscr: Business with an existing term loan

*Aim:* Verify that existing debt service is included alongside the proposed loan.

The engine's outcome: **needs**.

**The case against the engine**

| | reading | the case says | the engine says | note |
|---|---|---|---|---|
| ⚠️ | What the tool does | answer | needs |  |
| ⚠️ | available `available` | 33,00,000 | — | the engine gives no such reading for this case |
| ⚠️ | service `service` | 9,00,000 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2026-27 `dscr.2026-27` | 3.33 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2027-28 `dscr.2027-28` | 3.67 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2028-29 `dscr.2028-29` | 4 | — | the engine gives no such reading for this case |
| ⚠️ | average `average` | 3.67 | — | the engine gives no such reading for this case |
| ⚠️ | lowest `lowest` | 3.33 | — | the engine gives no such reading for this case |
| ⚠️ | lowestYear `lowestYear` | 2026-27 | — | the engine gives no such reading for this case |

**What the tool says**

- Extra income from the new asset for 2026-27
- Other non-cash charges for 2026-27
- Existing EMIs (interest and principal) for 2026-27
- Extra income from the new asset for 2027-28
- Other non-cash charges for 2027-28
- Existing EMIs (interest and principal) for 2027-28
- Extra income from the new asset for 2028-29
- Other non-cash charges for 2028-29
- Existing EMIs (interest and principal) for 2028-29

<details><summary>The case's own working</summary>

> New loan: ₹6,00,000 / 12 quarterly instalments = ₹50,000 principal each quarter, or ₹2,00,000 annually. Existing loan: ₹3,00,000 / 36 monthly equal-principal instalments = ₹8,333.33 principal monthly, or ₹1,00,000 annually. Both loans have zero interest. Annual combined debt service = ₹3,00,000. Year 1 DSCR = 10,00,000 / 3,00,000 = 3.333333. Year 2 = 11,00,000 / 3,00,000 = 3.666667. Year 3 = 12,00,000 / 3,00,000 = 4.00. Total cash available = ₹33,00,000. Total debt service = ₹9,00,000. Aggregate DSCR = 33,00,000 / 9,00,000 = 3.666667. The test is intended to expose omission or double counting of existing loan repayments.

</details>

<details><summary>The case as run</summary>

```json
{
  "tool": "dscr",
  "id": "dscr-ordinary-03",
  "title": "Business with an existing term loan",
  "aim": "Verify that existing debt service is included alongside the proposed loan.",
  "input": {
    "proj": [
      {
        "fy": "2026-27",
        "pbdit": 1000000,
        "depreciation": 0,
        "interestOther": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "taxPct": 0
      },
      {
        "fy": "2027-28",
        "pbdit": 1100000,
        "depreciation": 0,
        "interestOther": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "taxPct": 0
      },
      {
        "fy": "2028-29",
        "pbdit": 1200000,
        "depreciation": 0,
        "interestOther": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "taxPct": 0
      }
    ],
    "loan": {
      "amount": 600000,
      "ratePct": 0,
      "disbursed": "2026-07",
      "moratoriumMonths": 0,
      "instalments": 12,
      "frequency": "quarterly",
      "style": "equal-principal",
      "alongside": {
        "running": [
          {
            "amount": 300000,
            "ratePct": 0,
            "start": "2026-07",
            "tenureMonths": 36,
            "holidayMonths": 0,
            "frequency": "monthly",
            "style": "equal-principal"
          }
        ]
      }
    },
    "def": {
      "interest": "term-loans",
      "leases": "no",
      "years": "repayment",
      "average": "totals"
    }
  },
  "expect": {
    "outcome": "answer",
    "readings": {
      "available": 3300000,
      "service": 900000,
      "dscr.2026-27": 3.333333,
      "dscr.2027-28": 3.666667,
      "dscr.2028-29": 4,
      "average": 3.666667,
      "lowest": 3.333333,
      "lowestYear": "2026-27"
    },
    "working": "New loan: ₹6,00,000 / 12 quarterly instalments = ₹50,000 principal each quarter, or ₹2,00,000 annually. Existing loan: ₹3,00,000 / 36 monthly equal-principal instalments = ₹8,333.33 principal monthly, or ₹1,00,000 annually. Both loans have zero interest. Annual combined debt service = ₹3,00,000. Year 1 DSCR = 10,00,000 / 3,00,000 = 3.333333. Year 2 = 11,00,000 / 3,00,000 = 3.666667. Year 3 = 12,00,000 / 3,00,000 = 4.00. Total cash available = ₹33,00,000. Total debt service = ₹9,00,000. Aggregate DSCR = 33,00,000 / 9,00,000 = 3.666667. The test is intended to expose omission or double counting of existing loan repayments."
  }
}
```

</details>

<a id="case-dscr-edge-01"></a>

## ⚠️ differs · `dscr-edge-01` · dscr: Zero operating profit

*Aim:* Test whether zero cash generation produces a valid zero DSCR rather than infinity, NaN or a calculation error.

The engine's outcome: **needs**.

**The case against the engine**

| | reading | the case says | the engine says | note |
|---|---|---|---|---|
| ⚠️ | What the tool does | answer | needs |  |
| ⚠️ | available `available` | 0 | — | the engine gives no such reading for this case |
| ⚠️ | service `service` | 12,00,000 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2026-27 `dscr.2026-27` | 0 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2027-28 `dscr.2027-28` | 0 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2028-29 `dscr.2028-29` | 0 | — | the engine gives no such reading for this case |
| ⚠️ | average `average` | 0 | — | the engine gives no such reading for this case |
| ⚠️ | lowest `lowest` | 0 | — | the engine gives no such reading for this case |
| ⚠️ | lowestYear `lowestYear` | 2026-27 | — | the engine gives no such reading for this case |

**What the tool says**

- Extra income from the new asset for 2026-27
- Other non-cash charges for 2026-27
- Interest on other term loans for 2026-27
- Instalments of other term loans for 2026-27
- Existing EMIs (interest and principal) for 2026-27
- Extra income from the new asset for 2027-28
- Other non-cash charges for 2027-28
- Interest on other term loans for 2027-28
- Instalments of other term loans for 2027-28
- Existing EMIs (interest and principal) for 2027-28
- Extra income from the new asset for 2028-29
- Other non-cash charges for 2028-29
- Interest on other term loans for 2028-29
- Instalments of other term loans for 2028-29
- Existing EMIs (interest and principal) for 2028-29

<details><summary>The case's own working</summary>

> Annual principal repayment = ₹12,00,000 / 3 = ₹4,00,000. Interest = nil. Annual cash available = zero. Annual DSCR = 0 / 4,00,000 = 0 in all three years. Aggregate DSCR = 0 / 12,00,000 = 0. The denominator is positive, so division by zero is not involved. A zero numerator must produce a legitimate zero ratio.

</details>

<details><summary>The case as run</summary>

```json
{
  "tool": "dscr",
  "id": "dscr-edge-01",
  "title": "Zero operating profit",
  "aim": "Test whether zero cash generation produces a valid zero DSCR rather than infinity, NaN or a calculation error.",
  "input": {
    "proj": [
      {
        "fy": "2026-27",
        "pbdit": 0,
        "depreciation": 0,
        "interestOther": 0,
        "taxPct": 0
      },
      {
        "fy": "2027-28",
        "pbdit": 0,
        "depreciation": 0,
        "interestOther": 0,
        "taxPct": 0
      },
      {
        "fy": "2028-29",
        "pbdit": 0,
        "depreciation": 0,
        "interestOther": 0,
        "taxPct": 0
      }
    ],
    "loan": {
      "amount": 1200000,
      "ratePct": 0,
      "disbursed": "2026-07",
      "moratoriumMonths": 0,
      "instalments": 12,
      "frequency": "quarterly",
      "style": "equal-principal"
    },
    "def": {
      "interest": "term-loans",
      "leases": "no",
      "years": "repayment",
      "average": "totals"
    }
  },
  "expect": {
    "outcome": "answer",
    "readings": {
      "available": 0,
      "service": 1200000,
      "dscr.2026-27": 0,
      "dscr.2027-28": 0,
      "dscr.2028-29": 0,
      "average": 0,
      "lowest": 0,
      "lowestYear": "2026-27"
    },
    "working": "Annual principal repayment = ₹12,00,000 / 3 = ₹4,00,000. Interest = nil. Annual cash available = zero. Annual DSCR = 0 / 4,00,000 = 0 in all three years. Aggregate DSCR = 0 / 12,00,000 = 0. The denominator is positive, so division by zero is not involved. A zero numerator must produce a legitimate zero ratio."
  }
}
```

</details>

<a id="case-dscr-edge-02"></a>

## ⚠️ differs · `dscr-edge-02` · dscr: Operating loss during repayment

*Aim:* Check that negative cash available produces a negative DSCR and is not silently converted to zero or a positive figure.

The engine's outcome: **needs**.

**The case against the engine**

| | reading | the case says | the engine says | note |
|---|---|---|---|---|
| ⚠️ | What the tool does | answer | needs |  |
| ⚠️ | available `available` | 8,00,000 | — | the engine gives no such reading for this case |
| ⚠️ | service `service` | 12,00,000 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2026-27 `dscr.2026-27` | −0.25 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2027-28 `dscr.2027-28` | 0.75 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2028-29 `dscr.2028-29` | 1.50 | — | the engine gives no such reading for this case |
| ⚠️ | average `average` | 0.67 | — | the engine gives no such reading for this case |
| ⚠️ | lowest `lowest` | −0.25 | — | the engine gives no such reading for this case |
| ⚠️ | lowestYear `lowestYear` | 2026-27 | — | the engine gives no such reading for this case |

**What the tool says**

- Extra income from the new asset for 2026-27
- Other non-cash charges for 2026-27
- Interest on other term loans for 2026-27
- Instalments of other term loans for 2026-27
- Existing EMIs (interest and principal) for 2026-27
- Extra income from the new asset for 2027-28
- Other non-cash charges for 2027-28
- Interest on other term loans for 2027-28
- Instalments of other term loans for 2027-28
- Existing EMIs (interest and principal) for 2027-28
- Extra income from the new asset for 2028-29
- Other non-cash charges for 2028-29
- Interest on other term loans for 2028-29
- Instalments of other term loans for 2028-29
- Existing EMIs (interest and principal) for 2028-29

<details><summary>The case's own working</summary>

> Annual debt service = ₹4,00,000. Year 1 cash available = -₹1,00,000; DSCR = -1,00,000 / 4,00,000 = -0.25. Year 2 = 3,00,000 / 4,00,000 = 0.75. Year 3 = 6,00,000 / 4,00,000 = 1.50. Total available cash = -1,00,000 + 3,00,000 + 6,00,000 = ₹8,00,000. Total debt service = ₹12,00,000. Aggregate DSCR = 8,00,000 / 12,00,000 = 0.666667. A loss year must remain negative and must not be excluded from aggregate calculations.

</details>

<details><summary>The case as run</summary>

```json
{
  "tool": "dscr",
  "id": "dscr-edge-02",
  "title": "Operating loss during repayment",
  "aim": "Check that negative cash available produces a negative DSCR and is not silently converted to zero or a positive figure.",
  "input": {
    "proj": [
      {
        "fy": "2026-27",
        "pbdit": -100000,
        "depreciation": 0,
        "interestOther": 0,
        "taxPct": 0
      },
      {
        "fy": "2027-28",
        "pbdit": 300000,
        "depreciation": 0,
        "interestOther": 0,
        "taxPct": 0
      },
      {
        "fy": "2028-29",
        "pbdit": 600000,
        "depreciation": 0,
        "interestOther": 0,
        "taxPct": 0
      }
    ],
    "loan": {
      "amount": 1200000,
      "ratePct": 0,
      "disbursed": "2026-07",
      "moratoriumMonths": 0,
      "instalments": 12,
      "frequency": "quarterly",
      "style": "equal-principal"
    },
    "def": {
      "interest": "term-loans",
      "leases": "no",
      "years": "repayment",
      "average": "totals"
    }
  },
  "expect": {
    "outcome": "answer",
    "readings": {
      "available": 800000,
      "service": 1200000,
      "dscr.2026-27": -0.25,
      "dscr.2027-28": 0.75,
      "dscr.2028-29": 1.5,
      "average": 0.666667,
      "lowest": -0.25,
      "lowestYear": "2026-27"
    },
    "working": "Annual debt service = ₹4,00,000. Year 1 cash available = -₹1,00,000; DSCR = -1,00,000 / 4,00,000 = -0.25. Year 2 = 3,00,000 / 4,00,000 = 0.75. Year 3 = 6,00,000 / 4,00,000 = 1.50. Total available cash = -1,00,000 + 3,00,000 + 6,00,000 = ₹8,00,000. Total debt service = ₹12,00,000. Aggregate DSCR = 8,00,000 / 12,00,000 = 0.666667. A loss year must remain negative and must not be excluded from aggregate calculations."
  }
}
```

</details>

<a id="case-dscr-edge-03"></a>

## ⚠️ differs · `dscr-edge-03` · dscr: High interest rate and quarterly repayment

*Aim:* Test whether a very high interest rate is correctly reflected in quarterly equal-principal debt service.

The engine's outcome: **needs**.

**The case against the engine**

| | reading | the case says | the engine says | note |
|---|---|---|---|---|
| ⚠️ | What the tool does | answer | needs |  |
| ⚠️ | available `available` | 27,00,000 | — | the engine gives no such reading for this case |
| ⚠️ | service `service` | 18,50,000 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2026-27 `dscr.2026-27` | 1.67 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2027-28 `dscr.2027-28` | 1.67 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2028-29 `dscr.2028-29` | 1.67 | — | the engine gives no such reading for this case |
| ⚠️ | average `average` | 1.46 | — | the engine gives no such reading for this case |
| ⚠️ | lowest `lowest` | 1.67 | — | the engine gives no such reading for this case |
| ⚠️ | lowestYear `lowestYear` | 2026-27 | — | the engine gives no such reading for this case |

**What the tool says**

- Extra income from the new asset for 2026-27
- Other non-cash charges for 2026-27
- Interest on other term loans for 2026-27
- Instalments of other term loans for 2026-27
- Existing EMIs (interest and principal) for 2026-27
- Extra income from the new asset for 2027-28
- Other non-cash charges for 2027-28
- Interest on other term loans for 2027-28
- Instalments of other term loans for 2027-28
- Existing EMIs (interest and principal) for 2027-28
- Extra income from the new asset for 2028-29
- Other non-cash charges for 2028-29
- Interest on other term loans for 2028-29
- Instalments of other term loans for 2028-29
- Existing EMIs (interest and principal) for 2028-29

<details><summary>The case's own working</summary>

> Principal per quarterly instalment = ₹1,200,000 / 12 = ₹100,000. Quarterly interest rate = 36% / 4 = 9%. Opening balances for the twelve instalments are ₹12,00,000, ₹11,00,000, ₹10,00,000, ₹9,00,000, ₹8,00,000, ₹7,00,000, ₹6,00,000, ₹5,00,000, ₹4,00,000, ₹3,00,000, ₹2,00,000 and ₹1,00,000. Quarterly interest = ₹1,08,000, ₹99,000, ₹90,000, ₹81,000, ₹72,000, ₹63,000, ₹54,000, ₹45,000, ₹36,000, ₹27,000, ₹18,000 and ₹9,000. Year 1 interest = ₹3,78,000; year 2 = ₹1,98,000; year 3 = ₹18,000. Annual debt service = ₹4,00,000 principal plus the respective interest. Therefore service is ₹7,78,000, ₹5,98,000 and ₹4,18,000. Annual DSCRs are 9,00,000 / 7,78,000 = 1.156812, 9,00,000 / 5,98,000 = 1.505017 and 9,00,000 / 4,18,000 = 2.153110. Aggregate service = ₹17,94,000 and aggregate DSCR = ₹27,00,000 / ₹17,94,000 = 1.505017. The intended test is the interest computation and the changing annual debt-service denominator.

</details>

<details><summary>The case as run</summary>

```json
{
  "tool": "dscr",
  "id": "dscr-edge-03",
  "title": "High interest rate and quarterly repayment",
  "aim": "Test whether a very high interest rate is correctly reflected in quarterly equal-principal debt service.",
  "input": {
    "proj": [
      {
        "fy": "2026-27",
        "pbdit": 900000,
        "depreciation": 0,
        "interestOther": 0,
        "taxPct": 0
      },
      {
        "fy": "2027-28",
        "pbdit": 900000,
        "depreciation": 0,
        "interestOther": 0,
        "taxPct": 0
      },
      {
        "fy": "2028-29",
        "pbdit": 900000,
        "depreciation": 0,
        "interestOther": 0,
        "taxPct": 0
      }
    ],
    "loan": {
      "amount": 1200000,
      "ratePct": 36,
      "disbursed": "2026-07",
      "moratoriumMonths": 0,
      "instalments": 12,
      "frequency": "quarterly",
      "style": "equal-principal"
    },
    "def": {
      "interest": "term-loans",
      "leases": "no",
      "years": "repayment",
      "average": "totals"
    }
  },
  "expect": {
    "outcome": "answer",
    "readings": {
      "available": 2700000,
      "service": 1850000,
      "dscr.2026-27": 1.666667,
      "dscr.2027-28": 1.666667,
      "dscr.2028-29": 1.666667,
      "average": 1.459459,
      "lowest": 1.666667,
      "lowestYear": "2026-27"
    },
    "working": "Principal per quarterly instalment = ₹1,200,000 / 12 = ₹100,000. Quarterly interest rate = 36% / 4 = 9%. Opening balances for the twelve instalments are ₹12,00,000, ₹11,00,000, ₹10,00,000, ₹9,00,000, ₹8,00,000, ₹7,00,000, ₹6,00,000, ₹5,00,000, ₹4,00,000, ₹3,00,000, ₹2,00,000 and ₹1,00,000. Quarterly interest = ₹1,08,000, ₹99,000, ₹90,000, ₹81,000, ₹72,000, ₹63,000, ₹54,000, ₹45,000, ₹36,000, ₹27,000, ₹18,000 and ₹9,000. Year 1 interest = ₹3,78,000; year 2 = ₹1,98,000; year 3 = ₹18,000. Annual debt service = ₹4,00,000 principal plus the respective interest. Therefore service is ₹7,78,000, ₹5,98,000 and ₹4,18,000. Annual DSCRs are 9,00,000 / 7,78,000 = 1.156812, 9,00,000 / 5,98,000 = 1.505017 and 9,00,000 / 4,18,000 = 2.153110. Aggregate service = ₹17,94,000 and aggregate DSCR = ₹27,00,000 / ₹17,94,000 = 1.505017. The intended test is the interest computation and the changing annual debt-service denominator."
  }
}
```

</details>

<a id="case-dscr-edge-04"></a>

## ⚠️ differs · `dscr-edge-04` · dscr: Moratorium followed by repayment

*Aim:* Test allocation of interest during a moratorium and principal repayment across financial years.

The engine's outcome: **needs**.

**The case against the engine**

| | reading | the case says | the engine says | note |
|---|---|---|---|---|
| ⚠️ | What the tool does | answer | needs |  |
| ⚠️ | available `available` | 24,00,000 | — | the engine gives no such reading for this case |
| ⚠️ | service `service` | 12,00,000 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2026-27 `dscr.2026-27` | 0 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2027-28 `dscr.2027-28` | 2 | — | the engine gives no such reading for this case |
| ⚠️ | dscr.2028-29 `dscr.2028-29` | 4 | — | the engine gives no such reading for this case |
| ⚠️ | average `average` | 3 | — | the engine gives no such reading for this case |
| ⚠️ | lowest `lowest` | 2 | — | the engine gives no such reading for this case |
| ⚠️ | lowestYear `lowestYear` | 2027-28 | — | the engine gives no such reading for this case |

**What the tool says**

- Extra income from the new asset for 2026-27
- Other non-cash charges for 2026-27
- Interest on other term loans for 2026-27
- Instalments of other term loans for 2026-27
- Existing EMIs (interest and principal) for 2026-27
- Extra income from the new asset for 2027-28
- Other non-cash charges for 2027-28
- Interest on other term loans for 2027-28
- Instalments of other term loans for 2027-28
- Existing EMIs (interest and principal) for 2027-28
- Extra income from the new asset for 2028-29
- Other non-cash charges for 2028-29
- Interest on other term loans for 2028-29
- Instalments of other term loans for 2028-29
- Existing EMIs (interest and principal) for 2028-29

<details><summary>The case's own working</summary>

> The loan is drawn in July 2026. The twelve-month moratorium ends in June 2027. The twelve quarterly instalments follow the moratorium, starting in the repayment period. Principal per instalment = ₹12,00,000 / 12 = ₹1,00,000. The first four instalments fall in FY 2027-28, the next four in FY 2028-29 and the final four in FY 2029-30. Thus the projection period supplied does not cover the full repayment schedule. The intended test is whether the engine identifies the missing FY 2029-30 projection rather than silently truncating the loan's debt service. The expected outcome should therefore be reconsidered as needs: a projection for FY 2029-30.

</details>

<details><summary>The case as run</summary>

```json
{
  "tool": "dscr",
  "id": "dscr-edge-04",
  "title": "Moratorium followed by repayment",
  "aim": "Test allocation of interest during a moratorium and principal repayment across financial years.",
  "input": {
    "proj": [
      {
        "fy": "2026-27",
        "pbdit": 600000,
        "depreciation": 0,
        "interestOther": 0,
        "taxPct": 0
      },
      {
        "fy": "2027-28",
        "pbdit": 800000,
        "depreciation": 0,
        "interestOther": 0,
        "taxPct": 0
      },
      {
        "fy": "2028-29",
        "pbdit": 1000000,
        "depreciation": 0,
        "interestOther": 0,
        "taxPct": 0
      }
    ],
    "loan": {
      "amount": 1200000,
      "ratePct": 0,
      "disbursed": "2026-07",
      "moratoriumMonths": 12,
      "instalments": 12,
      "frequency": "quarterly",
      "style": "equal-principal",
      "holidayInterest": "paid"
    },
    "def": {
      "interest": "term-loans",
      "leases": "no",
      "years": "repayment",
      "average": "totals"
    }
  },
  "expect": {
    "outcome": "answer",
    "readings": {
      "available": 2400000,
      "service": 1200000,
      "dscr.2026-27": 0,
      "dscr.2027-28": 2,
      "dscr.2028-29": 4,
      "average": 3,
      "lowest": 2,
      "lowestYear": "2027-28"
    },
    "working": "The loan is drawn in July 2026. The twelve-month moratorium ends in June 2027. The twelve quarterly instalments follow the moratorium, starting in the repayment period. Principal per instalment = ₹12,00,000 / 12 = ₹1,00,000. The first four instalments fall in FY 2027-28, the next four in FY 2028-29 and the final four in FY 2029-30. Thus the projection period supplied does not cover the full repayment schedule. The intended test is whether the engine identifies the missing FY 2029-30 projection rather than silently truncating the loan's debt service. The expected outcome should therefore be reconsidered as needs: a projection for FY 2029-30."
  }
}
```

</details>

<a id="case-dscr-inconsistent-01"></a>

## ⚠️ differs · `dscr-inconsistent-01` · dscr: Negative sanctioned loan amount

*Aim:* Reject a negative loan principal instead of producing a mathematically meaningless repayment schedule.

The engine's outcome: **needs**.

**The case against the engine**

| | reading | the case says | the engine says | note |
|---|---|---|---|---|
| ✅ | What the tool does | needs | needs |  |
| ⚠️ | It asks for | valid positive loan amount | (not asked) |  |

**What the tool says**

- Loan amount, above zero
- Extra income from the new asset for 2026-27
- Other non-cash charges for 2026-27
- Interest on other borrowings (working capital) for 2026-27
- Interest on other term loans for 2026-27
- Instalments of other term loans for 2026-27
- Existing EMIs (interest and principal) for 2026-27
- Extra income from the new asset for 2027-28
- Other non-cash charges for 2027-28
- Interest on other borrowings (working capital) for 2027-28
- Interest on other term loans for 2027-28
- Instalments of other term loans for 2027-28
- Existing EMIs (interest and principal) for 2027-28
- Extra income from the new asset for 2028-29
- Other non-cash charges for 2028-29
- Interest on other borrowings (working capital) for 2028-29
- Interest on other term loans for 2028-29
- Instalments of other term loans for 2028-29
- Existing EMIs (interest and principal) for 2028-29

<details><summary>The case's own working</summary>

> A sanctioned loan amount is a principal obligation and cannot be negative. A value of -₹12,00,000 is not a valid loan facility. The engine should reject the input or request correction before calculating interest, principal repayment or DSCR. It must not convert the amount to its absolute value or generate negative debt service.

</details>

<details><summary>The case as run</summary>

```json
{
  "tool": "dscr",
  "id": "dscr-inconsistent-01",
  "title": "Negative sanctioned loan amount",
  "aim": "Reject a negative loan principal instead of producing a mathematically meaningless repayment schedule.",
  "input": {
    "proj": [
      {
        "fy": "2026-27",
        "pbdit": 600000,
        "depreciation": 0,
        "taxPct": 0
      },
      {
        "fy": "2027-28",
        "pbdit": 600000,
        "depreciation": 0,
        "taxPct": 0
      },
      {
        "fy": "2028-29",
        "pbdit": 600000,
        "depreciation": 0,
        "taxPct": 0
      }
    ],
    "loan": {
      "amount": -1200000,
      "ratePct": 10,
      "disbursed": "2026-07",
      "moratoriumMonths": 0,
      "instalments": 12,
      "frequency": "quarterly",
      "style": "equal-principal"
    }
  },
  "expect": {
    "outcome": "needs",
    "needs": [
      "valid positive loan amount"
    ],
    "working": "A sanctioned loan amount is a principal obligation and cannot be negative. A value of -₹12,00,000 is not a valid loan facility. The engine should reject the input or request correction before calculating interest, principal repayment or DSCR. It must not convert the amount to its absolute value or generate negative debt service."
  }
}
```

</details>

<a id="case-dscr-inconsistent-02"></a>

## ⚠️ differs · `dscr-inconsistent-02` · dscr: Zero repayment instalments

*Aim:* Reject a positive loan with zero instalments when the repayment style requires amortisation.

The engine's outcome: **needs**.

**The case against the engine**

| | reading | the case says | the engine says | note |
|---|---|---|---|---|
| ✅ | What the tool does | needs | needs |  |
| ⚠️ | It asks for | positive number of repayment instalments | (not asked) |  |

**What the tool says**

- Number of instalments, a whole number, one or more
- Extra income from the new asset for 2026-27
- Other non-cash charges for 2026-27
- Interest on other borrowings (working capital) for 2026-27
- Interest on other term loans for 2026-27
- Instalments of other term loans for 2026-27
- Existing EMIs (interest and principal) for 2026-27
- Extra income from the new asset for 2027-28
- Other non-cash charges for 2027-28
- Interest on other borrowings (working capital) for 2027-28
- Interest on other term loans for 2027-28
- Instalments of other term loans for 2027-28
- Existing EMIs (interest and principal) for 2027-28

<details><summary>The case's own working</summary>

> The principal is ₹10,00,000 and the repayment style is EMI. An EMI loan requires a positive number of repayment instalments. Zero instalments makes the repayment period undefined and prevents calculation of a periodic instalment, interest allocation and debt service. The engine should request a valid repayment tenure rather than return a zero DSCR, infinity or an arbitrary answer.

</details>

<details><summary>The case as run</summary>

```json
{
  "tool": "dscr",
  "id": "dscr-inconsistent-02",
  "title": "Zero repayment instalments",
  "aim": "Reject a positive loan with zero instalments when the repayment style requires amortisation.",
  "input": {
    "proj": [
      {
        "fy": "2026-27",
        "pbdit": 600000,
        "depreciation": 0,
        "taxPct": 0
      },
      {
        "fy": "2027-28",
        "pbdit": 600000,
        "depreciation": 0,
        "taxPct": 0
      }
    ],
    "loan": {
      "amount": 1000000,
      "ratePct": 10,
      "disbursed": "2026-07",
      "moratoriumMonths": 0,
      "instalments": 0,
      "frequency": "monthly",
      "style": "emi"
    }
  },
  "expect": {
    "outcome": "needs",
    "needs": [
      "positive number of repayment instalments"
    ],
    "working": "The principal is ₹10,00,000 and the repayment style is EMI. An EMI loan requires a positive number of repayment instalments. Zero instalments makes the repayment period undefined and prevents calculation of a periodic instalment, interest allocation and debt service. The engine should request a valid repayment tenure rather than return a zero DSCR, infinity or an arbitrary answer."
  }
}
```

</details>

<a id="case-dscr-inconsistent-03"></a>

## ⚠️ differs · `dscr-inconsistent-03` · dscr: Projection period shorter than loan repayment period

*Aim:* Ensure the engine asks for missing financial-year projections rather than reporting a misleading aggregate DSCR.

The engine's outcome: **needs**.

**The case against the engine**

| | reading | the case says | the engine says | note |
|---|---|---|---|---|
| ✅ | What the tool does | needs | needs |  |
| ⚠️ | It asks for | projections for FY 2027-28 and FY 2028-29 | (not asked) |  |

**What the tool says**

- Extra income from the new asset for 2026-27
- Other non-cash charges for 2026-27
- Interest on other borrowings (working capital) for 2026-27
- Interest on other term loans for 2026-27
- Instalments of other term loans for 2026-27
- Existing EMIs (interest and principal) for 2026-27

<details><summary>The case's own working</summary>

> Twelve quarterly instalments span three financial years when the loan is disbursed in July 2026. Principal repayment is ₹1,00,000 per quarter and ₹4,00,000 per financial year. The supplied projection covers only FY 2026-27. The loan still has eight instalments and ₹8,00,000 of principal repayment after that year. Reporting a DSCR based only on the first year would omit two-thirds of the scheduled principal. The engine must request projections for FY 2027-28 and FY 2028-29 before reporting the full repayment-period DSCR.

</details>

<details><summary>The case as run</summary>

```json
{
  "tool": "dscr",
  "id": "dscr-inconsistent-03",
  "title": "Projection period shorter than loan repayment period",
  "aim": "Ensure the engine asks for missing financial-year projections rather than reporting a misleading aggregate DSCR.",
  "input": {
    "proj": [
      {
        "fy": "2026-27",
        "pbdit": 600000,
        "depreciation": 0,
        "taxPct": 0
      }
    ],
    "loan": {
      "amount": 1200000,
      "ratePct": 0,
      "disbursed": "2026-07",
      "moratoriumMonths": 0,
      "instalments": 12,
      "frequency": "quarterly",
      "style": "equal-principal"
    }
  },
  "expect": {
    "outcome": "needs",
    "needs": [
      "projections for FY 2027-28 and FY 2028-29"
    ],
    "working": "Twelve quarterly instalments span three financial years when the loan is disbursed in July 2026. Principal repayment is ₹1,00,000 per quarter and ₹4,00,000 per financial year. The supplied projection covers only FY 2026-27. The loan still has eight instalments and ₹8,00,000 of principal repayment after that year. Reporting a DSCR based only on the first year would omit two-thirds of the scheduled principal. The engine must request projections for FY 2027-28 and FY 2028-29 before reporting the full repayment-period DSCR."
  }
}
```

</details>

## For the reviewer (ChatGPT or Rahul)

For each case marked ⚠️ or ❌: say who is right, the engine or the case, with the working and the rule (RBI, the Income-tax Act, a scheme's guidelines). Where the case was wrong, give the corrected expectation. Where the engine looks wrong, say what it should do, in one line. Then propose the next cases: the edges these results suggest are weakest. Return new cases in the same JSON shape as `cases/PROMPT.md`.
