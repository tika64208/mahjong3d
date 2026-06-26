# TODO

## 3D UI Quality Backlog

Reference target: premium casino-style 3D table UI, similar to the reviewed blackjack table screenshot.

### Technology Stack To Keep

- Keep `Vite + React + TypeScript`.
- Keep `Three.js + @react-three/fiber` as the real 3D engine layer.
- Keep HTML/CSS HUD overlays for control panels, action buttons, logs, and status badges.
- Add a lightweight game state layer later, likely `Zustand` or `XState`.

### Visual Quality Improvements

- Add real GLB models for:
  - Mahjong table
  - Mahjong tiles
  - Dice
  - Dealer / wind marker
  - Tile wall accessories
- Add Blender-based asset workflow.
- Replace the current procedural PBR-style materials with authored GLB/PBR assets.
- Add tile face textures with higher fidelity.
- Add tile back texture with carved or embossed detail.
- Add higher fidelity wood, gold trim, and fabric materials.
- Tune focused table lighting after final assets are in place.
- Improve shadows under tiles, walls, and meld areas.
- Tune camera angle to feel closer to a real tabletop game.

### Interaction And Animation Improvements

- Animate dealing tiles from wall to player hands.
- Animate flower replacement.
- Animate gold tile reveal.
- Animate Peng, Kong, discard, and Hu actions.
- Add richer playable tile affordances for invalid actions.
- Add clear current-player focus ring on the table.
- Add speed controls for hosted robot play.

### UI/HUD Improvements

- Refine side panels toward a premium game-table HUD style.
- Keep action buttons compact and icon-led.
- Add a visible gold tile indicator.
- Add per-seat robot hosting status.
- Add action history with compact event chips.
- Add optional debug toggle to reveal robot private hands.

### Engineering Follow-Ups

- Split 3D scene components into smaller files.
- Add typed domain models for tile zones and visibility.
- Continue expanding the real rules engine independent from rendering.
- Add more deterministic demo scenarios for Hu, scoring, and settlement UI testing.
- Revisit deeper scene-level lazy loading if real GLB assets make the deployed bundle much larger.

## Repository And Submission Still Needed

- Create the GitLab repository under `https://git.ringcentral.com/rc-ai-learning`.
- Make the first local commit after review.
- Push source, docs, tests, and supporting assets.
- Confirm GitLab Pages or GitDocs deployment runs successfully.
- Update `README.md` with the final one-click playable link.
- Finalize `RETROSPECTIVE.md` with actual time spent and lessons learned.

## Rules Still Needed

- Complete Longyan scoring table.
- Advanced settlement variants beyond the MVP win/draw flow.
- Qiang Jin.
- You Jin / Double You / Triple You.
- Further robot strategy: defensive discard, visible discard awareness, and optional passing on low-value Peng/Kong.
