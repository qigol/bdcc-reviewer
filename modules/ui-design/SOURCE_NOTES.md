# Source notes — User Interface Design
## Source
- File: Tilley_SysAnalDes_13e_PPT_Ch07.pdf | Tilley, Systems Analysis and Design 13e, Chapter 7 | 53 slides | Exam 2 (2026-12-03)

## Concept inventory (lecture order)
1. Chapter objectives (nine) — slides 2-3
2. User interface: two-way communication; key to usability (user satisfaction, support for business functions, system effectiveness); Apple pioneered the GUI; user-centered system — slide 4
3. Human-computer interaction; transparent user interface; HCI impacts productivity — slide 5
4. Seven habits of successful interface designers: understand the business, maximize graphical effectiveness, think like a user, use models and prototypes (storyboard, usability metrics), focus on usability, invite feedback, document everything — slides 6-9
5. Knowledge check 7-1: what is HCI — slides 10-11
6. Ten guidelines for UI design — slides 12-29:
   - Create an interface that is easy to learn and use (7 tips)
   - Enhance user productivity (groups like business operations, alphabetical/frequent-first menus, shortcuts, default values, duplicate value function, fast-find, natural language) — Figure 7-6 menu hierarchy resembles an FDD
   - Provide flexibility; provide users with help and feedback (help on demand, user-selected and context-sensitive help, return route, confirm deletion, Undo, highlight errors, hypertext links, messages at a logical place, alert to lengthy processing)
   - Create an attractive layout and design (colors, few special effects, hyperlinks, grouping, uncluttered, consistent titles and terms, Enter/Tab to confirm, red/yellow/green, no jargon)
   - Enhance the interface (opening screen as switchboard — Figure 7-8 TurboTax; command button; menu bars and toolbars; shortcut; dialog box; toggle button; list boxes; option/radio button; check boxes; calendar control)
   - Focus on data entry screens (form filling, restrict access, cancel, captions, field order, add/change/delete/view, match source document, input mask, ending stroke, no leading/trailing zeros, default values, list of acceptable values with meaningful errors, confirm accuracy)
   - Use validation rules: sequence, existence, data type, range, reasonableness, validity, combination checks; batch controls
   - Manage data effectively (enter and verify early, specific type, collect near source, enter once)
   - Reduce input volume (necessary data only, no retrievable/calculable data, automate repetitive entry, no constant data, use codes)
7. Source document and form design: GIGO; source document; good layout and logical field order; Figure 7-11 source document zones (heading, control, instruction, body, totals, authorization) — slides 30-31
8. Printed output: six questions before designing; report design (reduce paper, turnaround documents, readable, database report tools); design principles (report headers and footers, page headers and footers, repeating fields, consistent design); Figure 7-12 Employee Hours report with control break, group footer, report footer, page footer; types of reports (detail, exception, summary) — slides 32-36
9. Knowledge check 7-2: detail vs summary vs exception — slides 37-38
10. Technology issues: batch input, online input, source data automation (RFID tags, magnetic data strips, smartphones); output technology list; input/output technology linkage — slides 39-41
11. Control and security: input control (correct, complete, secure; traceable; source-document procedures); data security policies; records retention policy; audit trail; output control; output security; diskless workstation; I/O control via encryption, access control and authentication, data integrity and validation — slides 42-44
12. Emerging trends: responsive web design; prototyping (analysis, design, modeling, testing); low-fidelity (design prototyping) and high-fidelity (system prototyping); five benefits; five shortcomings; wearable computing (five influences) — slides 45-48
13. Knowledge check 7-3: three trends — slides 49-50; self assessment and summary — slides 51-53

## Formulas (verbatim, as TeX)
- None. Conceptual chapter.

## Worked examples (exact numbers)
- Figure 7-12 Employee Hours report (week ending 3/15/2024): store 8 subtotals 165.2 regular, 13.5 overtime, 178.7 total; store 17 subtotals 172.0, 19.4, 191.4; grand totals 337.2, 32.9, 370.1 — slide 35 (→ dataset `employeehours`; the rows add up to the printed subtotals and totals).
- The five `examples.yaml` entries only check the placeholder term lookup.

## Conventions & ambiguities
- The slides say "10 guidelines" without numbering them; the ten group headings on slides 12-29 are used as the ten guidelines, in slide order.
- "Use an option button, or a radio button": treated as one control (`option-button`, aka Radio button).
- Source document zones exist only as a figure with labels; the module teaches the six zone names and their top-to-bottom order as drawn (control zone beside the heading; totals zone at the lower right of the body).
- "Repeating fields" appears only as a report design feature with no definition, so it has no glossary entry; it is tested only as one of the four design features.
- Summary report: the main slide says "provides comprehensive data"; the knowledge-check answer says "displays only subtotals and totals". The glossary uses both.
- The slide lists "Data security policies and procedures protect data from loss or damage" without a term; it is mentioned in the security scene, not in the glossary.
- Shared MIS ids used: `audit-trail`, `encryption`, `prototyping`. Batch and online *input* use `batch-input` / `online-input`, not the shared `batch-processing` / `online-processing`, because this chapter talks about data entry, not processing.

## Errata
- None.

## Beyond the slides
- Short plain-language glosses where the slides name a term without defining it: graphical user interface (windows, icons, menus), context-sensitive help, check box / list box / calendar control behavior, turnaround document (a bill's return slip), control break and group footer (from Figure 7-12), encryption, wearable computing (smartwatches), audit trail ("so transactions can be traced"), batch controls examples (record count, sum of amounts).
- Example scenarios (registrar, payroll, health center, sari-sari store) are invented for practice.

## Skill map
- ui-hci: user interface, usability, GUI, user-centered system, HCI, transparent interface
- designer-habits: seven habits, storyboard, usability metrics
- ui-guidelines: ten guidelines and their tips, default value, context-sensitive help
- ui-controls: switchboard, command/toggle button, list box, option button, check box, calendar control, dialog box, form filling, input mask
- validation-rules: the eight rules
- input-design: GIGO, source document, zones, manage data and reduce input volume
- report-design: printed output questions, turnaround document, report types, headers/footers, control break, group footer
- io-technology: batch input, online input, source data automation, output technologies, I/O linkage
- io-security: input control, records retention, audit trail, output control and security, diskless workstation, encryption
- ui-trends: responsive web design, prototyping (low/high fidelity, benefits, shortcomings), wearable computing
