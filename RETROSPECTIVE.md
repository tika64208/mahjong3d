# Retrospective

This document captures the AI-native development workflow used for the Longyan Mahjong 3D challenge project. The game is playable locally and from GitLab Pages, and a tagged project runner is registered for default-branch test, build, and Pages deployment jobs.

## AI Tools Used

- Codex for planning, implementation, refactoring, documentation, test generation, and verification.
- Web search for public Longyan Mahjong rule references.
- In-app browser / Chrome DevTools verification for local UI review.
- Local shell commands for tests, production builds, static deployment checks, and Git operations.

## Development Workflow

1. Read the challenge requirements and selected Longyan Mahjong as the game.
2. Researched public Longyan Mahjong rules and narrowed the MVP to a focused semi-self-draw playable table.
3. Wrote `SPEC.md` to document rules, scope, lifecycle, functional requirements, and acceptance criteria.
4. Wrote `ARCHITECTURE.md` to separate rules, presentation, i18n, HUD, robot strategy, and 3D rendering.
5. Built a real Three.js / React Three Fiber table instead of CSS pseudo-3D.
6. Iterated visually from a basic table to a realistic automatic Mahjong table with wall trays, hand racks, tile-back relief, photo-style face atlases, and table hardware.
7. Implemented a TypeScript rules engine for deck creation, dealing, flower replacement, wall-head draws, wall-tail gold reveal, legal actions, scoring, settlement, and next-round flow.
8. Added robot hosting so the round can run automatically while the human controls East in practice mode.
9. Added deterministic scenario URLs for rare states such as Peng, Kong, You Jin, flower Kong, gold reroll, and wall draw.
10. Added English / Chinese UI support while keeping canonical rule labels stable.
11. Added Vitest coverage and static deployment verification.
12. Added GitLab Pages CI configuration and updated README with a one-click playable link.
13. Repeated local validation with `npm test`, `npm run deploy:check`, and browser screenshots.

## What Worked Well

- Keeping `SPEC.md`, `ARCHITECTURE.md`, implementation, and tests moving together made the project easier to steer.
- A separate rules engine made it possible to test Mahjong behavior without rendering the 3D scene.
- Deterministic scenario URLs were very effective for AI-assisted iteration because each bug report could be turned into a reproducible state.
- Robot hosting was useful both as a demo feature and as a state-machine regression tool.
- Browser screenshots and local visual checks caught layout issues that unit tests could not see.
- The skin/atlas system turned subjective visual feedback into concrete repeatable assets.
- A static deployment check script caught asset-path and bundle-size problems before CI.

## What Did Not Work Well

- Longyan Mahjong has multiple local variants, so rule scope needed repeated confirmation.
- The first UI iterations mixed too many concerns in the app shell before the code was split into clearer layers.
- Visual polish can make a prototype look more complete than the rules actually are, so TODO tracking and acceptance criteria mattered.
- GitLab Pages deployment needed an explicitly registered runner because the project initially had no active project, group, or instance runners.
- Generated GLB and SVG assets were fast for iteration, but final production-quality art would benefit from authored Blender/PBR assets.

## Surprises And Discoveries

- Longyan Mahjong's gold, flower replacement, You Jin, and Kong scoring create more state-machine complexity than expected for a "small" browser game.
- Wall geometry matters: changing from an averaged shrinking wall to a continuous wall-head / wall-tail model made the game feel more real and fixed gold-tile behavior.
- Small physical cues such as upright hands, contact shadows, tray rails, blue side bands, and table guide marks improved realism more than broad color changes.
- Runtime text on tiles looked like UI labels; generated atlas textures made the table read as physical Mahjong.
- English UI required an explicit display layer so rule logic and tile art could keep stable canonical labels.
- Deployment readiness should be tested locally even before a GitLab Runner is available.

## Estimated AI-Generated Code

Estimated AI-generated or AI-assisted code: 85-90%.

Human input primarily guided requirements, visual references, rule decisions, acceptance feedback, and iteration priority.

## Time Spent

Estimated active time: 6-8 hours of AI-assisted development, testing, visual iteration, documentation, and GitLab setup.

This excludes waiting time for GitLab Runner availability and any future optional demo video.

## What I Would Do Differently Next Time

- Create the GitLab repository and deployment pipeline at the start, before the UI grows.
- Define the minimum playable rule variant earlier and explicitly mark all local variants as out of scope or future work.
- Start with deterministic scenario fixtures before building many visual states.
- Keep React controller, HUD, rules, and 3D scene layers separate from the first implementation pass.
- Add visual regression screenshots for key viewports once the table layout stabilizes.
- Treat "one-click playable" as a release gate, not a late bonus.

## Key Lessons Learned

- AI-native development works best when each iteration includes specification, code, verification, and documentation.
- A playable game should become state-driven as early as possible; otherwise a polished mockup becomes hard to extend.
- Deterministic states are a strong collaboration pattern for AI tools because they make visual and rules bugs reproducible.
- Robot hosting is a high-leverage pattern for turn-based game development.
- Static deployment needs its own local verification because asset paths, chunk sizes, and missing docs assets are easy to miss.
- The README should keep one-click play, local setup, CI status, and known limitations separate so reviewers can quickly tell what is playable now versus what remains future work.

## Current Remaining Gaps

- Keep the registered GitLab Runner online for future default-branch Pages refreshes.
- Re-check the GitLab Pages link after deployment or CI configuration changes.
- Complete advanced Longyan scoring variants and additional local-rule edge cases.
- Replace generated/demo visual assets with higher-fidelity authored assets if time allows.
- Record the optional 3-5 minute demo video after final demo feedback.
