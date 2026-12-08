# <System name> Architecture Blueprint

- Status: Draft
- Owner: <person or team>
- Last reviewed: YYYY-MM-DD
- Related ADRs: <ADR identifiers or links>

## 1. Purpose and scope

### Goals

- <Outcome this system exists to achieve>

### Non-goals

- <Concern intentionally outside this system's scope>

### Stakeholders and users

| Stakeholder or user | Need or responsibility |
| ------------------- | ---------------------- |
| <Name or role>      | <Need>                 |

## 2. System context

Describe the system boundary, external actors, dependencies, and information
exchanged. Include a context diagram when one is available.

| External system or actor | Interaction               | Data or capability exchanged |
| ------------------------ | ------------------------- | ---------------------------- |
| <Name>                   | <Direction and mechanism> | <Information or operation>   |

## 3. Quality attributes and constraints

Prioritize observable quality attributes. Avoid unmeasurable goals such as
"fast" or "highly available."

| Attribute   | Scenario or target                          | Priority          | Verification             |
| ----------- | ------------------------------------------- | ----------------- | ------------------------ |
| <Attribute> | <Stimulus, response, and measurable target> | <High/medium/low> | <How it will be checked> |

Record relevant regulatory, security, operational, budget, and technology
constraints.

## 4. Domain model and boundaries

Summarize the core business capabilities and candidate Bounded Contexts. Keep
context-specific language explicit.

| Context or capability | Responsibility | Owned domain concepts and data | Public contract        |
| --------------------- | -------------- | ------------------------------ | ---------------------- |
| <Name>                | <What it owns> | <Key concepts and data>        | <Operations or events> |

Describe important context relationships, translations, and unresolved
ownership questions. Link to detailed domain models where they exist.

## 5. Application and module architecture

Describe the chosen architecture, layers, modules, and allowed dependency
direction. State which boundaries are logical and which are enforced by the
language, build, package, or architecture tests.

| Module or layer | Responsibility   | May depend on          | Must not depend on       |
| --------------- | ---------------- | ---------------------- | ------------------------ |
| <Name>          | <Responsibility> | <Allowed dependencies> | <Forbidden dependencies> |

Document cross-boundary interaction contracts and data ownership. Do not
assume that a logical module requires a separate service or deployment.

## 6. Runtime and deployment

Describe process boundaries, deployment units, scaling assumptions, storage,
and critical operational dependencies. Include a deployment diagram when
useful.

## 7. Security, reliability, and operations

Summarize trust boundaries, sensitive data, failure handling, observability,
backup/recovery expectations, and operational ownership. Link to detailed
security and operational documents.

## 8. Architectural rules and validation

| Rule or constraint | Scope                       | Pass criterion           | Check and cadence                                   | Owner and evidence            | Known gap     |
| ------------------ | --------------------------- | ------------------------ | --------------------------------------------------- | ----------------------------- | ------------- |
| <Rule>             | <Affected modules or flows> | <Threshold or invariant> | <Test, CI, runtime signal, or review and frequency> | <Owner and evidence location> | <Gap or none> |

## 9. Decisions, risks, and open questions

### Approved decisions

- <Decision and ADR link>

### Risks and mitigations

| Risk   | Impact   | Mitigation or owner |
| ------ | -------- | ------------------- |
| <Risk> | <Impact> | <Mitigation>        |

### Open questions

- <Question, owner, and target date>

## 10. Review history

| Date       | Reviewer       | Outcome or changes |
| ---------- | -------------- | ------------------ |
| YYYY-MM-DD | <Name or team> | <Outcome>          |
