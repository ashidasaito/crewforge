# How Kiro was used to build CrewForge

This is an honest account of the Kiro workflow behind this project, written for the Kiroween 2026 judges. It describes what actually happened — not what would sound impressive.

## Spec-driven development (the core of the build)

Before any feature code was written, the build followed Kiro's spec workflow:

1. **Requirements first.** Each feature got a spec in `.kiro/specs/<name>/` with `requirements.md` written in EARS notation ("WHEN [condition] THE SYSTEM SHALL [behavior]"), so every behavior had an acceptance condition before implementation started.
2. **Design second.** `design.md` recorded the component breakdown, data flow, error handling, and testing strategy for each spec.
3. **Tasks third.** `tasks.md` broke each spec into small, checkable implementation tasks, and the build worked through them in order.

Three specs were written and followed:

| Spec | What it covers |
|---|---|
| `crew-forge` | Agent CRUD, task CRUD, assignment rules, filter + search |
| `office-dashboard` | Agent cards, task board, activity feed, office map, stats, sim controls |
| `demo-mode` | Seed data, guided tour, export/import/reset, empty state |

The specs are plain Markdown, committed in `.kiro/specs/`, and they are the reason the three builders could work in parallel without stepping on each other: the data model and the component contracts were settled before the first component was written.

## Steering docs

`.kiro/steering/` carries the lasting project context that every session loads:

- `product.md` — what CrewForge is, who it is for, the true office story, and the non-goals.
- `tech.md` — the stack (Vite + React + TypeScript strict), the commands, and the hard constraints (single state owner, pure simulation engine, no network at runtime, English everywhere).
- `structure.md` — the directory layout, the component contracts, the CSS class system, and the stable DOM ids the demo tour targets.

A root `AGENTS.md` mirrors the same rules for any agent tool that opens the repo (Kiro reads it as an always-included steering file).

## Kiro IDE on the founder's laptop — what actually happened

The 4,000 free Kiroween credits were redeemed on the founder's Kiro account (Free plan, GitHub sign-in). On 1 December 2026, Kiro IDE was installed on the founder's laptop, signed in via GitHub (@ashidasaito), and the repo was cloned fresh. Kiro then ran the specs against the production build:

- Demo tour end to end (demo-mode task 8). Production build in headless Chrome at 1280x720 with fresh localStorage: all 6 tour steps switched to the right view and highlighted the matching target; step 3 forged Bolt, step 4 created and assigned "Ship the demo feature", step 5 saved 4x speed, step 6 moved a task from Doing to Done; 0 page errors, 0 console errors.

- Export, import, reset (demo-mode tasks 5 to 7). Export exact; import of an exported file restores exactly (14 agents, 16 tasks); an edited export works (13 agents). Seven invalid files were refused with "That file is not a valid CrewForge export." and the state was unchanged. Reset and empty state work.

- Two real bugs found and fixed. Import accepted malformed agent and task elements and crashed the app to a blank page; fixed by validating the full state shape in src/store.ts (import and loadState), with a seed fallback for bad localStorage data. Moving a task back to To Do kept a stale assignee; fixed in src/sim.ts by clearing the assignee. A minor finding: the effort field showed the browser's native validation bubble; fixed with inline validation in src/components/TaskForm.tsx. All three fixes were re-verified (build passes with zero errors; 17 additional malformed files refused; empty-state "Load the demo crew" now loads the seed directly with a toast).

- All 24 spec tasks ticked. demo-mode, crew-forge, and office-dashboard are each 8/8 complete. Commit 9432eeb ("Mark all spec tasks complete; fix Import validation, board move to To Do, and effort validation (Kiro IDE verified)") was pushed to main the same evening via Git Credential Manager browser sign-in.

The Kiro web agent was also tried the same day and could not run anything: its sandbox blocks the npm registry and the live site (0.88 credits used, no files changed). The IDE pass above is the real Kiro-driven verification.

## Agent hooks

One hook is committed in `.kiro/hooks/build-on-source-edit.json` (schema v1, per the official Kiro Hooks documentation at https://kiro.dev/docs/hooks/): after the agent saves or edits a source file under `src/`, Kiro runs `npm run build` in the project root, so TypeScript errors surface immediately instead of at demo time. The file is valid JSON matching the documented schema (`version: "v1"`, `PostFileSave` trigger, a path-regex matcher for `src/` TypeScript/CSS files, a `command` action), and the command it invokes passes in this repo. The hook itself runs inside Kiro IDE/CLI on the founder's laptop — it was not executed on the build VM, which has no Kiro install. Whether a hook-triggered build has fired inside a Kiro session is not confirmed; during the IDE pass the build was run explicitly and passes.

## What Kiro did NOT do

- Kiro did not invent the product: the concept, the office story, and the seed data come from the founder's real office.
- No vibe coding: no feature was built from a bare prompt without a spec. Where the implementation deviated from a spec, the spec was updated first.
- No MCP servers, custom agents, or property-based testing were used in this build. One agent hook (build-on-source-edit, above) is now committed. Those are real Kiro features we did not need beyond that one; claiming more would be dishonest.

## Compared to vibe coding

Writing requirements in EARS before touching code forced the hard decisions early — the division-matching rule for assignment, what happens when an agent's division changes mid-task, how a blocked agent resumes. In a pure vibe-coding flow those edge cases surface as bugs during the demo; here they were acceptance criteria before the code existed. The specs also made parallel work possible: three builders, one data model, zero merge conflicts on the contract.
