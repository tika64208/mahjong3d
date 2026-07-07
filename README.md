# Jed Wu Longyan Mahjong 3D

A browser-based 3D Longyan Mahjong game built for the AI-Native Development Challenge.

The project is a playable prototype: it uses a real WebGL 3D engine, a TypeScript rules engine, robot-hosted opponents, photo-style Mahjong tile textures, and a static deployment target so reviewers can play online without cloning the repository.

## Play Online

[Play Longyan Mahjong 3D on GitHub Pages](https://tika64208.github.io/mahjong3d/?mode=play&skin=photo-reference)

The link opens practice mode directly with the photo-reference tile skin. If GitHub Pages shows a 404, wait for the `Deploy GitHub Pages` workflow on the default branch to finish and retry.

Alternate GitLab Pages host:

[http://jed-wu-longyanmahjong3d-cef776.pages.git.ringcentral.com/?mode=play&skin=photo-reference](http://jed-wu-longyanmahjong3d-cef776.pages.git.ringcentral.com/?mode=play&skin=photo-reference)

## Project Overview

This repository documents and demonstrates a complete AI-native development lifecycle:

- Requirements and Longyan Mahjong rule research
- Specification and scope definition
- Architecture and UI design
- 3D implementation with iterative visual tuning
- Rules-engine implementation
- Automated tests and static deployment validation
- Documentation and retrospective notes

The goal is not to create the most sophisticated Mahjong engine. The goal is to show how an engineer can partner with AI tooling to move from an idea to a playable, documented, one-click static game.

## Game Description

The game implements a focused Longyan Mahjong practice table:

- 144-tile Mahjong set
- Four seats: East, South, West, North
- One human-controlled seat with three robot-hosted opponents
- No Chi
- Peng and Kong support
- Opening deal, flower replacement, and gold reveal
- Semi-self-draw rule direction: no discard Hu in the playable rule set
- Self-draw Hu, You Jin, Double You, Triple You, Kong scoring, flower-Kong scoring, and draw settlement
- Winner becomes next dealer; wall draw keeps the current dealer
- English / Chinese UI, with English as the default

Practice mode starts from a realistic opening flow:

1. Open the table.
2. Roll dice to decide the dealer.
3. Dealer rolls dice to determine the wall cut and gold/draw position.
4. Deal tiles from the wall head in Mahjong batches.
5. Replace flowers.
6. Reveal gold from the wall tail and keep that gold tile fixed.
7. Continue normal play, drawing from the wall head.

## Current Features

- Real 3D automatic Mahjong table rendered with Three.js and `@react-three/fiber`
- Photo-reference Mahjong tile-face atlas and bump atlas
- Blue-backed wall and hidden-hand tile materials
- 3D hand racks, wall trays, discard areas, meld groups, flowers, and center dice console
- Clickable 3D hand tiles for human discard selection
- Compact practice HUD and collapsible developer console
- Robot hosting, hosted speed controls, single-step, pause/resume, and finish-round automation
- Deterministic demo scenarios for response, Peng, Kong, rob Kong, Hu, three-gold, Qiang Jin, You Jin, flower Kong, gold reroll, and wall draw
- Rule tests for deck creation, deal flow, flower replacement, gold reveal, legal actions, robot choices, scoring, and settlement
- Static GitHub Pages and GitLab Pages deployment pipelines

## Challenge Deliverables

Required files for the AI-Native Development Challenge:

- [README.md](README.md): overview, game description, screenshots, setup, run, and deployment instructions
- [SPEC.md](SPEC.md): game rules, scope, functional requirements, and acceptance criteria
- [ARCHITECTURE.md](ARCHITECTURE.md): technology stack, architecture, design decisions, AI tooling, and agent workflow
- [RETROSPECTIVE.md](RETROSPECTIVE.md): AI tools used, workflow, what worked, what did not work, surprises, AI-generated-code estimate, time spent, lessons learned, and next-time improvements

Supporting project files include source code, generated visual assets, screenshots, tests, CI/CD configuration, and static deployment verification scripts.

## Screenshots

Playable 3D table cover:

![Playable 3D Mahjong table cover](docs/screenshots/ui-demo.png)

Rob-kong response-window reference:

![Rob-kong response demo](docs/screenshots/rob-kong-response.png)

Three-gold hand reference:

![Three-gold hand demo](docs/screenshots/three-gold-settlement.png)

Semi-self-draw special-response reference:

![Qiang Jin response demo](docs/screenshots/qiang-jin-response.png)

Wall-draw settlement reference:

![Wall-draw settlement demo](docs/screenshots/wall-draw-settlement.png)

## Tech Stack

- Vite
- React
- TypeScript
- Three.js
- `@react-three/fiber`
- Vitest
- GitHub Pages
- GitLab Pages

## Setup

```bash
npm install
```

## Run Locally

```bash
npm run dev
```

Then open:

```text
http://localhost:5173/
```

Useful local URLs:

```text
http://localhost:5173/?mode=play
http://localhost:5173/?mode=play&lang=zh
http://localhost:5173/?mode=play&skin=photo-reference
http://localhost:5173/?scenario=east-rob-kong&skin=photo-reference
http://localhost:5173/?scenario=east-three-gold&skin=photo-reference
http://localhost:5173/?scenario=east-qiang-jin&skin=photo-reference
http://localhost:5173/?scenario=east-self-hu
http://localhost:5173/?scenario=east-you-jin
http://localhost:5173/?scenario=gold-flower-reroll
http://localhost:5173/?scenario=wall-draw
```

## Scripts

```bash
npm run challenge:check
npm test
npm run build
npm run deploy:check
npm run preview
```

Asset regeneration commands:

```bash
npm run assets:faces
npm run assets:photo-faces
npm run assets:glb
```

`npm run challenge:check` runs the full local challenge gate: tests plus static deployment checks.

`npm run deploy:check` runs the production build and verifies that:

- `dist/index.html` exists
- local asset references are present
- production asset paths are relative for GitHub Pages and GitLab Pages project subpaths
- JavaScript chunks stay within the current static-deploy bundle budgets
- the 3D scene remains lazy-loaded
- README screenshot files exist

## Deployment

The Vite config uses relative asset paths:

```ts
base: "./"
```

That allows the game to run from a project subpath on GitHub Pages or GitLab Pages instead of requiring a domain root.

### GitHub Pages

GitHub Pages deployment is configured in `.github/workflows/pages.yml`.

On every push to `main`, GitHub Actions:

1. installs dependencies with `npm ci`
2. runs `npm run deploy:check`
3. publishes `dist/` to the `gh-pages` branch

Repository:

[https://github.com/tika64208/mahjong3d](https://github.com/tika64208/mahjong3d)

HTTPS remote:

```text
https://github.com/tika64208/mahjong3d.git
```

Playable URL:

[https://tika64208.github.io/mahjong3d/?mode=play&skin=photo-reference](https://tika64208.github.io/mahjong3d/?mode=play&skin=photo-reference)

To refresh GitHub Pages manually:

```bash
git push github main
```

You can also trigger **Deploy GitHub Pages** from the repository Actions tab.

### GitLab Pages

GitLab Pages deployment is configured in `.gitlab-ci.yml`.

Pipeline stages:

1. `test`: runs `npm test`
2. `build`: runs `npm run deploy:check` and stores `dist/`
3. `pages`: rebuilds/verifies, moves `dist/` to GitLab's required `public/` artifact directory, and exposes the `gitlab-pages` environment using `$CI_PAGES_URL`

CI jobs use the project runner tag `jed-wu-longyanmahjong3d`. A runner with that tag must be online for the pipeline to leave the pending state.

Repository:

[https://git.ringcentral.com/rc-ai-learning/jed-wu-longyanmahjong3d](https://git.ringcentral.com/rc-ai-learning/jed-wu-longyanmahjong3d)

SSH remote:

```text
git@git.ringcentral.com:rc-ai-learning/jed-wu-longyanmahjong3d.git
```

Playable URL:

[http://jed-wu-longyanmahjong3d-cef776.pages.git.ringcentral.com/?mode=play&skin=photo-reference](http://jed-wu-longyanmahjong3d-cef776.pages.git.ringcentral.com/?mode=play&skin=photo-reference)

If the pipeline is pending or stuck, confirm that a project, group, or instance GitLab Runner with the `jed-wu-longyanmahjong3d` tag is online, then rerun the default-branch pipeline.

## Project Structure

```text
src/
  App.tsx                         React controller and mode orchestration
  components/hud/                 React HUD and developer console
  components/scene/               Three.js / react-three-fiber table scene
  game/                           Rules engine, scoring, win checks, scenarios, tests
  i18n/                           English / Chinese display adapter
  assets/                         Tile atlases, PBR textures, GLB models
scripts/                          Asset generation and static build verification
docs/screenshots/                 README screenshots
SPEC.md                           Rules, scope, requirements, acceptance criteria
ARCHITECTURE.md                   Stack, architecture, design decisions, AI workflow
RETROSPECTIVE.md                  AI-native workflow lessons learned
TODO.md                           Remaining tasks and release notes
```

## Documentation

- [SPEC.md](SPEC.md)
- [ARCHITECTURE.md](ARCHITECTURE.md)
- [RETROSPECTIVE.md](RETROSPECTIVE.md)
- [TODO.md](TODO.md)

## Status

The game is playable locally and from the GitHub Pages link above. The remaining work is mostly refinement:

- More Longyan scoring variants and edge-case rules
- Higher-fidelity 3D assets and animations
- Final retrospective polish after any last demo feedback
