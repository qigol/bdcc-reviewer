# Source notes — Maintenance & Support
## Source
- File: Tilley_SysAnalDes_13e_PPT_Ch12.pdf | Tilley, Systems Analysis and Design 13e, Chapter 12 | Slides: about 55 (inventory below runs to slide 53)

## Concept inventory (lecture order)
1. Chapter objectives (nine) — slides 2-3
2. User support and training: over half of IT effort supports existing systems; training and support services; outsourcing complements the internal team — slide 4
3. Training programs: user training package (online help by email, resource websites, updated user guides, supplemental manuals); advanced training for power users; continuous learning — slide 5
4. Support services: help desk (service desk) as hub for problem reports, maintenance requests and new system requests; online support portals (around the clock, self-troubleshooting); community forums (immediate help, knowledge base of user experience) — slide 6
5. Managing outsourcing: quality and efficiency of vendor support; confidentiality and data security concerns; evaluate vendors on expertise, reliability, ability to meet requirements; monitor against agreed metrics; QA in outsourced services — slides 7-8
6. Maintenance tasks: maintenance expenses determine economic life; operational costs (supplies, equipment rental, software leases); maintenance activities change programs, procedures or documentation — slides 9-10 (Figure 12-2: operational costs constant, maintenance costs high at start and end of life)
7. Types of maintenance: corrective (fix errors), adaptive (new capabilities and enhancements), perfective (efficiency), preventative (reduce possibility of future failure); near end of life adaptive and corrective rise, perfective decreases — slide 11
8. Table 12-2 cost by type and system age — slide 12 (grid read from the slide image; see Conventions)
9. Maintenance operations management: team structure and roles, handling requests, priorities — slide 13
10. Maintenance team: system administrator, systems analyst, applications programmer, systems programmer, database programmer, programmer/analyst — slides 14-15
11. Roles and responsibilities: structure fits goals; collaboration; training — slide 16
12. Handling maintenance requests (Figure 12-4 flowchart) — slide 17
13. Prioritizing: impact analysis; stakeholder communication — slide 18
14. Maintenance process improvement: metrics and key process indicators (KPIs); analytical review; communication; tools (automation, predictive analytics, maintenance management systems); continuous improvement — slides 19-20
15. Knowledge Check 12-1: the four maintenance types — slides 21-22
16. Configuration management (CM, change control CC) — slide 23
17. Maintenance releases and the release methodology; advantages — slide 24
18. Version control; Git — slide 25
19. Baselines: functional, allocated, product — slide 26
20. System performance management: fault management, performance and workload management, capacity planning — slide 27
21. Fault management: monitor, log failures, diagnose, corrective action; software; prevention by monitoring — slide 28
22. Performance and workload measurement: response time, bandwidth, throughput, turnaround time — slide 29
23. Capacity planning; first step is a current model; what-if analysis — slide 30
24. QA strategies: QA in maintenance, QA in user support, continuous improvement — slide 31
25. Testing practices: maintenance testing, regression testing, performance testing (BlazeMeter figure) — slides 32-33
26. Feedback and improvement: collecting, analysis, implementing — slide 34
27. Knowledge Check 12-2: goal of system performance management — slides 35-36
28. Security updates: identify risks first, prioritize by impact; patch management; compliance and standards — slide 37
29. Security audits: audit procedures; vulnerability scanning; mitigation strategies — slide 38
30. Data protection: backup strategies; recovery time objectives (RTOs) and recovery point objectives (RPOs); compliance; access controls, encryption, privacy by design — slide 39
31. Documentation: standards; user manuals and guides; technical documentation — slide 40
32. Knowledge base: content management; access control and security — slide 41
33. Enhancing support through documentation: self-service support; integration with help desk; feedback loops — slide 42
34. Planning for retirement: retirement criteria (first step); retirement planning; stakeholder communication — slide 43
35. Data migration: planning, execution, validation; assessment phase; validation process — slide 44
36. Decommissioning: three steps; e-waste recycling partners; legal requirements; legal experts and compliance officers — slides 45-46
37. Transition to new systems: assessment; minimizing disruption; training users — slide 47
38. Archiving and documentation: identify materials, prepare (cleansing, format standardization, remove sensitive info), choose storage, maintain access (indexes, metadata), train staff; closing documentation and final reporting — slides 48-49
39. Knowledge Check 12-3 and self assessment — slides 50-53

## Formulas (verbatim, as TeX)
- None. Conceptual module; the Terms tab is a placeholder key-terms lookup.

## Worked examples (exact numbers)
- None numeric. Table 12-2 is qualitative and stored verbatim in `datasets/maintcosts.yaml`.

## Conventions & ambiguities
- **Table 12-2 grid.** The text extraction is scrambled; the grid was read from the rendered slide image:
  Corrective High / Low / Low / High; Adaptive (minor) None / Medium / Medium / Medium; Adaptive (major) None / None /
  Medium to High / Medium to High; Perfective Low / Low to Medium / Medium / Low; Preventative Low / Medium / Medium / Low
  (columns: immediately after implementation, early, middle, later operational life).
- **Bullet vs table.** The bullet says near the end of life adaptive and corrective expenses "increase rapidly" and
  perfective decreases. In the grid, adaptive is flat from middle to later life (Medium, Medium to High) and preventative
  also falls to Low. Quiz items about "near the end" use the bullet's wording (corrective and adaptive rise, perfective
  falls); table items are exact cell lookups only. No item asks whether adaptive rises from middle to later life, and
  preventative is never used as a "does not fall" distractor.
- **Adaptive vs perfective wording.** The slide body says adaptive "adds new capabilities and enhancements" and perfective
  "improves efficiency"; the Knowledge Check answer says adaptive "adjusts to environmental changes" and perfective
  "improves performance or functionality". Scenarios are written to be unambiguous under both: new feature or new
  requirement → adaptive; faster or more efficient → perfective; bug → corrective; avert a future failure → preventative.
  No scenario says "improve functionality".
- **KPIs.** The slide expands KPI as "key process indicators" (not the usual "key performance indicators"). The glossary
  keeps the slide's wording; cloze items also accept "key performance indicators".
- **Spelling.** The slide writes "Preventative"; "Preventive maintenance" is an aka.
- **Request flowchart (Figure 12-4).** Read from the image: user sends request to system administrator → justifiable?
  (no → advise) → immediate attention? (yes → assign) → under prescribed cost limit? (yes → assign) → systems review
  committee assesses and assigns priority or rejects → rejected? (no → assign) → system administrator assigns tasks and
  monitors the work → system administrator advises the systems review committee and affected users of status and outcome.
  The order item uses one stated branch (non-urgent, over the cost limit, approved).
- **Decommissioning steps.** The slide prints three steps (inventory, identify components and their data, securely erase or
  migrate sensitive data). E-waste handling follows on the next slide; the Parsons item keeps the three printed steps and
  adds disposal through a certified e-waste partner as a separate last line.
- **Archiving order.** Determine materials → prepare (cleansing, format standardization, remove sensitive information) →
  choose storage → maintain access → train staff, following the slide order ("Once identified…", "The next step…").
- **Response time vs turnaround time vs throughput.** Scenarios keep the slide's halves apart: an interactive request for
  system activity (clicking Save) until the response is delivered is response time; a submitted request for information
  (a report job) until it is completely fulfilled is turnaround time. Search clicks are avoided because a search is a
  request for information. The throughput scenario asks what a drop in transactions per minute describes, so response time
  (which also worsens under load) is not arguably right.
- **Data migration order.** Assess and plan → execute the transfer → validate source against target (slide 44 wording:
  "planning, execution, and validation"; the assessment phase comes before moving data).
- **Baseline order.** Functional (start of project) → allocated (end of design) → product (start of operation).

## Errata
- None.

## Beyond the slides
- Short definitions of recovery time objective (RTO), recovery point objective (RPO) and privacy by design: the slides
  name them without defining them. Marked with a `beyond` Callout in the security scene.
- The fictional Application case (a college enrollment system) and the plain-language scenarios in the quiz.

## Skill map
- user-support: user training package, power user, help desk, online support portal, community forum, outsourcing, QA
- maintenance-types: operational costs, maintenance activities, economic life, corrective, adaptive, perfective, preventative, Table 12-2
- maintenance-team: maintenance operations management, the six roles, systems review committee, impact analysis, KPIs, continuous improvement
- config-management: configuration management, maintenance release methodology, maintenance release, version control, Git, baselines
- performance-management: system performance management, fault management, response time, bandwidth, throughput, turnaround time, capacity planning, what-if analysis
- qa-testing: maintenance testing, regression testing, performance testing, feedback analysis
- security-protection: patch management, compliance, security audit, vulnerability scanning, backup strategy, RTO, RPO, privacy by design
- documentation: user manual, technical documentation, knowledge base, content management, access control, self-service support
- retirement-transition: retirement criteria, data migration, migration validation, decommissioning, e-waste, transition planning, archiving, closing documentation
