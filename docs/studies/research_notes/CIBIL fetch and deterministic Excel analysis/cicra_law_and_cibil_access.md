# Statutory & Regulatory Analysis: Fetching CIBIL Reports in India

*Prepared 12-12-2026. Tags: `[READ]` (read directly from primary page/PDF), `[SEARCH]` (search summary where a host gated bot access), `[REPO]` (verified inside `Finance_tools`).*

## 1. The Controlling Statute: CICRA, 2005 & CIC Rules/Regulations, 2006
- **Only four RBI-licensed Credit Information Companies (CICs) exist in India (`[READ]` `decentro.tech`, `crifhighmark.com`, `rbi.org.in`):** TransUnion CIBIL, Experian, Equifax, and CRIF High Mark, governed by the **Credit Information Companies (Regulation) Act, 2005 (CICRA)**, the **CIC Rules, 2006**, and the **CIC Regulations, 2006** (`[READ]` `rbi_cic_2025` paras. 9–12).
- **Strict prohibition on unauthorized sharing (`[READ]` `rbi_cic_2025` para. 14(4)(vi)):** Sharing of credit information received under CICRA by a Specified User with any other person violates **Section 17(4) of CICRA** and **Regulation 9 of CIC Regulations, 2006**.
- **Master Directions Consolidated on July 01, 2026 (`[READ]` [RBI CIC Directions, 2025](https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12926)):** Every legal avenue to "fetch" CIBIL reports programmatically falls into one of three statutory buckets—each carrying explicit gatekeeping.

## 2. Pathway A — Becoming a "Specified User" (`para. 14(3)–(4)`)
Under CICRA s. 2(1)(l) and Regulation 3(j) of the CIC Regulations (read with RBI's eligibility guidelines incorporated verbatim in **para. 14(3) & 14(4)** of the 2025 Directions), non-bank/non-NBFC entities seeking **Specified User (SU)** membership must satisfy **every** condition below (`[READ]`):
1. **Legal form:** Must be a **company incorporated in India** or a Statutory Corporation (`para. 14(3)(i)`). *(Blocks Rahul's sole proprietorship per `D-BIZ-48` (`[REPO]`).)*
2. **Net worth floor:** Not less than **₹2 crore** (`₹2,00,00,000`) per the latest audited balance sheet, maintained continuously (`para. 14(3)(v)(a)`).
3. **Shareholding cap:** Must be **well-diversified** — promoter group shareholding `≤ 26%` and non-promoter shareholding `≤ 10%` of paid-up equity (with a 5-year dilution path), owned and controlled by resident Indian citizens (`para. 14(3)(v)(b)–(c)` & `14(4)(iii)–(iv)`).
4. **Experience:** **Not less than 3 years of experience** running the business/activity of processing information for the support or benefit of credit institutions (`para. 14(3)(v)(d)`).
5. **Half-yearly CISA Information Systems (IS) Audit:** Mandatory IS audit by a **CISA-certified auditor every 6 months**, submitted to CICs and shared with RBI's supervisory team (`para. 14(4)(vi)(b)(ii)`).
6. **India Residency & 6-Month Retention Cap:** Must process and store CI data **exclusively in India** and delete stored credit information after **6 months** or fulfilment of purpose, whichever is earlier (`para. 14(4)(vi)(b)(iii)–(iv)`).
7. **Soft-enquiry-only & zero onward sharing (`para. 14(4)(v)–(vi)`).**

**Verdict on Pathway A:** **Legally impossible** for a solo-founder bootstrapped firm (`D-BIZ-48`) without `₹2 Cr` net worth, diluted `<26%` promoter equity, and a 3-year institutional track record.

## 3. Pathway B — Consent-Based Third-Party Representative (`para. 24`)
**Para. 24** (*"Sharing of credit information with third party entities"*) permits a CIC to enter a bilateral agreement with a **non-SU entity** acting as *"an authorized representative of the individual"* to pull that individual's CIR based on prior written/electronic permanent verifiable consent (`[READ]` `rbi_cic_2025` para. 24(1)–(4)):
- **Commercial due diligence (`para. 24(1)`):** Before onboarding, the CIC must evaluate management character, financial soundness, technology/managerial resources, governance, internal controls, and business continuity.
- **Purpose & anti-resale lock (`para. 24(2)(i),(iii)`):** Cannot sell, resell, pass on, or obtain CIRs outside the exact consented individual purpose. Pulling a borrower's report for a third-party lender/DSA without lender-SU credentials sits in a fragile grey zone unless structured purely as the individual's own self-pull agent.
- **Mandatory Annual CISA IS Audit (`para. 24(3)(i)–(iii)`):** Agreement *must* require a **CISA-certified auditor** to conduct an IS audit **annually (or earlier)** examining adherence to CICRA ss. 19, 20, 22 and CIC Rules 18(b), 23, 28, 29 — with reports submitted to the CIC Board **and shared with RBI's supervisory team**. Adverse findings can trigger immediate contract termination (`para. 24(4)`).
- **Mandatory India Storage & Processing + 6-Month Deletion (`para. 24(2)(ii),(vi)`):** Raw credit information **"shall be processed and stored in India and not transferred outside India"** and deleted within 6 months, consent withdrawal, or purpose completion. *(Kills pure Cloudflare D1/R2/Worker storage, which offers no India residency — `[REPO]` earlier study.)*

## 4. Pathway C — Borrower Self-Pull (`FFCR`, `para. 21(7)`) + On-Device Analysis
Under **para. 21(7)** of the RBI CIC Directions 2025 (`[READ]`):
- Every CIC **must** provide **one Free Full Credit Report (FFCR)** (including credit score 300–900) in electronic format **once every calendar year (Jan–Dec)** directly via a prominent homepage link after authenticating the individual.
- Crucially: *"The contents of the FFCR shall be the same as appearing in the most detailed version of the reports of the individual provided to CIs, including the credit score."* (`para. 21(7)(i)`).
- Borrowers, CAs, and DSAs also download paid `myCIBIL` Consumer CIR PDFs or bank-exported Member CIR PDFs.
- **Zero-server client-side processing (`D-BIZ-47`, `xlsx.ts`, `pdf-lines.ts`):** When the user uploads their downloaded PDF into a **100% browser-side** TypeScript parser and Excel generator, FinSight never fetches, transmits, stores, or custody-holds raw CIR data — triggering **zero Specified User license, zero CISA audit, zero CICRA s. 17(4) onward-sharing violation, and zero India server requirement** (since bytes stay physically on the user's device in India).

## 5. Weekly Data Cadence, Outsourcing & Privacy Conflicts
- **Weekly CIC updates (`para. 15(1)(i)–(iii)`, `[READ]`):** Lenders now submit full files monthly (last day -> by 5th) and **incremental updates 3 more times/month (9th, 16th, 23rd -> within 4 days)**, plus SMS/email alerts whenever DPD/default is reported (`rbi_cb_reporting_2025` para. 34(1)). Any offline Excel report quickly ages and **must stamp the exact `Report Date` and per-account `Date Reported`**.
- **RBI Outsourcing Rules (`[READ]` [Managing Risks in Outsourcing Directions, 2025](https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12925)):** Expressly classifies fintech firms doing *"data retrieval, data validation and verification"* for REs as outsourcing vendors (`para. 6`), imposing vendor risk audits, right-to-audit, and cloud data-localization controls whenever customer credit files cross vendor servers.
- **DPDP Act 2023 & FinSight Privacy Conflict (`[REPO]` `site/src/privacy.ts`, `D-BIZ-47`):** Fetching CIBIL reports **forces collecting PAN (`document_type: "PAN"`, `[READ]` `decentro_api.md`), DOB, mobile, and address**. Yet `site/src/privacy.ts` guarantees *"No tool asks for a PAN, GSTIN, Udyam or Aadhaar number"*, and `D-BIZ-47` (`docs/DECISIONS.md`) requires credit reports to be read on-device with name, PAN, and account numbers masked and the file never stored.
- **Trademark Rules (`[REPO]` `docs/TRADEMARKS.md`):** "CIBIL" is a TransUnion CIBIL trademark. Per rules 1, 5, 7, 10: never use "CIBIL" in domains, site names, search-ad bids, or "official/partner" wording; use nominative fair use (e.g., *"Credit Report (CIBIL format) to Excel Analyser"*) with the plain-text trademark notice.
