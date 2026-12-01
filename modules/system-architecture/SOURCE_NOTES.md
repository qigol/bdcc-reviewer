# Source notes — System Architecture
## Source
- File: Tilley_SysAnalDes_13e_PPT_Ch09.pdf | Tilley, Systems Analysis and Design 13e, Chapter 9: System Architecture | Exam: MIS Exam 2 (2026-12-03)

## Concept inventory (lecture order)
1. Chapter objectives (nine) — slides 2-3
2. System architecture: translates the logical design into a physical structure (hardware, software, data, network support, processing methods, security); hardware, software, data and network architecture — slide 4
3. Checklist: corporate organization and culture; enterprise resource planning (ERP); supply chain management (SCM) — slide 5
4. Checklist: scalability; node — slide 6
5. Checklist: web integration; web-centric architecture — slide 6
6. Checklist: legacy systems; processing options (online or batch); security — slide 7
7. Checklist: compliance; corporate portals — slide 8
8. Three functions of a business information system (processing logic, data storage and access, user interface); analyst decides where functions are carried out — slide 9 and Knowledge Check 9-1
9. Mainframe architecture: server, clients, data processing center, terminals at remote locations; centralized design (Figure 9-3) — slides 10-11
10. Personal computers: stand-alone PCs, leading to networks and client/server — slide 12
11. Network evolution: LAN (sharing data and hardware), WAN (long distances, connects LANs continents apart) — slides 12-13
12. Client/server architecture: client handles the user interface, server stores data and gives access; SOA — slides 14-15
13. Client's role: fat (thick) client, thin client, latency issue with thin clients — slide 16
14. Tiers: two-tier (UI on client, data on server, logic on either or split), three-tier (middle layer = application server) — slides 17-18
15. Middleware (between OS and applications; connects components in a federated system architecture); cost-benefit (best combination of features; move expensive mainframe apps to cheaper client platforms) — slides 19-20
16. Performance: response time rises sharply near capacity (knee of the curve); client contacts server only when necessary; DDBMS stores data in more than one location — slide 21
17. Internet-based architecture: distributed; shifting the interface from client to server lowers hardware cost and complexity — slide 24
18. Cloud computing (name from the cloud symbol; remote computers hosted by third parties; no compatibility issues; scaling on demand; may need more bandwidth); bandwidth — slide 25
19. Web 2.0 (second generation, collaborate and share); semantic web (semantics, not just syntax); wiki — slide 26
20. E-commerce: in-house (bigger initial investment, more flexibility; four benefits), packaged solutions, service providers / application service provider (ASP) and outsourcing — slides 27-28
21. Online processing: five characteristics; batch processing: five characteristics, efficient for repetitive tasks; retail POS example combining both (Figure 9-11) — slides 29-31; Knowledge Check 9-2
22. OSI model: seven layers, physical design standards for connectivity regardless of hardware — slide 34
23. Topologies: network topology, physical vs logical; hierarchical, bus, ring, star (switch), mesh (Figures 9-12 to 9-16) — slides 35-39
24. Network devices (integral hardware components for communication within and between networks): switch, router, gateway, proxy server (Figure 9-17); Knowledge Check 9-3 — slides 41-42, 48
25. Wireless: WLAN, IEEE 802.11, MIMO, 802.11be — slide 43
26. Wireless topologies: BSS (infrastructure mode), ESS; roaming (Figure 9-18) — slides 44-45
27. Trends: Wi-Fi Alliance (certifies Wi-Fi compatible products), Bluetooth, NFC — slide 46
28. Self assessment: impact of the Internet; two short-distance wireless technologies — slide 49

## Formulas (verbatim, as TeX)
- None. Conceptual module.

## Worked examples (exact numbers)
- None numeric. `examples.yaml` holds five term lookups for the placeholder Terms section (as in `global-leadership`).

## Conventions & ambiguities
- **Gateway.** The body text defines a gateway as the *connection* a router makes from a network to a larger network (the Internet); the objectives list gateways among "network devices". The module defines it as that connection and never asks whether a gateway is a device.
- **Online processing characteristics.** Two lists: the Processing Methods slide (real-time data processing, high availability and reliability, concurrent user support, quick response time, dynamic interaction) and the Knowledge Check answer (processes transactions completely when and where they occur, users interact directly, random data access, available whenever needed). Both are slide content; sorters use the first list and quiz items accept both.
- **Latency** is stated under the *thin* client (all or most logic on the server), not the fat client.
- The Client/Server middleware and cost-benefit slides (6 and 7 of 8) repeat the same text; slide 7 adds "transfer expensive mainframe applications to less expensive client platforms".
- **Mesh** redundancy (alternate data paths, expensive to install and maintain) and **BSS vs ESS** roaming (seamless move between ESS areas; out of BSS coverage loses contact) come from figure captions; used as slide content.
- No ranges for Bluetooth were given ("very popular for short-distance wireless communication"); NFC "within a few centimeters" is the only distance stated. The module does not add numbers.
- The seven OSI layers are not named on the slides; the module only says "seven layers" and does not ask for their names or order.
- **Hierarchical network**: slide says "departmental servers control lower levels of processing and network devices"; the figure caption says "a server that controls the network". Both used.
- The slides call 802.11be "the latest amendment" of 802.11; the module keeps that wording.
- The retail example: online system retrieves the item, updates quantity in stock, produces a sales record at the POS terminal; a batch program produces a daily sales report and updates the accounting system. Used for the online-vs-batch order item.
- Text from the slides is in cp1252 with bullet glyphs; all module text is retyped.

## Errata
- None. Grammar slips on the slides ("In-house solutions ... provides", "a system that operate") are paraphrased, not quoted.

## Beyond the slides
- Plain-language examples (a Philippine school, a café chain, a bank) for sorters and scenario questions; the fictional application company "Kape Lokal". No technical facts beyond the slides are taught.

## Skill map
- arch-checklist: system/hardware/software/data/network architecture; corporate organization and culture, ERP, SCM, scalability, node, web-centric, legacy systems, processing options, security, compliance, corporate portals
- evolution: three functions; server, client, mainframe architecture, data processing center, terminals, stand-alone PCs, LAN, WAN
- client-server: client/server architecture, SOA, fat/thin client, two/three tier, application server, middleware, federated system, cost-benefit, knee of the curve, DDBMS
- internet-ecommerce: Internet-based architecture, cloud computing, bandwidth, Web 2.0, semantic web, wiki, in-house, packaged, ASP, outsourcing
- processing-methods: online vs batch characteristics, retail example
- network-topologies: OSI model, network/physical/logical topology, hierarchical, bus, ring, star, switch, mesh
- network-devices: switch, router, gateway, proxy server
- wireless: WLAN, IEEE 802.11, MIMO, 802.11be, BSS, ESS, Wi-Fi Alliance, Bluetooth, NFC
