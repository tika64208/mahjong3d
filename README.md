# Jed Wu Longyan Mahjong 3D

A browser-based 3D Longyan Mahjong game built for the AI-Native Development Challenge.

The project is currently in the playable-prototype stage: the table is rendered with a real WebGL 3D engine, the UI is driven by an initial rules state machine, and all four seats can be robot-hosted to step through the current deal/draw/discard flow.

## Project Overview

This project explores an AI-native development workflow end to end:

- Requirements and rule research
- Specification
- Architecture design
- 3D UI prototyping
- Rules engine skeleton
- Testing
- Documentation
- Deployment planning
- Iteration and retrospective writing

The intended final result is a one-click playable GitLab Pages or GitDocs game.

## Game Description

The game is based on the confirmed core Longyan Mahjong rules:

- 144 tiles
- Four seats: East, South, West, North
- No Chi
- Peng and Kong
- Flower replacement
- Gold tile reveal
- Robot hosting for all four seats
- Static frontend deployment

The current implementation supports:

- Deterministic 144-tile deck creation
- Four-player deal
- Opening flower replacement
- Flower Kong scoring for `春夏秋冬` and `梅兰竹菊`
- Gold reveal
- Gold reveal rerolls flower indicators and assigns those flowers to the dealer
- White dragon replacement for the original gold tile in win checks
- Draw and discard loop
- Basic standard-hand and seven-pairs Hu detection with pattern-tagged settlement
- Gold wildcard win checks, including edge-wait sequence completion and gold-completed seven pairs
- Three-gold instant Hu
- Opening Qiang Jin instant win
- You Jin declaration when gold forms one half of the winning pair
- Double You and Triple You upgrade flow after drawing and discarding another gold
- Double You / Triple You restrictions for Peng, open Kong, ordinary self-Hu, discard Hu, and rob-kong Hu
- Kong-replacement self-Hu exceptions under Double You / Triple You restrictions
- Self Hu and discard Hu state transitions
- Discard response window for Hu / Peng / open Kong / Pass
- Hu / open-Kong / Peng priority arbitration for discard responses
- Engine-level guard against out-of-turn or unoffered discard-response actions
- Basic Peng, open Kong, concealed Kong, and added Kong claims
- Added-Kong lockout after passing an available open Kong by choosing Peng
- Rob-kong Hu response after added Kong
- Longyan base win scoring table for discard Hu, self-draw, rob-kong Hu, Qiang Jin, You Jin, Double You, three-gold, and Triple You
- MVP Kong scoring for open Kong, concealed Kong, and added Kong
- Human response popup with countdown auto-pass
- 3D tabletop response cue for discard, rob-kong, and opening special-win response windows
- Temporary responding discard tile remains visible in the discarder river slot until responses resolve
- 3D latest-action source trail from the acting seat toward the table center
- Click-selectable 3D hand tiles for human discard
- HUD discard button confirms the selected 3D hand tile instead of defaulting to the first tile
- HUD discard hint for selected 3D hand tiles
- Subtle 3D playable-tile cues with hover and selected states
- Deterministic response demo scenario
- In-HUD deterministic scenario switcher
- Deterministic Peng flow demo scenario
- Deterministic open-Kong scoring demo scenario
- Deterministic seven-pairs Hu settlement demo scenario
- Deterministic gold-completed seven-pairs Hu demo scenario
- Deterministic concealed-Kong scoring demo scenario
- Deterministic added-Kong scoring demo scenario
- Deterministic Double You upgrade demo scenario
- Deterministic Triple You upgrade demo scenario
- Deterministic Double You Hu settlement demo scenario
- Deterministic Triple You Hu settlement demo scenario
- Deterministic flower Kong scoring demo scenario
- Deterministic gold-flower reroll demo scenario
- Replay import/export helpers for deterministic action traces
- MVP win/draw/Kong score settlement, dealer continuation, dealer rotation, and next-round flow
- Settlement panel with per-seat score deltas and scoring reasons
- Settlement auto-reveal for robot private hands and concealed Kongs
- Persistent 3D settlement cue for Hu and wall-draw showdown states
- Immediate score-delta log entries for Kong and flower-Kong scoring
- Full robot hosting
- Per-seat hosting status badges and toggles
- Robot discard heuristic that preserves sequences, pairs, triplets, and gold while preferring safer public-visible discards
- Robot discard heuristic protects White when it can represent the original gold tile
- Conservative robot Peng/open-Kong heuristic that can pass low-value sequence-supporting claims
- Hosted robot speed controls
- Pause, resume, and single-step controls
- Compact action history chips
- Right-side HUD styled as a compact automatic-table control console with light bars and pressed controls
- Visible gold tile indicator
- HUD gold tile preview uses the selected Mahjong face atlas instead of drawing text inside a mini tile
- Dedicated 3D gold-reveal cue when the gold tile is flipped
- Animated current-player table focus ring
- Animated 3D action cue for draw, discard, Peng, Kong, Hu, and Pass feedback
- Basic 3D tile drop-in and position-smoothing animation when tile zones change
- Debug reveal toggle for robot private hands and concealed Kongs
- 3D table, wall, hands, flowers, meld/discard zones, and visibility rules
- Traditional-style non-text Mahjong tile-face atlas for suits, winds, dragons, and flowers, with real-reference porcelain faces, target-ring Tong dots, capsule Tiao bars, bird-style 1 Tiao, engraved wind paths, and heavier brush-style Wan markings
- Enlarged face-up tile texture coverage plus a dedicated monochrome bump atlas so markings read as shallow engraved ink instead of a small flat label panel
- HUD tile-texture previewer for switching between skin face atlases, viewing the full color / bump atlas, and checking single-tile samples while tuning realistic tile art
- Rounded 3D Mahjong tile bodies with ivory side faces, separate face panels, subtle inset face-rim highlights, bump-driven ink grooves, and light glaze / scratch overlays on visible faces
- Main-player hand now stands upright on a physical rack, and all four private-hand areas sit in table-matched hand rails with per-tile slot grooves
- Main-player drawn tile now has a separate right-side rack dock / empty slot, matching the real-table habit of keeping the just-drawn tile apart from the main hand
- Hidden tiles, walls, and real-table face-up tile sides include colored back-wrap bands plus ivory/blue side layer seams, so blue-backed sets read as layered physical Mahjong tiles
- Soft per-tile contact shadows under hands, discards, melds, and wall tiles so pieces feel seated on the table
- Public melds and concealed Kongs render as physical 3-/4-tile groups with small gaps and low table-matched trays instead of one continuous mechanical row
- Stable micro-offsets and tiny yaw variation for discarded tiles so the river reads hand-placed rather than mechanically perfect
- Real-table-style double-layer Mahjong wall layout using compact two-tile stacks
- Continuous draw-wall depletion instead of four-side average shrinking, with a small wall-break marker at the current draw head
- Wall trays with dark recessed bases, trim rails, end-stop blocks, and soft shadows under each remaining wall segment
- Static GLB table model and GLB hidden tile-back relief model with raised gold accents
- Static PBR-style table felt, wood grain, brushed gold trim, hidden tile-back maps, and focused table lighting
- Visible room environment with wood-textured floor, table pedestal shadow, side walls, baseboards, and a warm background light band
- Subtle felt wear overlay with low-opacity scuffs and discard-area nap marks
- Felt guide-line overlay for wall lanes, center discard boundaries, and corner alignment ticks
- Shallow table-matched discard mats under each player's river, with low rails and subtle internal slot grooves around the 6-by-3 discard grid
- Automatic-table hardware details: side control panels with display windows, status lights, screw heads, button recesses, corner service caps, molded rail grooves, and rail seam marks
- Raised inner rubber rail / cushion ring around the felt so the table edge reads like a real automatic Mahjong table
- Real-table outer rim details with molded bevel strips, player arm-rest panels, dark recessed hand slots, and screw heads
- Recessed rail cup holders / small storage wells on the table frame corners
- Central automatic-table control disk with raised buttons, rounded 3D dice pips, dealer wind-position lights, transparent dice well cover, blue LED glow, and screw heads
- Four edge-mounted wind-position plaques with lit wind pips and a raised dealer badge, so seat wind and dealer state read as physical table hardware
- Lower table-side default camera for the real-table skin, with tighter orbit limits so the first view feels closer to sitting at a Mahjong table
- `照片牌面` is now the default skin, so opening the app without URL parameters starts with the image-cropped real-tile face atlas
- Mahjong skin manager with selectable texture collections, currently including `照片牌面`, `翡翠金边`, and a real-table-inspired `蓝背实战` set
- `照片牌面` now inherits the same real-table camera, lighting, table hardware, blue-backed tile side layers, and material tuning as `蓝背实战`
- `蓝背实战` skin now swaps the whole table look: dedicated real-table face atlas, light automatic-table frame, silver-gray trim, brighter room lighting, green felt, molded blue-plastic tile backs, and a central automatic Mahjong console

Full Longyan scoring and some rule-preset edge cases are still in progress.

## Screenshot

Main 3D table:

![3D Mahjong UI demo](docs/screenshots/ui-demo.png)

Rob-kong response window:

![Rob-kong response demo](docs/screenshots/rob-kong-response.png)

Three-gold settlement:

![Three-gold settlement demo](docs/screenshots/three-gold-settlement.png)

Qiang Jin response window:

![Qiang Jin response demo](docs/screenshots/qiang-jin-response.png)

Wall-draw settlement:

![Wall-draw settlement demo](docs/screenshots/wall-draw-settlement.png)

## Tech Stack

- Vite
- React
- TypeScript
- Three.js
- `@react-three/fiber`
- Vitest
- GitLab Pages target deployment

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

The right-side HUD includes an `演示场景` switcher for the normal round, response window, Peng, open Kong, self-Hu, seven-pairs Hu, gold-completed seven-pairs Hu, concealed Kong, added Kong, You Jin, Double You, Triple You, Double You Hu, Triple You Hu, flower Kong, gold-flower reroll, three-gold, Qiang Jin, rob-kong, and wall-draw demos.

To open the deterministic response-window demo:

```text
http://localhost:5173/?scenario=east-response
```

To open a deterministic Peng flow demo:

```text
http://localhost:5173/?scenario=east-peng
```

To open a deterministic open-Kong scoring demo:

```text
http://localhost:5173/?scenario=east-open-kong
```

To open a deterministic self-Hu settlement demo:

```text
http://localhost:5173/?scenario=east-self-hu
```

To open a deterministic seven-pairs Hu settlement demo:

```text
http://localhost:5173/?scenario=east-seven-pairs
```

To open a deterministic gold-completed seven-pairs Hu demo:

```text
http://localhost:5173/?scenario=east-gold-seven-pairs
```

To open a deterministic concealed-Kong scoring demo:

```text
http://localhost:5173/?scenario=east-concealed-kong
```

To open a deterministic added-Kong scoring demo:

```text
http://localhost:5173/?scenario=east-added-kong
```

To open a deterministic three-gold instant Hu demo:

```text
http://localhost:5173/?scenario=east-three-gold
```

To open a deterministic You Jin declaration demo:

```text
http://localhost:5173/?scenario=east-you-jin
```

To open a deterministic Double You upgrade demo:

```text
http://localhost:5173/?scenario=east-double-you
```

To open a deterministic Triple You upgrade demo:

```text
http://localhost:5173/?scenario=east-triple-you
```

To open a deterministic Double You Hu settlement demo:

```text
http://localhost:5173/?scenario=east-double-you-hu
```

To open a deterministic Triple You Hu settlement demo:

```text
http://localhost:5173/?scenario=east-triple-you-hu
```

To open a deterministic flower Kong scoring demo:

```text
http://localhost:5173/?scenario=east-flower-kong
```

To open a deterministic gold-flower reroll demo:

```text
http://localhost:5173/?scenario=gold-flower-reroll
```

To open a deterministic Qiang Jin response demo:

```text
http://localhost:5173/?scenario=east-qiang-jin
```

To open a deterministic rob-kong response demo:

```text
http://localhost:5173/?scenario=east-rob-kong
```

To open a deterministic wall-draw settlement demo:

```text
http://localhost:5173/?scenario=wall-draw
```

The right-side HUD also includes a `麻将皮肤` selector. `照片牌面` is the default, so no `skin` parameter is needed for the image-cropped real-tile atlas. The selected skin is stored in the URL when using an alternate visual reference:

```text
http://localhost:5173/?scenario=east-self-hu&skin=jade-gold
```

## Build

```bash
npm run build
```

Regenerate committed demo assets after changing the scripted model source:

```bash
npm run assets:faces
npm run assets:photo-faces
npm run assets:glb
```

`npm run assets:photo-faces` reads `src/assets/source/photo-tile-reference.jpeg` by default and regenerates the `照片牌面` color and bump atlases. The crop script uses equal-size 9-by-4 source blocks calibrated from the tile corner intersections visible in the reference sheet, then maps repeated source tiles to the clearest representative face for each Mahjong label. Pass another image path as the first argument to recrop a replacement reference sheet.

The static build is emitted to `dist/`.

To run the production build plus static deployment checks:

```bash
npm run deploy:check
```

This verifies that `dist/index.html` exists, all referenced local assets are present, production asset paths are relative for GitLab Pages subpaths, JavaScript chunks stay within the current static-deploy bundle budgets, the 3D scene remains in a lazy-loaded chunk, and README screenshots are available.

## Test

```bash
npm test
```

## Deployment

GitLab Pages deployment is configured through `.gitlab-ci.yml`.

The production build uses relative asset paths (`base: "./"` in `vite.config.ts`) so the game can run from a GitLab Pages project subpath instead of only from a domain root.

CI runs `npm test` and `npm run deploy:check`. The Pages job then moves `dist/` into GitLab's `public/` artifact directory.

GitLab repository:

```text
https://git.ringcentral.com/rc-ai-learning/jed-wu-longyanmahjong3d
```

Configured SSH remote:

```text
git@git.ringcentral.com:rc-ai-learning/jed-wu-longyanmahjong3d.git
```

The local `main` branch has been pushed and tracks `origin/main`.

Playable link:

```text
Pending GitLab Runner availability.
```

Candidate internal GitLab Pages URL after the Pages job can run:

```text
https://rc-ai-learning.pages.git.ringcentral.com/jed-wu-longyanmahjong3d/
```

Current GitLab deployment status:

- GitLab pipelines for this project are pending / stuck until a runner is available.
- GitLab job message: `This job is stuck because you don't have any active runners that can run this job.`
- CI/CD settings show `Project runners 0`, `Group runners 0`, and `Instance runners 0`.
- The RingCentral GitLab Pages host redirects unauthenticated requests through GitLab OAuth, so the final playable link should be verified from a logged-in RingCentral GitLab session after a runner is available.

## Current Status

Completed:

- `SPEC.md`
- `ARCHITECTURE.md`
- Initial 3D UI demo
- Static PBR-style table material and lighting pass
- Rules engine skeleton
- Basic Hu detection
- Pattern-tagged standard and seven-pairs Hu settlement
- Gold wildcard edge-wait sequence and gold-completed seven-pairs coverage
- Three-gold instant Hu
- Opening Qiang Jin instant win
- You Jin declaration
- Double You / Triple You upgrade and settlement win types
- Double You / Triple You table restrictions for other-player responses
- Kong-replacement self-Hu exceptions under Double You / Triple You restrictions
- White dragon replacement in win checks
- Discard response window
- Hu / open-Kong / Peng priority arbitration for discard responses
- Engine-level discard-response action ownership checks
- Human response popup with countdown
- 3D tabletop response cue for current responder, response source, and response tile
- Temporary responding discard tile in the discarder river slot before Pass commits it
- 3D latest-action source trail for discard, Peng, Kong, Hu, and Pass cues
- Basic Peng, open Kong, concealed Kong, and added Kong actions
- 3D hand selection as the human discard source, with the HUD discard action acting as confirmation
- HUD discard hint for selected 3D hand tiles
- Subtle 3D playable-tile cues with hover and selected states
- Added-Kong lockout after passing an available open Kong by choosing Peng
- Rob-kong Hu response after added Kong
- Longyan base win scoring table with dealer doubling, discard extra payment, and rob-kong full payment by the robbed player
- MVP Kong scoring for open Kong, concealed Kong, and added Kong
- State-driven UI
- Full-hosting step flow
- Per-seat hosting status badges and toggles
- Deterministic response demo scenario
- In-HUD deterministic scenario switcher
- Deterministic Peng flow demo scenario
- Deterministic open-Kong scoring demo scenario
- Deterministic seven-pairs Hu settlement demo scenario
- Deterministic gold-completed seven-pairs Hu demo scenario
- Deterministic concealed-Kong scoring demo scenario
- Deterministic added-Kong scoring demo scenario
- Deterministic Double You upgrade demo scenario
- Deterministic Triple You upgrade demo scenario
- Deterministic Double You Hu settlement demo scenario
- Deterministic Triple You Hu settlement demo scenario
- Deterministic flower Kong scoring demo scenario
- Deterministic gold-flower reroll demo scenario
- Deterministic wall-draw settlement scenario
- Replay import/export helpers for deterministic action traces
- Win/draw/Kong/flower-Kong score settlement and next-round flow
- Settlement panel with per-seat score deltas and scoring reasons
- Immediate score-delta log entries for Kong and flower-Kong scoring
- Visible gold tile indicator
- HUD gold tile preview uses the selected Mahjong face atlas instead of drawing text inside a mini tile
- Dedicated 3D gold-reveal cue when the gold tile is flipped
- Hosted robot speed controls
- Conservative robot Peng/open-Kong heuristic that can pass low-value sequence-supporting claims
- Compact action history chips
- Right-side HUD styled as a compact automatic-table control console with light bars and pressed controls
- Animated current-player table focus ring
- Animated 3D action cue for major game actions
- Basic 3D tile drop-in and position-smoothing animation
- Traditional-style non-text Mahjong tile-face atlas for suits, winds, dragons, and flowers, with real-reference porcelain faces, target-ring Tong dots, capsule Tiao bars, bird-style 1 Tiao, engraved wind paths, and heavier brush-style Wan markings
- Enlarged face-up tile texture coverage plus a dedicated monochrome bump atlas so markings read as shallow engraved ink instead of a small flat label panel
- HUD tile-texture previewer for switching between skin face atlases, viewing the full color / bump atlas, and checking single-tile samples while tuning realistic tile art
- Rounded 3D Mahjong tile bodies with ivory side faces, separate face panels, subtle inset face-rim highlights, bump-driven ink grooves, and light glaze / scratch overlays on visible faces
- Main-player hand now stands upright on a physical rack, and all four private-hand areas sit in table-matched hand rails with per-tile slot grooves
- Main-player drawn tile now has a separate right-side rack dock / empty slot, matching the real-table habit of keeping the just-drawn tile apart from the main hand
- Hidden tiles, walls, and real-table face-up tile sides include colored back-wrap bands plus ivory/blue side layer seams, so blue-backed sets read as layered physical Mahjong tiles
- Soft per-tile contact shadows under hands, discards, melds, and wall tiles so pieces feel seated on the table
- Public melds and concealed Kongs render as physical 3-/4-tile groups with small gaps and low table-matched trays instead of one continuous mechanical row
- Stable micro-offsets and tiny yaw variation for discarded tiles so the river reads hand-placed rather than mechanically perfect
- Real-table-style double-layer Mahjong wall layout using compact two-tile stacks
- Continuous draw-wall depletion with a visible wall-break marker at the current draw head
- Wall trays with dark recessed bases, trim rails, end-stop blocks, and soft shadows under each remaining wall segment
- Static GLB table model and GLB hidden tile-back relief model with raised gold accents
- Static PBR-style texture maps for table felt, wood, brushed gold trim, and hidden tile backs
- Subtle felt wear overlay with low-opacity scuffs and discard-area nap marks
- Felt guide-line overlay for wall lanes, center discard boundaries, and corner alignment ticks
- Shallow table-matched discard mats under each player's river, with low rails and subtle internal slot grooves around the 6-by-3 discard grid
- Automatic-table hardware details: side control panels with display windows, status lights, screw heads, button recesses, corner service caps, molded rail grooves, and rail seam marks
- Raised inner rubber rail / cushion ring around the felt so the table edge reads like a real automatic Mahjong table
- Real-table outer rim bevel strips and player arm-rest panels with recessed hand slots and screw heads
- Recessed rail cup holders / small storage wells on the table frame corners
- Central automatic-table control disk with raised buttons, rounded 3D dice pips, dealer wind-position lights, transparent dice well cover, blue LED glow, and screw heads
- Four edge-mounted wind-position plaques with lit wind pips and a raised dealer badge, so seat wind and dealer state read as physical table hardware
- Selectable Mahjong skin sets for switching tile-face atlas, tile-face bump atlas, table felt, tile-back texture, and tile material colors from the HUD
- Photo-cropped `照片牌面` skin generated from `src/assets/source/photo-tile-reference.jpeg`, with self-contained color and bump SVG atlases for static hosting
- Real-table skin package with a dedicated real-table face atlas, light machine-table frame textures, silver trim textures, molded blue-plastic tile-back base / normal / roughness maps, brighter lighting, and a central control/dice console
- ACES tone mapping and PCF soft-shadow tuning for the 3D table
- Visible room floor, table pedestal shadow, side walls, baseboards, and warm background light so the table feels placed in a room
- Lower real-table default camera and constrained orbit range for a more table-side first view
- Photo-cropped `照片牌面` skin is now the default first-open experience
- Debug reveal toggle for robot private hands and concealed Kongs
- README
- Screenshot
- Test framework setup
- GitLab Pages CI draft
- Static deployment check script
- Static JavaScript bundle budget gate
- Lazy-loaded 3D scene chunk with a tightened main-entry bundle budget

In progress:

- Advanced Longyan scoring variants beyond the implemented base table
- Rule-preset edge cases for passing You Jin and re-entering gold states
- Higher-quality 3D assets
- Final deployment retrospective after GitLab Pages/GitDocs is live

## Documentation

- [SPEC.md](SPEC.md)
- [ARCHITECTURE.md](ARCHITECTURE.md)
- [RETROSPECTIVE.md](RETROSPECTIVE.md)
- [TODO.md](TODO.md)
