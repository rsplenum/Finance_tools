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
| None on the portal | poultry farm (layer, broiler), goat farming, restaurant, cafe, small hotel, kirana, medical store, photo studio, xerox, e-rickshaw, cloud kitchen. Rahul's NABARD schemes in `docs/inbox/nabard-models/` now cover dairy, poultry (layer, and a 100-bird desi broiler model) and goats; the shops and services need another public source |

## Samadhan reports, in Rahul's Google Drive

On 17-12-2026 Rahul agreed to keep the Samadhan reports in his private Google Drive, not here. The folder is "Arthaganit - PMEGP Samadhan model reports (private)". It holds 29 reports: 27 for SEO3's businesses, downloaded from the portal (ids from `catalogue.json`), and the two from Rahul's NABARD zip.

| SEO3 business | Samadhan report (catalogue id) |
|---|---|
| Dairy farm | Dairy Farm Cow (295), Dairy Farm Unit (Buffalo) (296), Milk Processing Plant (1000 ltr) (575), Paneer (725) |
| Flour mill | Flour Mill (365) |
| Oil mill | Groundnut Oil (403), Mustard Oil (1021) |
| Dal mill | Dal Mill (297) |
| Masala making | Spice Grinding Unit (857) |
| Bakery | Bread Making (164), Biscuit & Cookies (146) |
| Readymade garments | Readymade Garments (789) |
| Boutique | Boutique (159) |
| Beauty parlour | Beauty Parlour (135) |
| Gym | Health & Fitness Centre (429) |
| Fly ash bricks | Fly Ash Bricks (367) |
| Cement bricks | Hollow and Cement Concrete Bricks (434), Cement Block (224), Interlocking Bricks (445) |
| Mushroom farming | Mushroom Processing (601), Canned Mushroom (208) |
| Fabrication workshop | Aluminium Fabrication (43), Fabrication of Grills (358) |
| Furniture making | Wooden Furniture (966), Wrought Iron Furniture (969) |
| Cyber cafe, xerox and printing | Computer Business Center (265), Offset Printing Unit (624) |
| Not in SEO3 (from Rahul's zip) | Automobile Silencer, Tea Blending Unit |

The other 644 Samadhan reports stay on the portal; `catalogue.json` gives each one's link. A session reads a report for a case's shape and checks every figure against a dated public source before it goes into `engine/data/` (CLAUDE.md 13). Nothing from a report is copied onto the site.
