# PMEGP model project reports (read 17-12-2026)

Rahul, 17-12-2026: "download the schemes pdf from this url and save them in repo" (https://pmegp.msme.gov.in/Home/ProjectDetailList). To fetch again or add files, run `node --experimental-strip-types scripts/pmegp-models.ts --all-kvic`.

**What the portal lists:** 1,023 model projects. Each one's name, group, project cost and download address are in `catalogue.json`.

| Group | Reports | Kept here |
|---|---|---|
| KVIC profiles: agro and food processing, rural engineering, polymer and chemical, mineral, forest, service and textile, handmade paper | 314 | all, in `kvic/` as PDF |
| Coir Board profiles | 36 | all, in `kvic/`; the portal serves them as Word files under a .pdf name, so they are kept as `.docx` |
| "Samadhan Projects" | 673 | none: a private firm's reports (IID's Samadhan arm), kept out of this public repo for the same reason as the firms' reports of 05-12-2026 (`docs/inbox/model-project-reports.md`). `catalogue.json` gives each one's address |

Together that makes 320 files for 350 rows, because some rows share a file. Every PDF has text you can copy, so none needs reading as an image. The files total 17 MB.

**The catch for SEO3:** the KVIC profiles are old. 264 of the 288 PDFs were made in 2009, and 124 say "Project profile for Gramodyog Rojgar Yojana", the scheme PMEGP replaced in 2008. Their costs, prices and wages are from that time. They give the shape of a case: cost heads, shed size, machines, capacity and staff. They are not today's figures. A page that quoted them as current would mislead a borrower (CLAUDE.md 13: every value with its source and date). The Samadhan reports are recent: the flour mill's PDF was made in January 2020.

**Which of SEO3's first 30 businesses have a profile** (`docs/SEO-PLAN.md` T3):

| | Businesses |
|---|---|
| Government profile here | bakery (3 sizes), power atta chakki, masala (small, medium), fly ash bricks, natural mineral water, cyber cafe (2), tent house, furniture (steel, wooden, wrought iron, aluminium), aluminium fabrication, children's garments, cement products, dal and daliya, cattle and poultry feed |
| Samadhan report only | dairy farm (cow, buffalo), flour mill, dal mill, beauty parlour, boutique, health and fitness centre, mushroom, readymade garments, clay and cement bricks |
| None on the portal | poultry farm (layer, broiler), goat farming, restaurant, cafe, small hotel, kirana, medical store, photo studio, xerox, e-rickshaw, cloud kitchen. NABARD's model schemes cover dairy, poultry and goats; the shops and services need another public source |
