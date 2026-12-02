PHASE 0 — BASELINE AND REPOSITORY RECONNAISSANCE
OBJECTIVE
Establish the factual technical baseline of the existing AI subsystem before modifying anything.
SCOPE
Inspect:
- repository structure;
- docs/;
- engineering/;
- .github/agents/;
- AI providers;
- AI orchestration;
- tools;
- permissions;
- context;
- prompts;
- memory integration;
- tests;
- build configuration.
REQUIRED DOCUMENTATION
Read the relevant technical documentation completely.

Do not selectively read only sections that appear relevant.

Pay particular attention to:
docs/T-BIT_BOOK.md

and the engineering documentation describing:
- AI;
- agents;
- providers;
- tools;
- memory;
- architecture;
- workflows;
- testing.
REQUIRED INSPECTION
Determine:
- current AI execution path;
- current provider architecture;
- current tool architecture;
- current permission system;
- current context system;
- current prompt system;
- current memory integration;
- current agent definitions;
- existing workflow infrastructure;
- existing graph-related infrastructure;
- existing consensus infrastructure;
- existing model-selection infrastructure.
IMPLEMENTATION
No application implementation in this phase.
TESTING
Run the existing:
- test suite;
- build;
- TypeScript validation;
- relevant lint checks if present.
Record pre-existing failures.
REQUIRED REPORT
Create:
engineering/reports/AI-EVOLUTION-BASELINE.md

The report must distinguish:
Category	Meaning
Implemented	Verified source-code functionality
Partial	Exists but incomplete
Documented Only	Documentation without implementation
Missing	No implementation found
Pre-existing Failure	Failure existed before this roadmap
Unknown	Requires further verification


COMPLETION CRITERIA
Baseline is complete only when the AI architecture and relevant documentation have been inspected sufficiently to establish a factual starting point.
GATE
Do not proceed until the baseline report exists and is internally consistent.