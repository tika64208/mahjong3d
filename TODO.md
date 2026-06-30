# TODO

## 3D UI Quality Backlog

Reference target: premium casino-style 3D table UI, similar to the reviewed blackjack table screenshot.

### Technology Stack To Keep

- Keep `Vite + React + TypeScript`.
- Keep `Three.js + @react-three/fiber` as the real 3D engine layer.
- Keep HTML/CSS HUD overlays for control panels, action buttons, logs, and status badges.
- Add a lightweight game state layer later, likely `Zustand` or `XState`.

### Visual Quality Improvements

- Extend real GLB models for:
  - Full Mahjong tile bodies and face/back variants
  - Dice
  - Dealer / wind marker
  - Tile wall accessories
- Add Blender-based asset workflow.
- Replace the current generated GLB placeholders and static PBR-style texture maps with Blender-authored GLB/PBR assets.
- Replace the generated tile-face bump atlas with production-authored normal / height-map face assets.
- Refine the new GLB tile-back relief into a carved or embossed production asset.
- Further refine wood, gold trim, and fabric materials from authored assets.
- Retune focused table lighting after final GLB assets are in place.
- Continue improving shadows under tiles, walls, and meld areas.
- Further tune camera angle and camera presets after final table / tile models are in place.

### Interaction And Animation Improvements

- Replace generic tile drop/position smoothing with explicit dealing from wall to player hands.
- Replace generic tile motion with explicit flower replacement.
- Expand the dedicated gold tile reveal cue into a full wall-to-center tile movement.
- Replace the lightweight action-cue animation with full tile movement for Peng, Kong, discard, and Hu actions.
- Add richer playable tile affordances for invalid actions.

### UI/HUD Improvements

- Refine side panels toward a premium game-table HUD style.
- Keep action buttons compact and icon-led.

### Engineering Follow-Ups

- Split 3D scene components into smaller files.
- Add typed domain models for tile zones and visibility.
- Revisit deeper scene-level lazy loading if real GLB assets make the deployed bundle much larger.

## Repository And Submission Status

- Repository exists under `rc-ai-learning` and the GitLab remote is configured.
- Challenge-required files exist: `README.md`, `SPEC.md`, `ARCHITECTURE.md`, and `RETROSPECTIVE.md`.
- `README.md` includes the configured GitLab Pages playable link.
- `.gitlab-ci.yml` contains test, build, and Pages deployment jobs.
- `package.json` includes `npm run challenge:check` as the local challenge gate.
- A project runner has been registered on the local machine with the `jed-wu-longyanmahjong3d` tag.
- Confirm GitLab Pages or GitDocs deployment after the next tagged pipeline completes.
- Update `RETROSPECTIVE.md` with the verified hosted-link outcome after deployment completes.

## Rules Still Needed

- Advanced Longyan scoring variants beyond the implemented base scoring table.
- Advanced settlement variants beyond the MVP win/draw flow.
- Qiang Jin edge cases and exact final scoring confirmation.
- Rule-preset confirmation for passing You Jin and later re-entering the same state.
- White dragon replacement edge cases outside basic win checks, including final scoring treatment.
- Kong scoring edge cases and final scoring-table confirmation beyond the MVP open/concealed/added Kong model.
- Further robot strategy: stronger defensive discard, deeper visible meld awareness, and richer Kong expected-value rules.

## Current Local Release Evidence

- Git repository is initialized locally.
- GitLab remote `git@git.ringcentral.com:rc-ai-learning/jed-wu-longyanmahjong3d.git` is configured.
- Local `main` is pushed to and tracks `origin/main`.
- Older GitLab pipelines may remain pending if they were created before the tagged runner configuration was pushed.
- The local project runner is registered and running as a macOS shell runner.
- `README.md`, `SPEC.md`, `ARCHITECTURE.md`, and `RETROSPECTIVE.md` exist and align with the challenge deliverables.
- `.gitlab-ci.yml` contains test, build, and Pages jobs.
- `npm run challenge:check` is the current local validation command for tests plus static deployment checks.
- The 3D Mahjong scene is lazy-loaded into its own production chunk, and `npm run verify:static` enforces a tighter app-entry budget.
- Current rules tests cover flower Kong scoring for dealer, non-dealer, and duplicate-prevention cases.
- Current rules tests cover gold reveal reroll when the indicator is a flower.
- Current rules tests cover immediate score-delta logs for Kong and flower-Kong scoring.
- Current scoring tests cover the implemented Longyan base win table, dealer doubling, discard extra payment, and rob-kong full payment by the robbed player.
- Current response-window tests cover engine-level rejection of out-of-turn and unoffered response actions.
- Current win tests distinguish standard, seven-pairs, and gold-completed seven-pairs patterns for settlement.
- Current response-window tests cover Hu priority over lower-priority claims and open-Kong priority over Peng-only claims.
- Current engine tests cover full-round robot completion to settlement, including preserving manual/hosted seat settings after temporary finish-round hosting.
- Current presentation tests cover settlement reason propagation, response-cue metadata, latest-action metadata, temporary responding discards, showdown type metadata, settlement auto-reveal flags, and White-as-gold highlighting/sorting in the UI view model.
- The right-side HUD now uses a compact automatic-table control-console skin with light bars, inset transport controls, and pressed-state buttons.
- The first-play HUD now defaults to a compact game-status bar plus necessary-action dock, while the developer console is collapsed by default and contains settings, scenario switching, texture previews, robot hosting toggles, logs, and debug controls.
- Practice mode is available from `?mode=play` and the `进入实战` status-bar action; it starts with `开牌`, `摇骰定庄`, and `庄家摇骰定金位`, then keeps East manual, South/West/North hosted, and the default action dock filtered to human actions.
- Next-round practice flow now assigns the winner as dealer after a win, then pauses for the dealer dice roll that determines gold and draw position before play resumes.
- Human East auto-draws in practice mode when `摸牌` is the only legal action, so manual play stops at real decisions.
- The HUD shows a contextual discard hint for selectable 3D hand tiles.
- The human HUD discard action confirms the selected 3D hand tile instead of defaulting to the first tile.
- The HUD gold tile preview now uses the selected Mahjong face atlas instead of rendering text inside a mini tile.
- Playable 3D hand tiles show idle gold cues, hover lift, and selected lift.
- The 3D scene shows a latest-action source trail from the acting seat toward the table center.
- The 3D scene shows a persistent response cue for discard, rob-kong, and opening special-win response windows.
- The 3D scene shows a temporary responding discard tile in the discarder river slot until the response resolves.
- The 3D scene shows a dedicated gold-reveal cue instead of the generic action cue when 翻金 happens.
- The 3D scene shows a persistent settlement cue for Hu and wall-draw outcomes.
- Face-up Mahjong tiles now use a non-text symbol atlas instead of runtime font-drawn contents.
- The tile-face atlas now follows traditional physical Mahjong face references more closely for dots, bamboo, and Wan tiles while still avoiding runtime font text.
- The tile-face atlas now includes porcelain-gradient faces, photo-reference red/green/black dot palettes, segmented bamboo bars, and brush-style Wan engraving paths.
- The tile-face atlas now weakens label-like inner borders, enlarges carved ring / bamboo / Wan graphics, and better matches real Mahjong tile face references.
- The tile-face atlas now adds pressed-ink grain and more photo-like bullseye dots, bamboo segments, and Wan path scale based on real tile references.
- The tile-face atlas now applies the latest physical-tile reference pass: larger target-style bullseye dots, stacked bamboo capsule bars, and heavier Wan / numeral brush engraving paths.
- The tile-face atlas now follows the provided physical tile reference for diagonal 2/3 Tong, top-three/bottom-four 7 Tong, 3-by-3 9 Tong, heavier bullseye rings, and larger bamboo segment relief.
- The tile-face atlas now incorporates the latest real-tile reference image with tighter bullseye circles, thicker carved Wan strokes, cleaner ivory faces, segmented bamboo capsule bars, and larger 3D face texture coverage.
- The tile-face atlas now incorporates the latest real-tile reference images with target-ring Tong dots, capsule Tiao bars, bird-style 1 Tiao, engraved wind paths, and heavier Wan brush markings.
- The app now includes a photo-cropped tile-face pipeline that turns `src/assets/source/photo-tile-reference.jpeg` into a self-contained color atlas and grayscale bump atlas.
- The photo-cropped atlas now uses equal-size 9-by-4 source blocks calibrated from visible tile-corner intersections, then maps repeated source faces to the clearest representative tile for each Mahjong label.
- The photo-cropped atlas now embeds individually cropped per-tile images instead of relying on browser-side SVG clipping of one large reference sheet, avoiding blank tile faces in WebGL/browser previews.
- The app now exposes a `照片牌面` skin that uses the photo-cropped atlas while reusing the real-table blue-back table materials.
- The real-table skin now uses a dedicated tile-face atlas variant with warmer cream faces and darker, more saturated ink markings.
- 3D Mahjong tiles now use rounded bodies, ivory side material, separate face panels, and subtle inset face-rim highlights so face-up tiles read closer to physical tiles.
- Face-up 3D Mahjong tiles now use a dedicated monochrome tile-face bump atlas so the markings read more like shallow ink grooves.
- The HUD now includes a tile-face texture previewer for switching skin atlases, viewing the full color / bump atlas, and checking representative single-tile samples.
- Face-up 3D Mahjong tiles now include subtle glaze highlights and fine scratch overlays so the face reads more like worn porcelain than a flat printed label.
- The main-player hand now stands upright on a physical rack, and all private-hand rows sit on table-matched hand rails with per-tile slot grooves.
- The main-player drawn tile now has a separate right-side rack dock / empty slot so the just-drawn tile reads as intentionally separated from the main hand.
- Hidden tiles, wall stacks, and real-table face-up tile sides now include colored tile-back side bands and thin ivory/blue side layer seams, making blue-backed skins read closer to real layered Mahjong tiles.
- Hands, discards, melds, and wall tiles now render posture-aware soft contact shadows so tiles feel seated on the table.
- Public melds and concealed Kongs now render as physical 3-/4-tile groups with small gaps and low table-matched trays instead of continuous rows.
- Discarded tiles now use deterministic micro-offsets and tiny yaw variation so public rivers look hand-placed while staying compact.
- The visual wall now renders as compact double-layer two-tile stacks, matching the common real-table wall structure.
- The visual wall now depletes as a continuous draw wall with a visible wall-break marker instead of four-side average shrinking.
- Wall stacks now sit on length-aware recessed trays with trim rails, end-stop blocks, and soft shadow bases.
- The 3D table now includes felt guide lines for wall lanes, center discard boundaries, and corner alignment ticks.
- The 3D table now includes shallow table-matched discard mats with low rails and internal slot grooves under each player's river.
- The 3D table frame now includes automatic-table side control panels with display windows, status lights, screw heads, and button recesses, plus corner service caps, molded rail grooves, and rail seam marks.
- The 3D table now includes a raised inner rubber rail / cushion ring around the felt.
- The 3D table now includes molded outer-rim bevel strips and player arm-rest panels with dark recessed hand slots.
- The 3D table frame now includes recessed rail cup holders / small storage wells on the corners.
- The central automatic-table control disk now includes raised buttons, rounded 3D dice pips, dealer-driven wind-position lights, a transparent dice-well cover, blue LED glow, and screw heads.
- Four edge-mounted wind-position plaques now show lit wind pips and a raised dealer badge so seat wind and dealer state read as physical table hardware.
- The 3D table core is now loaded from a static GLB model instead of being assembled entirely from JSX meshes.
- Hidden tile backs now use a GLB relief model for raised gold border and ring geometry.
- The 3D table now uses static PBR-style texture maps for felt, wood, brushed gold trim, and hidden tile backs.
- The 3D scene now includes a visible wood-textured room floor, table pedestal shadow, muted side walls, baseboards, and warm background light.
- The 3D table felt now includes a subtle wear overlay for scuffs, fiber direction changes, and discard-area nap marks.
- The real-table skin now includes light machine-table frame textures, silver trim textures, brighter lighting, and a central automatic Mahjong control/dice console.
- The real-table skin now includes molded blue-plastic tile-back base / normal / roughness maps with grain, inset borders, scuffs, and diagonal sheen.
- The 3D renderer now uses ACES tone mapping, PCF soft shadows, and tuned table lights.
- The real-table skin now opens from a lower table-side camera with constrained orbit limits, closer to a seated-player tabletop view.
- The photo-cropped `照片牌面` skin now inherits the real-table camera, lighting, table hardware, blue-backed tile side layers, and material tuning instead of falling back to the older table branch.
- The app now defaults to the photo-cropped `照片牌面` skin, so a bare playable URL opens with the most realistic tile-face style.
- The in-HUD scenario switcher includes a deterministic Peng flow demo.
- The in-HUD scenario switcher includes a deterministic open-Kong scoring demo.
- The in-HUD scenario switcher includes a deterministic seven-pairs Hu settlement demo.
- The in-HUD scenario switcher includes a deterministic gold-completed seven-pairs Hu demo.
- The in-HUD scenario switcher includes a deterministic concealed-Kong scoring demo.
- The in-HUD scenario switcher includes a deterministic added-Kong scoring demo.
- The in-HUD scenario switcher includes deterministic Double You and Triple You upgrade and Hu settlement demos.
- The in-HUD scenario switcher includes a deterministic flower Kong scoring demo.
- The in-HUD scenario switcher includes a deterministic gold-flower reroll demo.
- The opponent hidden-hand racks are tightened and pulled inward from the table edge for a more believable 3D table layout.
- Settlement automatically reveals robot private hands and concealed Kongs for showdown review.
- `npm run verify:static` checks relative asset paths, required screenshots, JavaScript bundle budgets, and the lazy 3D scene chunk.
- README screenshots exist for the main table, rob-kong response, three-gold settlement, Qiang Jin response, and wall-draw settlement.
- GitLab Pages appears to be behind GitLab OAuth on `*.pages.git.ringcentral.com`; final one-click playable verification still needs an active runner and a successful Pages pipeline.
