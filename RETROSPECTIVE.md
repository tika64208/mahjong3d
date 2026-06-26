# Retrospective

This document will be finalized after GitLab Pages or GitDocs deployment. The current version captures the end-to-end local development workflow and the remaining release gap.

## AI Tools Used

- Codex for planning, documentation, code generation, refactoring, and verification.
- Web search for public Longyan Mahjong rule references.
- In-app browser verification for checking the local 3D UI.
- Local shell commands for tests, production builds, static deployment checks, and Git history.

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
10. Added Hu detection, discard responses, Peng, open Kong, concealed Kong, added Kong, rob-kong, three-gold, opening Qiang Jin, MVP settlement, and next-round flow.
11. Added deterministic scenarios for response windows, self-Hu, three-gold, Qiang Jin, rob-kong, and wall-draw settlement.
12. Added clickable 3D hand tiles, hover/selected affordances, response popup countdown, hosting controls, compact logs, and per-seat status badges.
13. Added README, screenshots, Vitest coverage, Vite build optimization, and GitLab Pages CI configuration.
14. Added You Jin / Double You / Triple You MVP state, actions, settlement win types, deterministic tests, and shareable upgrade demo scenarios based on researched rule references.
15. Verified the local release path with `npm test`, `npm run build`, `npm run verify:static`, and browser screenshots.
16. Created the GitLab remote, pushed `main`, and confirmed the remote default branch is `main`.
17. Checked the GitLab pipeline and CI/CD runner settings from a logged-in GitLab session.
18. Added a skin-management slice so realistic visual references can be compared through selectable texture collections instead of one-off material edits.

## What Worked Well

- Starting with a visual demo helped clarify table layout, tile zones, and HUD needs quickly.
- Writing `SPEC.md` before deeper implementation reduced ambiguity around tile visibility and core rules.
- Keeping the rules engine separate from Three.js made it easier to add tests.
- Browser verification exposed whether the UI was truly state-driven rather than just hardcoded.
- Deterministic scenario URLs were one of the strongest AI-native patterns: they gave the agent and reviewer repeatable ways to inspect rare states such as rob-kong and wall-draw settlement.
- Robot-hosted play made the game useful before the human interaction model was complete, and later became a regression tool for the turn loop.

## What Did Not Work Well

- The first 3D dependency choice included an unnecessary helper package with a heavy dependency tree.
- The first UI demo placed too much code in `App.tsx`, which made the next iteration harder until it was split.
- Local Longyan Mahjong rules have multiple public variants, so rule scope needs repeated confirmation.
- The project can look visually advanced while still hiding rule gaps; keeping a visible `TODO.md` helped separate demo polish from rules completeness.
- GitLab Pages deployment is blocked until a runner is available: the latest pipeline is pending/stuck because the project, group, and instance currently show zero active runners.
- Scripted GLB generation is useful for proving the asset-loading path, but it is not a substitute for final Blender-authored production assets.

## Surprises And Discoveries

- Longyan Mahjong's gold tile, flower replacement, and special wins make even a small MVP more stateful than a simple card game.
- Full robot hosting is valuable not only for demo mode, but also for testing and state-machine debugging.
- Three.js bundle size needs attention before final deployment, even for a small game.
- A static deployment check script is cheap insurance for GitLab Pages because it catches absolute asset paths and missing README screenshots before CI.
- UI screenshots should be regenerated after changing scenario controls; otherwise documentation can drift even when tests pass.
- Separating GLB geometry from PBR map assignment lets the implementation improve visual fidelity without coupling the rules layer to asset details.
- Replacing runtime font-drawn tile labels with a non-text atlas made the Mahjong table feel more like a physical set without changing game-state semantics.
- Turning visual style into a skin registry made iteration cleaner: a photo-inspired blue-backed set can coexist with the darker gold-accented set, and reviewers can switch between them from the same scenario URL.
- Real photo references are most useful when translated into concrete scene constraints: "blue tile backs" became a skin, "four double-layer walls" became two-tile wall stacks, and "traditional tile faces" became vector atlas requirements.
- For Mahjong tile faces, deterministic SVG path generation was more controllable than a one-off AI image: the result can translate photo references into reusable dot palettes, segmented bamboo paths, brush-style Wan strokes, and porcelain face shading while regenerating cleanly.
- Small physical cues matter: wrapping tile-back color onto side bands improved the wall and hidden hands more than another broad color pass would have.
- Table guide lines were another high-leverage realism cue because they give wall stacks and discard grids a physical reference on the felt.
- Wall trays made the table feel more like an automatic Mahjong machine because the wall now has a physical channel, not just guide marks.
- Changing the main hand from flat tiles to upright rack placement improved the table read because Mahjong realism depends on tile posture as much as texture quality.
- Layering small hardware details and physical table objects over the GLB table was faster than regenerating the whole model and still improved the automatic-table read.
- Restyling the right-side HUD as a control console helped the 2D overlay feel like part of the table instead of a separate web dashboard.
- Expanding the skin model beyond tile colors was necessary: a realistic Mahjong reference needs table-frame material, trim material, center-console geometry, and lighting to change together.

## Estimated AI-Generated Code

Current estimate: 85-90%.

Human input has primarily guided requirements, scope, rule choices, and iteration priorities.

## Time Spent

Current rough estimate: 4-5 hours of active AI-assisted development, review, browser verification, and documentation.

This excludes the pending GitLab Runner setup, Pages/GitDocs pipeline troubleshooting, and optional demo video.

## What I Would Do Differently Next Time

- Define a minimal deterministic scenario format before building the visual demo.
- Add tests earlier, especially around tile dealing and flower replacement.
- Keep visual demo components split from the beginning.
- Decide rule variants explicitly before implementing special actions.
- Treat deployment as a first-class requirement earlier by creating the remote repository and Pages pipeline before the feature set grows.
- Create a small scenario manifest format instead of hand-written scenario factory functions once there are more than a few scripted states.

## Key Lessons Learned

- AI-native development works best when documentation, implementation, and verification evolve together.
- A playable demo should become state-driven as soon as possible; otherwise it becomes a polished mockup that is hard to extend.
- Local game rules need source tracking and explicit scope boundaries.
- Robot-hosted play is a strong pattern for testing turn-based games.
- For AI-native game development, deterministic URLs plus browser screenshots are more useful than screenshots alone because they let the next iteration reproduce the state.
- Keep the public README honest: separate "locally verified" from "deployed and one-click playable" until the GitLab Pages link exists.

## Current Remaining Gaps

- Add or enable an active GitLab Runner for the project, group, or instance.
- Verify the GitLab Pages or GitDocs pipeline after the runner is available.
- Replace the pending playable-link placeholder in `README.md` with the real deployed URL.
- Complete advanced Longyan scoring, Qiang Jin edge cases, and rule-preset edge cases around passing You Jin states.
- Replace generated/demo GLB assets with authored Blender GLB/PBR assets and richer action animations if time allows.
