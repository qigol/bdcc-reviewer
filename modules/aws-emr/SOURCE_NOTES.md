# Source notes — Amazon EMR: clusters, roles and EMR Studio

## Source
- File: `EMR Setup.pptx` (BDCC course deck, 81 slides, screenshots of the AWS console with captions) | Sessions: AWS lab | Date: 2026 Fall term | Pages: 1–81
- Assignment 3, Problem 1a (course notebook): what the task involves only (a cluster with ≥ 1 primary and ≥ 3 core nodes; a notebook in an S3 bucket that another account's IAM user can read; a screenshot of the cluster summary tab showing capacity and status). No answers, account ids, user names or bucket names are copied.
- The student's final-project scripts (`final-project/aws/`: `launch-cluster.ps1`, `emr-config.json`, `instance-groups*.json`, `bootstrap.sh`, `submit-step.ps1`, `upload-code.ps1`, `cluster-info.ps1`): read for the scripted (CLI) way of doing the same things. Only the commands and options are explained, generically; every bucket, key, cluster id and project name is replaced by a placeholder (`<bucket>`, `<key-pair>`, `<cluster-id>`).
- **Safety:** no slide image is copied into the module. Several screenshots show real VPC and subnet ids (e.g. slide 11), so every screen is rebuilt as a widget (Tree, Matrix, Code) instead. No AWS command was run while writing this module; any console or CLI output shown is labelled as an illustration and uses placeholders. Account ids in policies are AWS's documentation examples (`111122223333`, `444455556666`, `123456789012`), never a real account.

## Concept inventory (deck order)
1. Launching a cluster from the EMR console — slides 3–17
   - name; **Amazon EMR release** (the screenshot shows `emr-spark-8.1.0`); **application bundle** "Spark Interactive", which ticks Spark 4.1.1, Livy 0.9.0 and JupyterEnterpriseGateway 2.6.0 (AmazonCloudWatchAgent left unticked) — slide 7
   - **Uniform instance groups**; Primary and Core instance type `m5.xlarge`: "4 vCore, 16 GiB memory, EBS only storage, On-Demand price: $0.192 per instance/hour, Lowest Spot price: $0.039" — slide 8
   - **Remove instance group** (the Task group) — slide 9
   - **Cluster size**: "Set cluster size manually", Core `m5.xlarge`, Instance(s) size 3, Spot unticked — slide 10
   - **Networking**: existing VPC and subnet via Browse; "If using the default instance type (m5.xlarge), make sure not to select a subnet that is in us-east-1e" — slide 11
   - **Key pair**: select an existing EC2 key pair — slide 12
   - **IAM roles**: Amazon EMR service role → "Create a service role" (console text: "The service role is an IAM role that Amazon EMR assumes to provision resources and perform service-level actions with other AWS services") — slide 13; under "Create a service role", **Networking resources** ("Choose the VPC, subnet, and security groups that the service role can access") → subnet multi-select, select everything — slide 14. This list scopes the new service role; it is not the cluster's subnet, which is the single Subnet field of the Networking section (slide 11)
   - **EC2 instance profile for Amazon EMR** → "Create an instance profile" (console text: "The instance profile assigns a role to every EC2 instance in a cluster") → "All S3 buckets in this account with read and write access" — slides 15–16
   - Create cluster — slide 17
2. Setting up EMR Studio (following the AWS "Set up an EMR Studio" page) — slide 19: choose an authentication mode; create the Studio service role; configure user permissions; (optional) security groups; create the Studio; assign users or groups.
3. Studio service role — slides 20–35
   - IAM → Roles → Create role → **Custom trust policy** — slides 21–23
   - Trust policy (verbatim, slide 24): `Effect Allow`, `Principal {"Service": "elasticmapreduce.amazonaws.com"}`, `Action "sts:AssumeRole"`, `Condition {"StringEquals": {"aws:SourceAccount": "<account-id>"}, "ArnLike": {"aws:SourceArn": "arn:aws:elasticmapreduce:<region>:<account-id>:*"}}`
   - Inline permissions policy (slide 31): Sids `AllowEMRReadOnlyActions` (`elasticmapreduce:ListInstances`, `DescribeCluster`, `ListSteps`), EC2 network-interface and security-group actions conditioned on `aws:ResourceTag/for-use-with-amazon-emr-managed-policies = "true"` (or `aws:RequestTag/...` on creation), `AllowEC2ReadOnlyActions` (Describe*), `AllowSecretsManagerReadOnlyActionsWithEMRTags`, `AllowWorkspaceCollaboration` (iam:GetUser, iam:ListUsers, …).
   - Attach managed policies `AmazonS3FullAccess` and `AmazonElasticMapReduceEditorsRole` — slide 35
4. Studio S3 bucket (bucket names are globally unique) — slides 36–39
5. Create the Studio — slides 40–49: Custom; studio name; select existing S3 location; service role; workspace name; the only VPC; "Select up to 5 subnets"; Create Studio.
6. User access — slides 50–65
   - Customer-managed user policy (slide 54): `AllowEMRBasicActions` (`elasticmapreduce:CreateEditor`, `DescribeEditor`, `ListEditors`, `StartEditor`, `StopEditor`, `DeleteEditor`, `OpenEditorInConsole`, `AttachEditor`, `DetachEditor`, repository actions, `DescribeCluster`, `ListInstanceGroups`, `ListBootstrapActions`, `ListClusters`, `ListSteps`, persistent app UI and presigned-URL actions), `AllowEMRContainersBasicActions`, Secrets Manager list/create with the EMR tag and `emr-studio-*` prefix, Service Catalog actions, `AllowEMRCreateClusterAdvancedActions` (`elasticmapreduce:RunJobFlow`), `AllowPassingServiceRoleForWorkspaceCreation` (`iam:PassRole` on `role/<your-emr-studio-service-role>`, `role/EMR_DefaultRole_V2`, `role/EMR_EC2_DefaultRole`), S3 list/location, S3 read of EMR logs, workspace-collaboration actions conditioned on `elasticmapreduce:ResourceTag/creatorUserId = ${aws:userId}`, EC2 Describe network, `iam:ListRoles`, CodeWhisperer.
   - IAM user group; inline group policy (slide 61): `AllowCreateStudioPresignedUrl`, `elasticmapreduce:CreateStudioPresignedUrl` on `arn:aws:elasticmapreduce:<region>:<account-id>:studio/<studio-id>`.
   - Attach the user policy created on slide 56 (named `EMRStudioUserPolicy` in the deck; a customer-managed policy the class creates, not an AWS-managed one) and `AmazonElasticMapReduceEditorsRole` to the group — slide 65
7. IAM user with console access, added to the group — slides 66–71
8. Launch a Workspace — slides 72–80: copy **Studio Access URL**; sign out (or incognito) and open it; sign in as the IAM user; change password if asked; Create workspace; in the Workspace's EMR cluster panel select the running cluster → Attach; "You now have a working Spark cluster!"

## Formulas (from verified docs; used by logic.js)
- Executor container memory: `container = executorMemory + max(384 MiB, 0.10 × executorMemory)` (Spark: overhead = executorMemory × `spark.executor.memoryOverheadFactor` (0.10) with a minimum of `spark.executor.minMemoryOverhead` (384m)).
- Executors per worker node (sizing rule used in this module): `min( floor(yarnMemPerNode / container), floor(vCPU / executorCores) )`. `yarnMemPerNode` is EMR's default `yarn.nodemanager.resource.memory-mb`: **12288 MiB for m5.xlarge, 24576 MiB for m5.2xlarge**.
- Executor slots on the cluster: `perNode × (core + task nodes)`; the primary node runs no executors.
- Cost: `nodes × billedHours × (EC2 rate + EMR rate)`, billed per second with a one-minute minimum per instance (EBS storage not included).
- ARN: `arn:partition:service:region:account-id:resource`.

## Worked examples (exact numbers)
- m5.xlarge = 4 vCPU, 16 GiB, $0.192/h On-Demand, lowest Spot $0.039 — slide 8 (→ datasets/instances, `capacity-slide-cluster`, `cost-slide-cluster-3h`)
- Core size 3 + 1 primary → 4 instances, 3 workers — slide 10; Assignment 1a needs ≥ 1 primary and ≥ 3 core (→ `capacity-slide-cluster`)
- Final-project instance groups: test 1 + 2 m5.xlarge, full 1 + 8 m5.xlarge — `instance-groups*.json` (→ `capacity-project-full`, `cost-project-test`)
- `--auto-termination-policy IdleTimeout=3600` → 60 minutes idle — `launch-cluster.ps1` (→ `cost-idle-saving`)
- Studio subnets ≤ 5 — slide 48
- Trust policy decisions on slide 24's policy, with example ids (→ `trust-same-account`, `trust-other-account`, `trust-ec2-principal`)
- Group policy (slide 61): allows `CreateStudioPresignedUrl` only on its own studio ARN (→ `presigned-own-studio`, `presigned-other-studio`)
- User policy (slide 54) excerpt: allows `CreateEditor`, `AttachEditor`, `DescribeCluster`; nothing allows `TerminateJobFlows` (→ `user-attach`, `user-terminate`)
- Step failure under `ActionOnFailure` (`submit-step.ps1` uses `CONTINUE`) (→ `steps-continue`, `steps-cancel`, `steps-terminate`)

## Conventions & ambiguities
- **Executors per node.** EMR's YARN hands out memory per NodeManager. The module's "executors per node" is a *sizing plan*: it keeps total executor cores ≤ the node's vCPUs as well as fitting memory. Whether YARN itself enforces vCPUs depends on its resource calculator, so the module never claims YARN refuses a container for cores; it says "plan for". YARN may also round container sizes up to its minimum allocation; the module ignores that rounding and says so (pitfall).
- **Driver placement.** `submit-step.ps1` uses `--deploy-mode client`, so the driver runs where `spark-submit` runs (the primary node for an EMR step). In cluster mode the driver runs inside YARN's application master container on a worker node and takes room an executor could have used; capacity numbers in this module count executor slots only and say so.
- **Prices.** $0.192/h (EC2 On-Demand, m5.xlarge) is the deck's own screenshot (us-east-1). The EMR uplift $0.048/h for m5.xlarge is used as a clearly labelled *example* rate: AWS's EMR pricing page (checked 2026-12-01) states the billing rule but its m5 table did not load for us; the figure matches third-party EMR pricing calculators. Learners are told to check the live pricing page. m5.2xlarge is modelled at 2× both rates (EC2 and EMR prices scale linearly within the m5 family) and labelled as an example.
- **Policy evaluator.** Action names match case-insensitively; resource ARNs and condition values case-sensitively. `*` matches any run of characters (including none) and `?` one character, in Action, Resource, Principal and `ArnLike` values. Supported condition operators: `StringEquals`, `StringLike`, `ArnLike`, `ArnEquals`. Several keys in one operator, and several operators, are ANDed. Missing condition key → condition fails. Policies: `kind: identity` or `kind: resource` (resource policies and trust policies have `Principal`). Same account: allowed if any statement allows and none denies. Cross account: needs an Allow from the identity side **and** from the resource side, and no explicit Deny anywhere. Permission boundaries, SCPs and session policies are out of scope (beyond the deck).
- **Placeholders** in learner text: `<account-id>`, `<region>`, `<studio-id>`, `<bucket>`, `<cluster-id>`, `<key-pair>`. Where a policy must be evaluated, the AWS documentation example ids are used.

## Errata
- None in the deck. Note: slide 65's `EMRStudioUserPolicy` is the name the class gives its own customer-managed policy on slide 56; it is not an AWS-managed policy (the module says "the user policy you created").

## Beyond the slides (verified, accessed 2026-12-01)
- Node types and daemons: primary runs YARN ResourceManager and HDFS NameNode; core nodes run YARN NodeManager and HDFS DataNode; task nodes "don't run the Data Node daemon, nor do they store data in HDFS"; "Terminating a core instance risks data loss"; Spot Instances are often used for task nodes. https://docs.aws.amazon.com/emr/latest/ManagementGuide/emr-master-core-task-nodes.html , https://docs.aws.amazon.com/emr/latest/ManagementGuide/emr-overview.html
- Cluster lifecycle: STARTING → BOOTSTRAPPING (bootstrap actions) → applications installed → RUNNING (steps) → WAITING; manual or auto shut-down → TERMINATING → TERMINATED; a failure → TERMINATED_WITH_ERRORS. https://docs.aws.amazon.com/emr/latest/ManagementGuide/emr-overview.html
- Steps: PENDING → RUNNING → COMPLETED (or FAILED, CANCELLED, INTERRUPTED, CANCEL_PENDING). By default remaining steps become CANCELLED after a failure. ActionOnFailure: TERMINATE_CLUSTER (TERMINATE_JOB_FLOW kept for backward compatibility), CANCEL_AND_WAIT, CONTINUE. https://docs.aws.amazon.com/emr/latest/APIReference/API_StepConfig.html , https://docs.aws.amazon.com/emr/latest/APIReference/API_StepStatus.html
- Bootstrap actions run on each node before EMR installs the applications, as the `hadoop` user by default; a nonzero exit terminates that instance, and too many failures terminate the cluster. https://docs.aws.amazon.com/emr/latest/ManagementGuide/emr-plan-bootstrap.html
- Auto-termination idle timeout: 60 s to 604 800 s (7 days); idle = no active YARN applications, no pending steps, no notebook/Studio connections, no on-cluster app UIs in use, HDFS below 10 %. https://docs.aws.amazon.com/emr/latest/ManagementGuide/emr-auto-termination-policy.html , https://docs.aws.amazon.com/emr/latest/APIReference/API_AutoTerminationPolicy.html
- Billing: per-second with a one-minute minimum; EMR price added to EC2 (and EBS). https://aws.amazon.com/emr/pricing/
- Default roles: service role `EMR_DefaultRole_V2` (managed policy `AmazonEMRServicePolicy_v2`), EC2 instance profile `EMR_EC2_DefaultRole` (`AmazonElasticMapReduceforEC2Role`). https://docs.aws.amazon.com/emr/latest/ManagementGuide/emr-iam-roles.html
- Confused deputy and `aws:SourceArn` / `aws:SourceAccount`. https://docs.aws.amazon.com/IAM/latest/UserGuide/confused-deputy.html , https://docs.aws.amazon.com/emr/latest/ManagementGuide/emr-studio-service-role.html
- Policy evaluation: explicit deny overrides allow; cross-account needs both the requester's identity policy and the resource-based policy to allow ("The request is allowed only if both evaluations return a decision of Allow"). https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html , https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic-cross-account.html
- ARN format, and S3/IAM ARNs omitting region and/or account. https://docs.aws.amazon.com/IAM/latest/UserGuide/reference-arns.html
- Subnets: "Each subnet must reside entirely within one Availability Zone and cannot span zones." https://docs.aws.amazon.com/vpc/latest/userguide/configure-subnets.html
- Studio: IAM or IAM Identity Center authentication; at most five subnets; the Studio's S3 location backs up Workspaces and notebooks; a cluster for a Workspace "must have Spark, Livy, and Jupyter Enterprise Gateway installed"; AWS recommends cluster deploy mode for notebook sessions. https://docs.aws.amazon.com/emr/latest/ManagementGuide/emr-studio-cluster-requirements.html , https://docs.aws.amazon.com/emr/latest/ManagementGuide/emr-studio-create-studio.html , https://docs.aws.amazon.com/emr/latest/ManagementGuide/emr-studio-create-use-clusters.html
- `AmazonElasticMapReduceEditorsRole`: the managed policy of the EMR Notebooks service role (EC2 network-interface/security-group actions plus EMR read actions). https://docs.aws.amazon.com/emr/latest/ManagementGuide/emr-managed-notebooks-service-role.html
- Release labels: `emr-spark-8.1.0` ships Spark 4.1.1 (initial release 2026-09-08); the 7.x line ships Spark 3.5.x. https://docs.aws.amazon.com/emr/latest/ReleaseGuide/emr-spark810-release.html
- YARN NodeManager memory defaults: m5.xlarge 12288 MiB, m5.2xlarge 24576 MiB. https://docs.aws.amazon.com/emr/latest/ReleaseGuide/emr-hadoop-task-config.html
- Spark on YARN deploy modes, memory overhead (factor 0.10, minimum 384m), `--py-files`. https://spark.apache.org/docs/latest/running-on-yarn.html , https://spark.apache.org/docs/latest/configuration.html , https://spark.apache.org/docs/latest/submitting-applications.html
- `maximizeResourceAllocation` (classification `spark`) and `spark-defaults` (sets spark-defaults.conf). https://docs.aws.amazon.com/emr/latest/ReleaseGuide/emr-spark-configure.html
- Key pairs: SSH to the primary node as user `hadoop`; a cluster can be created without one. https://docs.aws.amazon.com/emr/latest/ManagementGuide/emr-plan-access-ssh.html

## Skill map
- emr-architecture: EMR, cluster, primary/core/task nodes, HDFS, YARN, daemons, Spot for task nodes
- launch-settings: release, bundle, instance type and groups, cluster size, region, AZ, VPC, subnet, key pair
- iam-roles: principal, role, policy, service role, instance profile, Studio service role, user/group policies, AssumeRole
- policy-eval: statements, Effect/Action/Resource/Condition, wildcards, ARNs, explicit vs implicit deny, cross-account bucket policy
- trust-policy: trust vs permissions policy, service principal, confused deputy, SourceAccount/SourceArn
- emr-studio: Studio, Workspace, attach, Livy, Jupyter Enterprise Gateway, presigned URL, Studio bucket
- yarn-capacity: NodeManager memory, container, overhead, executors per node, slots
- emr-cost: On-Demand, Spot, per-second billing, EMR uplift, auto-termination
- cli-steps: create-cluster, instance-groups JSON, configurations, bootstrap actions, add-steps, spark-submit deploy mode, `--py-files`, step states, ActionOnFailure
