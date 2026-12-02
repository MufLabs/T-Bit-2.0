PHASE 1 — AGENT INVENTORY AND DEFINITION VALIDATION
OBJECTIVE
Establish exactly what agent definitions exist and what each definition declares.
INSPECT
All:
.github/agents/*.agent.md

FOR EACH AGENT RECORD
- filename;
- name;
- role;
- description;
- capabilities;
- tools;
- model requirements;
- permissions;
- dependencies;
- expected responsibilities;
- current runtime integration.
Do not invent missing fields.
CONTEXT ENGINEER
Confirm that the existing Context Engineer is reused.
GRAPH ENGINEERING AGENT
Create:
.github/agents/GraphEngineeringAgent.agent.md

only after inspecting the established format.

The new definition must follow the existing conventions.
REQUIRED REPORT
Create:
engineering/reports/AGENT-INVENTORY.md

TESTING
Validate:
- frontmatter;
- required fields;
- parsing;
- naming;
- format consistency.
DOCUMENTATION
Update:
docs/T-BIT_BOOK.md

with the verified agent inventory and the new Graph Engineering Agent definition.

Only document the definition as a definition.

Do not claim runtime execution yet.
COMPLETION CRITERIA
All agent definitions are inventoried and the new Graph Engineering Agent follows the repository's actual format.
GATE
Do not begin runtime implementation until the inventory is validated.
PHASE 2 — AGENT LOADER
OBJECTIVE
Create or extend the infrastructure that converts .agent.md definitions into structured runtime specifications.
FIRST ACTION
Inspect whether an Agent Loader already exists.

If equivalent functionality exists:
EXTEND

rather than duplicate it.

If it does not exist:
CREATE

the minimum required loader.
CONCEPTUAL FLOW
.agent.md
   ↓
Parser
   ↓
AgentSpec

AGENT SPEC SHOULD REPRESENT
Only fields actually supported by repository evidence.

Potential fields include:
- identity;
- description;
- capabilities;
- tools;
- instructions;
- model requirements;
- permissions.
Do not add speculative fields merely because they appear useful.
ERROR HANDLING
Malformed agent definitions must produce explicit errors.

Silent fallback is prohibited.
TESTING
Test:
- valid agent;
- invalid frontmatter;
- missing fields;
- tools;
- multiline content;
- Graph Engineering Agent.
DOCUMENTATION
Update:
docs/T-BIT_BOOK.md

with the implemented loader.
COMPLETION CRITERIA
Agent definitions can be loaded into validated runtime specifications.
GATE
Loader tests pass.
PHASE 3 — AGENT REGISTRY
OBJECTIVE
Create or extend the registry responsible for discovering and managing available agent specifications.
FIRST ACTION
Inspect existing registry mechanisms.

Do not create duplicates.
RESPONSIBILITIES
The registry should provide, where supported:
- discovery;
- registration;
- lookup;
- metadata;
- capability lookup;
- validation.
MUST NOT
The registry must not execute agents.

Registry and runtime are separate concerns.
TESTING
Test:
- discovery;
- duplicate agents;
- invalid agents;
- lookup;
- capabilities.
DOCUMENTATION
Update:
docs/T-BIT_BOOK.md

COMPLETION CRITERIA
The repository can reliably discover and retrieve verified agent specifications.
GATE
Registry tests pass.
PHASE 4 — AGENT RUNTIME
OBJECTIVE
Implement the minimum runtime required to execute one real agent.
FIRST ACTION
Inspect existing AI orchestration.

Especially:
- TBitChatEngine;
- TBitAiBridge;
- TBitLocalToolExecutor;
- AiProviderFactory;
- permissions;
- provider adapters.
CRITICAL RULE
Do NOT create a second AI provider system.

Do NOT create a second provider factory.

Reuse the existing provider infrastructure.
CONCEPTUAL FLOW
Task
 ↓
Agent Registry
 ↓
Agent Specification
 ↓
Context
 ↓
Prompt / Instructions
 ↓
Existing Provider
 ↓
Model
 ↓
Tools
 ↓
Result

EXECUTION MODES
Where architecturally appropriate:
OFF
SHADOW
ON

OFF
Existing AI execution remains authoritative.
SHADOW
New agent runtime executes for evaluation without replacing the existing result.
ON
The agent runtime becomes authoritative for the validated scenario.
TESTING
Test the smallest possible real execution.
COMPLETION CRITERIA
One real agent can execute through the existing AI provider infrastructure.
GATE
End-to-end agent execution passes without regression of the existing AI path.
PHASE 5 — FIRST AGENT END-TO-END VALIDATION
OBJECTIVE
Prove that the agent architecture works with one real existing specialist.
AGENT SELECTION
Choose the first agent based on repository evidence.

Do not choose arbitrarily.
REQUIRED FLOW
Agent Definition
 ↓
Loader
 ↓
Registry
 ↓
Context
 ↓
Prompt
 ↓
Existing Model Provider
 ↓
Tools
 ↓
Result

VALIDATE
- correct system instructions;
- correct context;
- correct model;
- correct tools;
- permissions;
- output;
- errors;
- fallback;
- traceability.
TESTING
Create deterministic tests wherever possible.

Use real models only where integration testing requires them.
DOCUMENTATION
Update:
docs/T-BIT_BOOK.md

with the verified end-to-end execution path.
COMPLETION CRITERIA
One existing agent executes successfully end-to-end.
GATE
No Graph Executor implementation until this phase passes.
PHASE 6 — AGENT POLICY AND PERMISSIONS
OBJECTIVE
Ensure agents cannot automatically use capabilities they are not authorized to use.
FIRST ACTION
Inspect existing:
aiPermissions.ts

and related security infrastructure.
REQUIRED CAPABILITIES
Where supported:
- read;
- write;
- delete;
- search;
- compute;
- external/web operations.
RULE
Agent capabilities and execution permissions are different concepts.
CAPABILITY
    ≠
PERMISSION

An agent declaring a tool does not automatically receive unrestricted authorization to use it.
TESTING
Test:
- authorized tool;
- unauthorized tool;
- denied operation;
- permission escalation attempt;
- invalid permission;
- destructive operation.
DOCUMENTATION
Update:
docs/T-BIT_BOOK.md

GATE
Permission enforcement passes.
PHASE 7 — GRAPH ENGINEERING SPECIFICATION
OBJECTIVE
Define the Graph Engineering architecture based on the actual runtime now validated.
FIRST ACTION
Inspect whether graph execution infrastructure already exists.

Do not assume it is absent.
GRAPH DEFINITION
A graph consists conceptually of:
Graph
 ├── Nodes
 ├── Edges
 ├── Contracts
 ├── Dependencies
 ├── State
 └── Termination

NODE TYPES
Potential nodes may include:
- agent;
- model;
- tool;
- retrieval;
- transformation;
- verification;
- consensus;
- synthesis;
- human gate.
Only implement node types actually required and supported.
NODE CONTRACT
A node should define:
- identity;
- responsibility;
- input;
- output;
- owner;
- model requirements;
- tools;
- dependencies;
- budget;
- timeout;
- retry policy;
- verification;
- failure behavior.
EDGE RULE
Every edge must represent a real dependency.
FAKE-EDGE TEST
Ask:
If node A did not execute, could node B still execute correctly without A's output?

If yes, the edge may be unnecessary.
COMPLETION CRITERIA
A validated graph specification exists before graph execution is implemented.
GATE
Graph contracts and topology are reviewed against the actual runtime.
PHASE 8 — GRAPH EXECUTION ENGINE
OBJECTIVE
Implement execution of validated AI graphs.
FIRST ACTION
Determine whether an existing workflow engine can be extended.

Prefer:
EXTEND EXISTING

over:
CREATE NEW

REQUIRED EXECUTION PATTERNS
Where justified:
Sequential
Parallel
Fan-Out
Fan-In
Verification
Consensus
Bounded Loop
Retry
Synthesis

PARALLELISM
Independent nodes should execute in parallel when:
- dependencies permit;
- resources permit;
- the runtime supports it;
- doing so is beneficial.
LOOP SAFETY
Every loop requires:
- maximum iterations;
- termination condition;
- failure condition;
- resource budget.
Unlimited loops are prohibited.
EXECUTION STATE
The runtime must make execution state observable enough to determine:
- pending;
- running;
- completed;
- failed;
- skipped;
- retrying;
- blocked.
TESTING
Test:
- sequential graph;
- parallel graph;
- dependency ordering;
- failed node;
- retry;
- termination;
- fan-out;
- fan-in.
DOCUMENTATION
Update:
docs/T-BIT_BOOK.md

GATE
Graph execution tests pass without affecting persistent-memory visualization.
PHASE 9 — MODEL ROUTING
OBJECTIVE
Improve model utilization without replacing the existing provider architecture.
FIRST ACTION
Inspect:
- provider factory;
- provider adapters;
- model configuration;
- current selection logic.
RULE
Do NOT create another provider abstraction.
ROUTING INPUTS
Where supported:
- task type;
- reasoning requirements;
- context requirements;
- tool requirements;
- latency;
- cost;
- availability;
- reliability.
ROUTING
Graph nodes may declare requirements.

The model-routing authority selects an available model.
TESTING
Validate:
- supported model;
- unsupported model;
- fallback;
- provider failure;
- routing consistency.
DOCUMENTATION
Update:
docs/T-BIT_BOOK.md

GATE
Routing works without regression of existing provider behavior.
PHASE 10 — MULTI-AGENT EXECUTION AND CONSENSUS
OBJECTIVE
Introduce coordinated execution of multiple specialist agents.
DISTINCTION
Graph Engineering determines:
WHEN
WHERE
HOW

agents participate.

Consensus determines:
HOW
independent results
are evaluated and consolidated.

They are complementary.

They are not the same subsystem.
EXECUTION PATTERN
Where justified:
             ┌─ Agent A ─┐
Task ────────┼─ Agent B ─┼── Verification ── Synthesis
             └─ Agent C ─┘

The branches should be genuinely independent where possible.
CONSENSUS
Reuse existing Consensus Agent infrastructure where available.

Do not create a second consensus architecture without evidence.
TESTING
Test:
- independent execution;
- divergent results;
- agreement;
- verification;
- synthesis;
- failure of one branch;
- insufficient evidence.
DOCUMENTATION
Update:
docs/T-BIT_BOOK.md

GATE
Multi-agent execution and consensus produce traceable results.
PHASE 11 — CONTEXT AND PROMPT INTEGRATION
OBJECTIVE
Integrate Agent Runtime and Graph Engineering with existing Context Engineering and Prompt Engineering.
CONTEXT ENGINEERING
Reuse:
ContextEngineer.agent.md

and existing context infrastructure.

Context Engineering determines:
WHAT INFORMATION

an agent receives.
GRAPH ENGINEERING
Graph Engineering determines:
WHERE / WHEN

the agent executes.
PROMPT ENGINEERING
Prompt Engineering determines:
HOW INSTRUCTIONS

are expressed to the model.
ARCHITECTURAL RELATIONSHIP
Graph Engineering
        ↓
Execution topology
        ↓
Context Engineering
        ↓
Prompt Engineering
        ↓
Model

This is conceptual.

The actual implementation must follow repository evidence.
TESTING
Verify:
- context propagation;
- context isolation;
- prompt construction;
- agent-specific instructions;
- graph node context;
- sensitive data handling.
DOCUMENTATION
Update:
docs/T-BIT_BOOK.md

GATE
Context and prompt behavior remain compatible with the existing AI system.
PHASE 12 — SECURITY, PERFORMANCE AND VALIDATION
OBJECTIVE
Validate the evolved AI architecture as a complete system.
SECURITY
Test:
- agent permissions;
- tool authorization;
- secrets;
- prompt injection boundaries;
- malicious tool arguments;
- untrusted model output;
- external access;
- destructive operations.
PERFORMANCE
Measure where appropriate:
- latency;
- model calls;
- token usage;
- graph execution time;
- parallel execution benefit;
- retries;
- resource consumption.
RELIABILITY
Test:
- provider failure;
- agent failure;
- tool failure;
- graph failure;
- partial execution;
- timeout;
- retry;
- recovery.
REGRESSION
Run:
Existing Tests
+
New AI Tests
+
Graph Tests
+
Agent Tests

Pre-existing failures must remain explicitly identified.

New failures must be resolved before the phase closes.
GATE
The evolved AI system must meet the defined acceptance criteria without regression of protected T-Bit functionality.
PHASE 13 — FINAL DOCUMENTATION AND ARCHITECTURAL BASELINE
OBJECTIVE
Synchronize the technical documentation with the actual implementation.
DOCUMENT
Update:
docs/T-BIT_BOOK.md

with only verified functionality.

Include:
- final AI architecture;
- agent architecture;
- Agent Registry;
- Agent Runtime;
- permissions;
- Graph Engineering;
- Graph Execution;
- Model Routing;
- Multi-Agent execution;
- Consensus;
- Context integration;
- Prompt integration;
- execution flows;
- security;
- testing;
- limitations;
- known risks;
- future work.
DOCUMENTATION AUDIT
Compare:
SOURCE CODE
    ↕
docs/T-BIT_BOOK.md

Identify:
- undocumented implementation;
- documentation claiming nonexistent implementation;
- outdated architecture;
- outdated execution flow.
FINAL TEST
Run the complete validated test suite.
FINAL REPORT
Create:
engineering/reports/AI-EVOLUTION-FINAL.md

Include:
- implemented capabilities;
- partial capabilities;
- deferred capabilities;
- known limitations;
- test results;
- performance results;
- security results;
- documentation status.
COMPLETION CRITERIA
The final documentation accurately describes the actual implementation.

No planned feature is documented as implemented.
11. CROSS-PHASE CHANGE CONTROL
Every implementation change must answer:
1. What exists now?
2. What is missing?
3. Why is the change required?
4. Can an existing component be extended?
5. What files change?
6. What behavior changes?
7. What tests prove the change?
8. Does it affect persistent memory?
9. Does it affect Q-Vault?
10. Does it affect the 2D map?
11. Does it affect the 3D map?
12. Does it affect existing AI behavior?
13. What documentation changes?

If any critical answer is unknown:
STOP
INSPECT
VERIFY
THEN IMPLEMENT

12. FILE CREATION RULE
Do not create a file merely because this roadmap names it.

Names such as:
graphCore.ts
GraphExecutor.ts
AgentRegistry.ts
agentCore.ts
ModelRouter.ts

are conceptual candidates.

Before creating one:
1. Search the repository.
2. Determine whether equivalent functionality exists.
3. Determine whether it can be extended.
4. Determine the correct architectural location.
5. Only then create the file if required.
13. PROTECTED EXISTING AI ARCHITECTURE
Do not replace existing components simply because a new architecture appears cleaner.

Especially inspect before modifying:
AiProvider.ts
AiProviderFactory.ts
TBitAiBridge.ts
TBitChatEngine.ts
TBitLocalToolExecutor.ts
aiPermissions.ts

The preferred strategy is:
Existing Capability
       ↓
Extension
       ↓
Integration
       ↓
Validation

not:
Existing Capability
       ↓
Delete
       ↓
Rewrite

unless repository evidence proves the existing implementation is unsuitable.
14. TESTING POLICY
Every new capability requires tests.

Minimum categories:
Agent
- parsing;
- loading;
- registry;
- execution;
- tools;
- permissions;
- errors.
Graph
- nodes;
- edges;
- dependencies;
- fake edges;
- parallelism;
- fan-out;
- fan-in;
- verification;
- loops;
- termination;
- retries.
Models
- routing;
- provider compatibility;
- fallback;
- failures.
Integration
- existing AI path;
- agent path;
- graph path;
- memory interaction;
- tool execution.
15. DOCUMENTATION POLICY
After every phase that produces validated implementation changes:
UPDATE docs/T-BIT_BOOK.md

The update must occur before the phase is considered complete.

The phase report must identify:
T-BIT_BOOK.md
Section(s) Updated:

If no update is necessary:
T-BIT_BOOK.md
No update required because no application behavior changed.

This must be justified.
16. PHASE COMPLETION TEMPLATE
At the end of every phase produce:
# PHASE X — COMPLETION REPORT

## Objective

## Implemented

## Files Created

## Files Modified

## Files Not Modified

## Tests

## Validation

## Existing Failures

## New Failures

## Security Impact

## Performance Impact

## Q-Vault Impact

NONE

## 2D Map Impact

NONE

## 3D Map Impact

NONE

## Persistent Memory Impact

NONE / EXPLICITLY DESCRIBED

## T-BIT_BOOK.md

Updated sections:

## Remaining Work

## Gate Status

PASS / FAIL

17. STOP CONDITIONS
The implementation agent must stop and request review when:
- repository evidence conflicts;
- architecture is ambiguous;
- an existing component appears to provide the required functionality;
- a proposed change could affect Q-Vault;
- a proposed change could affect persistent storage;
- a proposed change could affect the 2D map;
- a proposed change could affect the 3D map;
- a proposed change requires replacing an existing AI subsystem;
- a security boundary is unclear;
- tests cannot establish correctness;
- documentation contradicts implementation;
- the required capability does not exist and cannot be safely inferred.
Do not resolve architectural uncertainty through guessing.
18. SUCCESS CRITERIA
The roadmap is successful when T-Bit has a validated AI architecture capable of progressively supporting:
Existing AI
      +
Agent Definitions
      +
Agent Runtime
      +
Agent Registry
      +
Permissions
      +
Graph Engineering
      +
Graph Execution
      +
Model Routing
      +
Multi-Agent Execution
      +
Consensus
      +
Context Engineering
      +
Prompt Engineering
      +
Verification

while preserving:
Q-Vault
Persistent Memory
2D Map
3D Map
Existing Storage
Existing Functional AI

19. FINAL ARCHITECTURAL PRINCIPLE
T-Bit must evolve incrementally.

The implementation must preserve existing functionality and add new capabilities through verified, testable layers.

The architecture must distinguish clearly between:
PERSISTENT MEMORY
       ↓
Storage / Q-Vault / Memory Visualization


AI EXECUTION
       ↓
Agents / Models / Tools / Graphs / Consensus

The existence of a graph in one subsystem does not imply Graph Engineering exists in another.

The existence of an agent definition does not imply an executable agent.

The existence of multiple models does not imply model routing.

The existence of multiple analyses does not imply consensus.

The existence of documentation does not imply implementation.

Only verified source code, tests, and execution evidence establish implementation status.
20. FIRST COMMAND
Begin ONLY with:
PHASE 0 — BASELINE AND REPOSITORY RECONNAISSANCE

Do not implement Graph Engineering yet.

Do not create a Graph Executor yet.

Do not create a Model Router yet.

Do not redesign the kernel.

Do not modify Q-Vault.

Do not modify the 2D map.

Do not modify the 3D map.

Do not modify persistent storage.

First establish the factual baseline.

Then proceed sequentially through the phases.

No phase may be skipped.

No phase may be silently combined with another.

Every completed phase requires:
IMPLEMENT
→ TEST
→ VALIDATE
→ DOCUMENT
→ GATE

before the next phase begins.