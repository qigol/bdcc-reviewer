# Source notes — Development Strategies
## Source
- File: Tilley_SysAnalDes_13e_PPT_Ch10.pdf | Tilley, Systems Analysis and Design 13e, Chapter 10: Development Strategies | Slides: 33 (text extracted to c10.txt)

## Concept inventory (lecture order)
1. Chapter objectives (nine) — slides 2-3
2. Traditional development: compatibility with existing hardware and legacy systems; web features are supplementary; three paths (in-house development, purchase an off-the-shelf package with possible modification, engage external consultants) — slide 4
3. Traditional scalability and security: scalability limited by network constraints; many apps need substantial desktop power; security less complex than web — slide 5
4. Web-based development: Internet-based framework, the web as the platform, easily scalable, runs on multiple hardware; used for CRM, order processing, materials management — slide 6
5. Web-based continued: SaaS limits in-house involvement; vendor installs, configures, maintains; middleware to talk to existing software and legacy systems; more complex security issues — slide 7
6. Traditional or web-centric choice; two web environments (Microsoft .NET, MERN stack); trend toward web architecture; legacy applications keep firms on traditional systems — slide 8
7. Evolving trends: AI and ML (automated decision making, predictive analysis, enriched user experience; autonomous vehicles, smart cities, health diagnostics) — slide 9
8. Cloud computing (services over the Internet, pay only for what you consume); IoT (devices with sensors, software, connectivity; distributed, context-aware systems) — slide 10
9. Mobile devices (smartphones, tablets; screen size, OS diversity, hardware specs; mobile app development a key focus) — slide 11
10. Web 2.0 (second generation; collaborate, interact, share; social media, blogs, wikis, user-generated content) and Web 3.0 (more intelligent, efficient; data interconnected for humans and machines) — slide 12
11. Make or buy (build or buy) decision; software vendor; value-added reseller (VAR); horizontal application; vertical application — slide 13
12. Figure 10-1: develop in-house or purchase and customize a package — slide 14
13. Reasons to develop in-house (4) — slide 15
14. Reasons to purchase a package (5) — slide 16
15. Three ways to customize a package; benefits diminish with heavy customization; future support and maintenance issue — slide 17
16. User applications; user-friendly interfaces (screens, commands, controls, features); service desk (support, training, guidance) — slide 18
17. Knowledge Check 10-1: why in-house development — slides 19-20
18. Outsourcing definition; renting software (SaaS); business process outsourcing (BPO) — slide 21
19. Global outsourcing growth; KPO and LPO; work from home (WFH) — slide 22
20. Fee models: fixed fee, subscription, usage (transaction) — slide 23
21. Outsourcing issues and concerns (seven bullets) — slides 24-25
22. Offshoring (offshore outsourcing, global outsourcing); cost motive; risks; reshoring (onshoring) — slide 26
23. SaaS and digital process management (DPM); SaaS advantages (3) — slide 27
24. SaaS shortcomings (3); Microsoft 365 — slide 28; Figure 10-4 — slide 29
25. Knowledge Check 10-2: what is outsourcing — slides 30-31
26. Data management and analytics — slide 32
27. Selecting a development strategy; evaluation and selection team — slide 33
28. Financial analysis tools: payback analysis, ROI, NPV — slide 34
29. Cost-benefit checklist (seven steps) — slide 35
30. Software acquisition definition; four challenges (costs, control, expertise, time to market) — slide 36
31. Requirements analysis first; RFP / RFQ; evaluation model — slide 37
32. Table 10-3 unweighted evaluation model — slide 38
33. Identify potential vendors; research sources; VRA and TPRM — slide 39; Figure 10-5 Microsoft Communities — slide 40
34. Evaluate alternatives: existing users, test, benchmark; benchmarking definition — slide 41
35. TCO spreadsheet with charts; user support; supplemental maintenance agreement — slide 42
36. Acquisition recommendation report contents; oral presentation — slide 43
37. Knowledge Check 10-3: evaluation and selection team objective — slides 44-45
38. Self assessment; summary — slides 46-48

## Formulas (verbatim, as TeX)
- None printed. Table 10-3 implies the unweighted model: `T_v = \sum_c s_{v,c}` (each rating 1 to 10, every category weighted equally) — slide 38.

## Worked examples (exact numbers)
- Table 10-3, unweighted evaluation model for a network project — slide 38 — categories Price, Completion Date, Layout/Design, References; Vendor A 6, 2, 8, 10 → 26 (most points); Vendor B 5, 5, 8, 6 → 24; Vendor C 9, 8, 5, 3 → 25 (→ eval-total-a, eval-total-b, eval-total-c).

## Conventions & ambiguities
- The slides give one sentence for RFP and RFQ together ("a formal invitation for vendors to submit their proposals"). The module keeps that shared sentence and adds the usual textbook distinction (RFP asks vendors to propose a solution; RFQ asks for prices on a product the firm already knows it wants), flagged as beyond the slides.
- VRA and TPRM share one sentence on the slides. The module gives each a short definition that keeps the slide's focus (security, compliance, financial stability, reputation): VRA is the check of one potential vendor, TPRM the ongoing program for all outside parties.
- KPO and LPO are only named on the slides. Their definitions (expert knowledge work; legal work) are beyond the slides.
- MERN stack is only named. Its letters (MongoDB, Express, React, Node.js) are beyond the slides.
- AI and ML share one bullet. The module separates them minimally (AI: systems that make automated decisions; ML: systems that learn patterns from data to predict), flagged as beyond.
- Software acquisition step order: the slides present requirements analysis with RFP/RFQ and the evaluation model first, then "the next step" identifying vendors, then evaluating, then TCO and support, then the recommendation report. The order item follows that slide order.
- The evaluation process sub-steps (existing users, test, benchmark) are listed in that order on the slide and are taught in that order.
- The three traditional paths and the reason lists are not ordered; they are tested with multi and sorters, not order.
- The slides say "service desk"; the shared glossary id is `help-desk` (term Help desk, aka service desk).
- Table labels use hyphens in widget ids (Completion-date, Layout-design) because Matrix labels cannot contain spaces or slashes.
- Spelling only: slide 13 prints "horizonal application" (the module spells it "horizontal"); slide 39 prints "Organization's can" for "Organizations can". No content is affected, so no errata callout is shown.

## Errata
- None.

## Beyond the slides
- KPO, LPO, MERN letters, AI/ML split, RFP/RFQ distinction, VRA/TPRM split (see Conventions).
- Plain-language example scenarios for each trend, fee model and application type; the fictional Philippine distributor Bayanihan Foods in Application, with its own bid scores (dataset `bayanihanbids`).

## Skill map
- trad-web: traditional vs web-based development, legacy systems, scalability, three paths, middleware, SaaS, .NET, MERN
- trends: AI, ML, cloud computing, IoT, mobile devices, Web 2.0, Web 3.0
- in-house: make or buy, software vendor, VAR, horizontal/vertical applications, reasons to build vs buy, customizing a package, user applications, help desk
- outsourcing: outsourcing, BPO, KPO, LPO, WFH, fee models, outsourcing concerns
- offshoring: offshoring, risks, reshoring
- saas: DPM, SaaS advantages and shortcomings, Microsoft 365, data management and analytics
- selection: evaluation and selection team, payback analysis, ROI, NPV, cost-benefit checklist
- acquisition: software acquisition, RFP, RFQ, evaluation model, unweighted model, VRA, TPRM, benchmarking, TCO, supplemental maintenance agreement, acquisition recommendation report
