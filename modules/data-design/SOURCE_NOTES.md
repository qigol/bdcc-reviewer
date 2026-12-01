# Source notes — Data Design
## Source
- File: Tilley_SysAnalDes_13e_PPT_Ch08.pdf | Tilley, Systems Analysis and Design 13e, Chapter 8: Data Design | Slides: 49

## Concept inventory (lecture order)
1. Chapter objectives (nine) — slides 2-3
2. Data structure: a framework for organizing, storing and managing data; files or tables about people, places, things or events — slide 4
3. Mario and Danica example: Mario's two file-oriented systems (MECHANIC SYSTEM / MECHANIC file, JOB SYSTEM / JOB file); Danica's relational SHOP OPERATIONS SYSTEM linked by the common field Mechanic No — slides 5-7 (Figures 8-3, 8-4)
4. DBMS: tools, features and interfaces to add, update, manage, access and analyze data; ten advantages (scalability, economy of scale, enterprise-wide application, improved security, data independence, data redundancy, data concurrency, data sharing, data integrity, data searching) — slide 8
5. DBMS components: interfaces for users (predefined queries, switchboard commands), database administrators (DBMS management and support), related information systems — slide 9
6. Schema vs subschema; physical data repository (holds schema and subschemas, centralized or distributed, ODBC-compliant software) — slide 10
7. Web-based design: databases use languages unrelated to HTML; connect database to the Web; middleware; secure yet accessible; Figure 8-8 four-step request flow — slides 11-12
8. Knowledge check 8-1: what is a data structure — slides 13-14
9. Data design terms: entity, table (file), field (attribute), common field, record (tuple) — slide 15
10. Key fields: primary key, combination key (composite, concatenated, multivalued), surrogate key, unique key — slide 16
11. Super key, candidate key, alternate key, foreign key, secondary key — slide 17
12. Figure 8-9 STUDENT / ADVISOR / GRADE / COURSE key example — slide 18
13. Referential integrity; Access enforces it (Figure 8-10) — slide 19
14. ERD: entities, attributes, relationships; rectangles and diamonds, singular nouns and verbs — slides 20-21
15. 1:1 (Figure 8-12: office manager heads office, VIN assigned to vehicle, social security assigned to person, department head chairs department) — slide 22
16. 1:M (Figure 8-13: department employs employee, individual owns automobile, customer places order, faculty advisor advises student) — slide 23
17. M:N and associative entity (Figure 8-14: student enrolls in class → REGISTRATION; passenger reserves seat on flight → RESERVATION; order lists product → ORDER LINE) — slide 24
18. Cardinality and crow's foot notation (Figure 8-15: one and only one = 1; one or many = 1..*; zero, or one, or many = 0..*; zero, or one = 0..1) — slide 25
19. Library ERD in Visible Analyst, relationships described both ways — slide 26
20. Data normalization; table design; stages unnormalized → 1NF → 2NF → 3NF — slide 27
21. Standard notation format NAME (FIELD 1, FIELD 2, FIELD 3), primary key underlined; repeating group; unnormalized — slide 28
22. 1NF (no repeating group; expand the primary key with the repeating group's key); functional dependence; 2NF — slide 29
23. Figure 8-20 ORDER, PRODUCT, ORDER LINE in 2NF (ORDER LINE key = two foreign keys) — slide 30
24. 3NF: "the key, the whole key, and nothing but the key"; Figure 8-21 PRODUCT split into PRODUCT and SUPPLIER — slide 31
25. Knowledge check 8-2: converting to 1NF — slides 32-33
26. Codes: six characteristics (shorter, save storage, decrease entry and transmission time, reveal or conceal, reduce input errors, easier to remember) — slide 34
27. Code types: sequence, block sequence, alphabetic (category, abbreviation), significant digit, derivation, cipher, action — slides 35-36
28. Designing codes: seven guidelines — slide 37
29. Data warehouse, data mart (Figure 8-32) — slides 38-39
30. Data mining and six things it can offer — slide 40
31. Logical vs physical storage — slide 41
32. Data coding: ASCII, EBCDIC, binary, Unicode — slide 42
33. Storing dates: ISO YYYYMMDD (Y2K), absolute date — slide 43
34. Data control: built-in control and security; limit access; user ID and passwords; permissions and encryption; backups retained; recovery procedures — slide 44
35. Knowledge check 8-3: absolute date — slides 45-46
36. Self assessment and summary — slides 47-49

## Formulas (verbatim, as TeX)
- None. Conceptual module. Standard notation format: `\text{NAME}(\underline{\text{FIELD 1}}, \text{FIELD 2}, \text{FIELD 3})` — slide 28.
- Days between two absolute dates = one absolute date minus the other — slide 43 (no numbers given).

## Worked examples (exact numbers)
- Figure 8-3 (slide 6): MECHANIC file rows 12 Lear, Robert \$23.00; 17 Jones, Jim \$25.70; JOB file rows 198 TUNE 3.2 h 12/6/2024 mech 12 Lear, Robert \$23.00; 110 BRAKES 4.0 h 12/5/2024 mech 17 Jones, Jim **\$27.50**; 134 ALIGN 3.0 h 12/6/2024 mech 23 Smith, Stacy \$30.00. The pay rate of mechanic 17 differs between the two files (25.70 vs 27.50): used in the lesson as the redundancy error.
- Figure 8-4 (slide 7): SHOP OPERATIONS SYSTEM, MECHANIC (Mechanic No key, Name, Pay Rate, Hire Date, Status, Insurance) linked to JOB (Job No, Work Code, Hours, Date, Mechanic No).
- Figure 8-9 (slide 18): STUDENT (Student Number primary key, Student Name, Total Credits, GPA, Advisor Number foreign key); ADVISOR (Advisor Number primary key, Advisor Name, Office; secondary keys labelled); GRADE (Student Number + Course Number combination primary key, Grade); COURSE (Course Number primary key, Course Description labelled candidate key, Credit Hours). Common fields: Student Number, Advisor Number, Course Number.
- Figures 8-20/8-21 (slides 30-31): ORDER (ORDER, ORDER DATE: 86223 9-13-2024, 86390 9-14-2024, 86467 9-15-2024); PRODUCT (128 Steel widget A-602 Acme Yes; 304 Blue gadget A-602 Acme Yes; 633 Assembly J-995 Jones No; 684 Super gizmo C-876 Cabot Yes); ORDER LINE (86223/304/7, 86223/633/1, 86223/684/4, 86390/128/12, 86390/304/3, 86467/304/144). 3NF: PRODUCT (PRODUCT NUMBER, DESCRIPTION, SUPPLIER NUMBER) + SUPPLIER (SUPPLIER NUMBER, SUPPLIER NAME, ISO).
- No numeric computations. examples.yaml holds five glossary lookups for the placeholder workbench section (term-primary-key, term-foreign-key, term-first-normal-form, term-data-warehouse, term-cipher-code).

## Conventions & ambiguities
- Slide 8 lists "data redundancy" among DBMS **advantages**. Read as controlled or reduced redundancy (Figure 8-4 says the database design "avoids duplication"); the module teaches redundancy as the problem a DBMS reduces and never offers "data redundancy" as a DBMS advantage in a quiz.
- Slide 40 says "Marker basket analysis": a typo for market basket analysis. The module writes "market basket analysis".
- Slide 42: "Unicode uses two bytes per character" is kept as the slide states it.
- Slide 35 indents category codes and abbreviation codes under alphabetic codes; the module treats them as kinds of alphabetic code and never offers "alphabetic code" as a wrong answer when the answer is category or abbreviation code.
- Slide 16 lists "multivalued key" as another name for a combination key; kept as an alias (`aka`) as the slide says.
- A primary key is also a candidate key and a super key; a 3NF design is also in 1NF and 2NF. Quiz items ask for the *most specific* key or the *highest* normal form so exactly one option is right.
- Figure 8-9's "secondary keys" label points at the ADVISOR table's non-key fields (Advisor Name, Office); the image is low-resolution, so the module uses Advisor Name as the secondary-key example and avoids asking about Office.
- The unnormalized ORDER table and the 1NF table are not printed in the text; the module rebuilds them from the 2NF data of Figure 8-20 (joining ORDER, ORDER LINE and PRODUCT), which reproduces every value in Figures 8-20 and 8-21.
- The GRADE rows shown in the primary-keys scene are a readable subset of Figure 8-9's low-resolution GRADE table; STUDENT shows only Student Name and Advisor Number, the columns that are legible.
- Standard notation underlines the primary key; the module shows it with TeX `\underline{}`.

## Errata
- None. (The "Marker basket analysis" typo on slide 40 is handled under Conventions; the module simply writes market basket analysis.)

## Beyond the slides
- Plain examples for each code type (customer numbers in sign-up order, 100-199 blocks, department letters, airport and state abbreviations, a part number whose digit groups mean warehouse/aisle/bin, a derivation code from name and birth year, a cipher hiding cost on a price tag, D for delete as an action code). The slides give only definitions.
- ODBC glossed as a standard that lets software and databases exchange data; the slide only says the repository uses ODBC-compliant software.
- Absolute-date numbers used in practice items are made up (the slide gives no example).
- The Unicode "many scripts" reasoning in one quiz variant (the slide says only two bytes per character).
- Transfer scenarios in the quiz (library, clinic, enrollment, airline) and the email-as-unique-key example.

## Skill map
- data-concepts: data structure, file-oriented system, data redundancy, relational database, DBMS and its advantages, Mario and Danica
- dbms-components: DBA, user interfaces, related systems, schema, subschema, data repository, ODBC, middleware, web-based design flow
- data-terms: entity, table, field, common field, record
- key-fields: key field, primary, combination, surrogate, unique, super, candidate, alternate, foreign, secondary keys, referential integrity
- erd: ERD, relationship, 1:1, 1:M, M:N, associative entity, cardinality, crow's foot notation
- normalization: data normalization, table design, standard notation format, repeating group, unnormalized, 1NF, functional dependence, 2NF, 3NF
- codes: code characteristics, nine code types, code design guidelines
- data-storage: data warehouse, data mart, data mining, logical vs physical storage
- coding-dates-control: ASCII, EBCDIC, binary storage format, Unicode, ISO date format, absolute date, data control, recovery procedure
