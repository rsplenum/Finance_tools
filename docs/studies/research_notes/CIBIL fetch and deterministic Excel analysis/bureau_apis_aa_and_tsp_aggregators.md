# Bureau APIs, Account Aggregator, ULI & TSP Aggregators Audit

*Prepared 12-12-2026. Tags: `[READ]` (primary documentation fetched directly), `[SEARCH]` (search summary where site uses Cloudflare challenge).*

## 1. TransUnion CIBIL Direct APIs (`cibil.com` / `transunioncibil.com`)
- **Bot Challenge Note:** Direct `curl` requests to `cibil.com` and `transunioncibil.com` hit a Cloudflare `"Attention Required!"` anti-bot screen (`[READ]` header). Per methodology guidelines, no bypass was attempted; technical endpoint names below are marked `[SEARCH]`.
- **Member Services & API Marketplace (`[SEARCH]`):** Production integration requires Key Account Manager coordination, organizational registration as an eligible CICRA member/Specified User or approved Consumer Connect partner, CSR certificate exchange, IP whitelisting, and UAT sign-off. Consumer Connect / Direct-to-Consumer (DTC) flows use endpoints such as `FullFillOffer`, `GetAuthenticationQuestions`, and `GetProductWebToken`.
- **Retail vs Enterprise Pricing (`[SEARCH]`):** Enterprise B2B pulls typically cost **₹30–₹60+ per hit** depending on volume commitments and bureau; retail one-off consumer pulls on portals cost **₹400–₹550+** outside the mandatory annual free FFCR (`[READ]` RBI `para. 21(7)`).
- **Screen-scraping `myCIBIL`:** Strictly non-viable legally and technically (violates ToU, CAPTCHA/OTP authentication, Information Technology Act s. 43/66 exposure, and session instability).

## 2. What TSP Aggregators Actually Enforce (`Decentro`, `Surepass`, `Sandbox`)
Fintech API aggregators provide developer-friendly JSON/PDF wrappers — **NOT a legal loophole around CICRA**:

| Provider | What the Page / Spec Actually States | Compliance Reality for FinSight |
|---|---|---|
| **Decentro (`[READ]` [docs.decentro.tech](https://docs.decentro.tech/reference/financial_api-generate-credit-report.md), [decentro.tech](https://decentro.tech/resources/credit-bureau-api))** | `POST /v2/financial_services/credit_bureau/credit_report/summary` requires `consent` (`boolean`), `consent_purpose` (>20 chars), `name`, `mobile`, `inquiry_purpose`, `document_type` (e.g. `PAN`), `document_id`, `date_of_birth`, `address`, `pincode`, optional `generate_pdf: true`. Connects primarily with **Equifax** (and others via enterprise agreements). | OpenAPI error enum explicitly includes **`error_unauthorized_provider: Provider Not Authorized For Company`** (`[READ]`). Calling production requires company approval per bureau provider and India local data compliance. |
| **Surepass (`[READ]` [surepass.io/cibil-credit-report-api/](https://surepass.io/cibil-credit-report-api/))** | Markets a Multi-Bureau Connector for TransUnion CIBIL, Experian, Equifax, and CRIF High Mark returning JSON & downloadable PDFs (`[SEARCH]`). | FAQ verbatim (`[READ]`): *"Does Surepass provide credit reports directly? **No.** Surepass does not provide credit reports. Surepass only provides technical CIBIL API integration support that enables businesses to connect with supported bureau workflows."* Not a license-bypass. |
| **Sandbox.co.in (`[READ]` `sandbox_pricing.html`)** | Transparent self-serve tax/KYC/GST/ITR API marketplace; **does not list consumer/commercial CIBIL bureau pulls** in its self-serve stack (`[READ]`). | Not a CIBIL pull path. |

**Key JSON Schema Takeaway (`[READ]` `decentro_api.md`):** Where a lender/authorized company *does* have API access, the bureau JSON already arrives cleanly typed — e.g., `retailAccountDetails[]` containing `accountNumber` (masked), `institution`, `accountType`, `ownershipType`, `balance`, `pastDueAmount`, `open`, `sanctionAmount`, `lastPaymentDate`, `dateReported`, `dateOpened`, `repaymentTenure`, `installmentAmount`, `termFrequency`, `accountStatus`, `history48Months[]` (`key`, `paymentStatus`, `suitFiledStatus`, `assetClassificationStatus`), `retailAccountsSummary`, `scoreDetails[]`, and `enquiries[]`. **API JSON eliminates PDF layout risk completely — but only for legally onboarded regulated/authorized entities.**

## 3. Account Aggregator (AA) Ecosystem (`Sahamati` & `ReBIT`)
- **Entity Gate (`[READ]` [sahamati.org.in](https://sahamati.org.in/financial-information-provider-fip/)):** Only entities registered and regulated by **RBI, SEBI, IRDAI, or PFRDA** can act as Financial Information Providers (FIPs) or Financial Information Users (FIUs). An unregulated SaaS cannot become an FIU.
- **FI Types on AA (`[READ]`/`[SEARCH]` Sahamati & ReBIT schemas):** Live AA FI types cover **Deposit accounts (banks/NBFC-D), Recurring/Term Deposits, GSTN (GSTR-1/3B), Mutual Funds/Equities/Bonds, Insurance, NPS/EPF**. **Credit Bureaus (CIBIL/Experian/Equifax/CRIF) are NOT Financial Information Providers on the AA network** (`[SEARCH]` / `[READ]` `sahamati_eco.html` licensee table lists Banks, NBFCs, HFCs, Stock Brokers, RIAs, AMCs, AD-II — zero CICs).

## 4. Unified Lending Interface (`ULI` / `RBIH`)
- **Scope (`[READ]` `rbihub.in`, `[SEARCH]` RBI/RBIH ULI releases):** ULI connects credit data providers (including CICs) to **Regulated Entities (REs)** — commercial banks, NBFCs, cooperative banks, RRBs — to pull consent-based credit + land + GST + AA packs during loan origination.
- **Verdict for FinSight:** Closed to non-regulated consumer SaaS or solo proprietorships.
