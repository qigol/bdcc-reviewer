# Source notes — Jupyter on AWS: EC2, SSH, Security Groups and Costs

## Source
- File: Jupyter-on-AWS.pdf | Sessions: not printed on the deck | Date: not printed | Pages: 47 (one slide per page)
- Text extracted with `pdftotext -layout`. Slides 8, 9, 10, 11, 12, 13, 39, 40 and 41 were rendered and viewed.
- **No slide image is copied into the module.** Slide 39 shows part of a security-group ID, and other console screens
  show account-specific identifiers. All console screens are rebuilt as Tree / Matrix / Readout widgets instead.
- Every IP address in the module is an RFC 5737 documentation address (192.0.2.x, 198.51.100.x, 203.0.113.x). The private
  address 172.31.20.5 is a generic VPC placeholder. DNS names are built from those (`ec2-192-0-2-10.compute-1.amazonaws.com`)
  or written `<public-dns>`. No account ID, key, instance ID, bucket, IP or DNS name from the slides is used.

## Concept inventory (lecture order)
1. The five-step flow: Launch EC2 instance → Install software → Run JupyterLab → Make port publicly accessible → Visit JupyterLab — slides 2–3
2. AWS console, EC2 console, Instances, Launch instances — slides 4–6
3. Name, AMI: Ubuntu, Ubuntu 26.04 LTS — slide 7
4. Instance type t2.xlarge (console card: Family t2, 4 vCPU, 16 GiB memory, On-Demand Linux 0.1856 USD per hour) and "Create new key pair" — slide 8
5. Key pair name (e.g. bdcc), Create key pair, save the file — slide 9
6. Configure storage: 100 GiB (screenshot shows gp3, 3000 IOPS, root volume) — slide 10
7. Launch instance, View all instances, wait for Instance state Running — slides 11–13
8. Access via web console: select instance → Connect → Connect (EC2 Instance Connect) — slides 14–16
9. Access via SSH: an SSH client is needed; Windows: PuTTY; Linux/Mac have one; for Jojie upload the PEM — slide 18
10. Instance ID → copy Public IPv4 DNS — slides 19–20
11. PuTTY: Connection > SSH > Auth, Browse for the key; Session: Host Name = public DNS; Open; Yes to the alert — slides 21–22
12. Linux/Mac: `chmod 600 my_key.pem`, `ssh -i my_key.pem ubuntu@instance.dns`, answer yes — slide 23
13. Software list: JupyterLab, conda, Apache Spark, JRE, PySpark, Jupyter-collaboration — slide 24
14. Conda installation: curl key | gpg --dearmor; sudo install keyring; gpg fingerprint check; echo deb line | sudo tee; apt update; apt install conda; source conda.sh — slides 25–28 (source cited on the slide: docs.conda.io RPM/Debian guide)
15. `conda init`; `conda create -n bdcc jupyterlab python ipykernel notebook numpy pandas matplotlib` — slide 30
16. `sudo apt-get install openjdk-17-jre-headless` — slide 31
17. Download Spark (spark.apache.org/downloads.html, copy link, wget) — slide 32
18. `tar xzvf`; append `export SPARK_HOME=…` and `export PATH=$SPARK_HOME/bin:$PATH` to .bashrc — slide 33
19. `source .bashrc`; `conda install -n bdcc -c conda-forge pyspark` — slide 34
20. `conda install -c conda-forge -n bdcc jupyter-collaboration` — slide 35
21. `screen`, Enter, `conda activate bdcc`, `openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout jupyter.key -out jupyter.pem`, `jupyter lab password` — slide 36
22. `jupyter lab --no-browser --ip 0.0.0.0 --certfile jupyter.pem --keyfile jupyter.key`; Ctrl+a then d — slide 37
23. Instance summary → Security → security group → Edit inbound rules → Add rule, Custom TCP, 8888, Anywhere-IPv4; again 4040; Save rules — slides 38–40 (slide 39 also shows the existing SSH/TCP/22/0.0.0.0/0 rule and the console's warning about 0.0.0.0/0)
24. Copy Public IPv4 address/DNS; visit `https://instance_dns:8888`, enter the password — slides 41–42
25. Stopping instances: stop when not in use; stopped instances incur no EC2 charges; EBS and EIP charges continue; a restarted instance keeps its private IP but gets a different public IP — slide 44
26. Instance state > Stop instance > Confirm; Instance state > Start instance — slides 45–46

## Formulas (verbatim, as TeX)
The deck has no formulas. The module adds (beyond the slides):
- Monthly bill: `r_{inst} h_{run} + G r_{GB} + r_{IP} h_{IP}` — from AWS's billing rules (below)
- Permission digit: `4r + 2w + 1x` — standard Unix octal modes
- CIDR size: `2^{32-n}` — standard IPv4 CIDR

## Worked examples (exact numbers)
- t2.xlarge rate 0.1856 USD/h, 8 h → 1.4848 — slide 8 (→ `card-eight-hours`)
- Lecture set-up always on: 0.1856 × 730 = 135.488; 100 × 0.08 = 8; 0.005 × 730 = 3.65; total 147.138 — slides 8, 10 + example rates (→ `deck-always-on`)
- 80 running hours → 23.248, savings 123.89 (→ `deck-eighty-hours`)
- Stopped month 8.00; with an Elastic IP 11.65 — slide 44 (→ `deck-stopped-month`, `deck-stopped-month-eip`)
- chmod 600 → rw-------, accepted — slide 23 (→ `chmod-600`)
- Inbound rules 22/8888/4040 from 0.0.0.0/0 — slides 39–40 (→ `sg-deck-8888`, `sg-deck-4040`, `cidr-anywhere`)
- Stop/start: same private IP, new public IP — slide 44 (→ `life-stop-start`)
The deck shows no other numeric results; the remaining examples test the models (marked "Beyond the slides" in `source`).

## Conventions & ambiguities
- **Region.** Slide 8's console card does not show the region. 0.1856 USD/h for t2.xlarge Linux On-Demand matches AWS's
  t2 instance-types table (checked 2026-12-01) for us-east-1. Learner text says "the rate on the console card" and
  teaches the formula, so a different region's rate fits the same model.
- **Month length.** 730 hours (AWS's own convention for monthly estimates).
- **Storage and IPv4 rates.** 0.08 USD per GB-month for gp3 is the example rate on AWS's EBS pricing pages; 0.005 USD per
  hour per public IPv4 address (in use or idle, including Elastic IPs) is from the Amazon VPC pricing page. Both checked
  2026-12-01. The official us-east-1 tables render client-side and could not be read directly, so the module calls them
  "example rates" and the dataset says prices vary by region and time.
- **Public IPv4 billing model.** An auto-assigned public IP is billed only while attached, i.e. while running (AWS: "We
  release the public IP address when the instance is stopped"). An Elastic IP is billed every hour it is held. The deck's
  "EIP charges are still incurred" agrees.
- **chmod 600 vs 400.** The deck uses 600; AWS's key-pair docs use 400. OpenSSH (`sshkey_perm_ok`, mask 077) rejects any
  group/other bit, so both pass. The module's `chmod` fn also requires the owner read bit (otherwise the key can't be
  loaded at all).
- **Instance Connect.** It reaches port 22 from the EC2 Instance Connect service's address range (a managed prefix list),
  pushing a temporary key valid 60 s. Restricting SSH to "My IP" therefore breaks the console button (AWS EIC docs).
- **Launch-wizard security group.** AWS docs: the wizard creates an inbound rule allowing SSH from all IP addresses.
  Slide 39 shows exactly that rule, so `deckrules` has three rows (22, 8888, 4040).
- **Security groups** are stateful and allow-only (AWS docs), so rule order doesn't matter and no outbound rule is needed
  for replies.
- **Spark UI** defaults to port 4040 and exists only while a SparkSession/application runs (Spark web UI docs); it is
  plain HTTP.
- **Jupyter.** `--ip 0.0.0.0` binds all interfaces (default localhost); `--no-browser`; `--certfile`/`--keyfile` turn on
  HTTPS (Jupyter Server "public server" docs). 8888 is the port the deck uses. The deck's `jupyter lab password` stores a
  hashed password under `~/.jupyter` (Jupyter Server docs document `jupyter server password`, which writes the hash to
  the config json; the module says only "a hashed form in ~/.jupyter").
- **openssl.** `-x509` outputs a self-signed certificate instead of a request; `-nodes` = no passphrase (deprecated alias
  of `-noenc` in OpenSSL 3); `-days` defaults to 30 when omitted (openssl-req man page).
- **Spark and Java.** Current Spark docs list Java 17/21/25 support; the deck installs Java 17. The module says "Spark runs
  on the JVM" and names the deck's package, without claiming 17 is the only option.
- **screen.** Ctrl-a d detaches, `screen -r` reattaches (GNU screen manual).
- **Symptoms.** The request-path model maps: dropped by SG / stopped instance / stale DNS → time-out; nothing listening for
  outside callers → connection refused; http to an HTTPS-only Jupyter, or https to the plain-HTTP Spark UI → protocol
  error. These are standard TCP/HTTP behaviours; error wording is kept generic and never presented as recorded output.
- **SPARK_HOME and notebooks.** The conda-forge `pyspark` package bundles its own Spark, so a notebook can start a
  SparkSession even if the `.bashrc` exports were skipped; only terminal commands (`spark-submit`) notice. A SPARK_HOME
  that points at a folder that was never unpacked does break the notebook. `installCheck` models exactly this, and marks
  steps whose prerequisite failed as "blocked" (e.g. no conda → no bdcc → no pyspark).
- **Quiz CIDR blocks** shorter than /24 use private 10.20.0.0 space, so no generated block covers real public addresses.
- **Install-chain symptoms** (`installCheck`) are illustrations of the first command that needs the missing piece, not
  recorded runs. Wording is generic (e.g. "Unable to locate package conda", "ModuleNotFoundError: No module named
  'pyspark'").

## Errata
- None found. (600 vs 400 is a style difference, not an error; see Conventions.)

## Beyond the slides
- Cost model (storage and IPv4 lines, Elastic IP, the 730-hour month) — the deck states which charges continue but gives
  no numbers; learners asked for "what exactly they do". Rates sourced and dated above.
- chmod octal arithmetic and ssh's permission check — the deck says `chmod 600` without explaining it.
- CIDR block size — to explain what Anywhere-IPv4 means and why narrowing matters.
- The request-path model (time-out vs refused vs protocol error) and the "skip a step" install model — to explain how the
  pieces interact. The `request-path` section is marked `beyondSlides: true`.
- PuTTY `.ppk` note — older PuTTY versions need `.ppk` (the key-pair dialog offers both formats); hedged as "older PuTTY".
- Application `atScale`: SSH tunnels, Session Manager, CloudFormation/Terraform, EMR — clearly marked as beyond the lecture.

## Fact check (2026-12-01, via AWS, Jupyter, Spark, OpenSSL and GNU docs)
- t2.xlarge 4 vCPU / 16 GiB, burstable (T2 default mode Standard) — aws.amazon.com/ec2/instance-types/t2/
- Stopped instances: no instance usage charge; EBS still charged; per-second billing with 1-minute minimum — EC2 user guide (instance lifecycle, billing)
- Public IP released on stop; private IP kept; root volume deleted on terminate by default — EC2 user guide (instance addressing, lifecycle)
- Key pairs: AWS keeps only the public key; private key downloadable once; Ubuntu user `ubuntu` — EC2 user guide (key pairs, Instance Connect)
- OpenSSH permission check — openssh-portable `authfile.c` (`sshkey_perm_ok`)
- EBS example rate 0.08/GB-month — aws.amazon.com/ebs/pricing/; IPv4 0.005/h — aws.amazon.com/vpc/pricing/
- Spark web UI port 4040 — spark.apache.org/docs/latest/web-ui.html
- Jupyter public server flags — jupyter-server.readthedocs.io (public-server)
- openssl req options — docs.openssl.org (openssl-req)
- screen detach/reattach — gnu.org/software/screen/manual

## Skill map
- ec2-launch: concepts 1–7
- ec2-cost: 4, 6, 25 + cost model
- key-ssh: 8–12
- chmod-octal: 12
- install-chain: 13–20
- jupyter-serve: 21–22
- security-group: 23
- request-path: 24 + request-path model
- instance-lifecycle: 7, 25–26
