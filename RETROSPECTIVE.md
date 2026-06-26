# Retrospective

This document will be updated throughout development. The current version captures the project workflow so far.

## AI Tools Used

- Codex for planning, documentation, code generation, refactoring, and verification.
- Web search for public Longyan Mahjong rule references.
- In-app browser verification for checking the local 3D UI.

## Development Workflow

The workflow so far:

1. Discussed the challenge requirements and selected Longyan Mahjong as the game.
2. Researched public Longyan Mahjong rule references.
3. Wrote `SPEC.md` to capture confirmed rules and game flow.
4. Built a 3D UI demo with real Three.js rendering.
5. Identified visual-quality references and added them to `TODO.md`.
6. Wrote `ARCHITECTURE.md`.
7. Split the app into rules, presentation, HUD, and 3D scene layers.
8. Added a rules engine skeleton for deal, flower replacement, gold reveal, draw, and discard.
9. Connected robot hosting and single-step controls to real game state.
10. Added README, screenshot, tests, and CI planning.

## What Worked Well

- Starting with a visual demo helped clarify table layout, tile zones, and HUD needs quickly.
- Writing `SPEC.md` before deeper implementation reduced ambiguity around tile visibility and core rules.
- Keeping the rules engine separate from Three.js made it easier to add tests.
- Browser verification exposed whether the UI was truly state-driven rather than just hardcoded.

## What Did Not Work Well

- The first 3D dependency choice included an unnecessary helper package with a heavy dependency tree.
- The first UI demo placed too much code in `App.tsx`, which made the next iteration harder until it was split.
- Local Longyan Mahjong rules have multiple public variants, so rule scope needs repeated confirmation.

## Surprises And Discoveries

- Longyan Mahjong's gold tile, flower replacement, and special wins make even a small MVP more stateful than a simple card game.
- Full robot hosting is valuable not only for demo mode, but also for testing and state-machine debugging.
- Three.js bundle size needs attention before final deployment, even for a small game.

## Estimated AI-Generated Code

Current estimate: 85-90%.

Human input has primarily guided requirements, scope, rule choices, and iteration priorities.

## Time Spent

Current rough estimate: 2-3 hours of active AI-assisted development and review.

## What I Would Do Differently Next Time

- Define a minimal deterministic scenario format before building the visual demo.
- Add tests earlier, especially around tile dealing and flower replacement.
- Keep visual demo components split from the beginning.
- Decide rule variants explicitly before implementing special actions.

## Key Lessons Learned

- AI-native development works best when documentation, implementation, and verification evolve together.
- A playable demo should become state-driven as soon as possible; otherwise it becomes a polished mockup that is hard to extend.
- Local game rules need source tracking and explicit scope boundaries.
- Robot-hosted play is a strong pattern for testing turn-based games.
