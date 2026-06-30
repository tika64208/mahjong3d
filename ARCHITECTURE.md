# Jed Wu Longyan Mahjong 3D - Architecture

## 1. Technology Stack

The project is a static browser game built with:

- `Vite` for local development, bundling, and static production output.
- `React` for the application shell and HUD.
- `TypeScript` for typed domain models and safer refactoring.
- `Three.js` for real WebGL rendering.
- `@react-three/fiber` for React-driven Three.js scene composition.
- `lucide-react` for lightweight HUD icons.
- GitLab Pages or GitDocs for one-click playable deployment.

The current UI demo intentionally avoids a server. The game should remain deployable as static assets unless a future multiplayer mode explicitly requires backend services.

## 2. Architecture Overview

The codebase is organized around five layers:

1. Rules engine
2. Robot strategy
3. Presentation state adapter
4. Internationalization / display text adapter
5. UI and 3D rendering

```mermaid
flowchart TD
  A["React App Shell"] --> B["Game Controller"]
  B --> C["Rules Engine"]
  B --> D["Robot Strategy"]
  C --> E["GameState"]
  D --> E
  E --> F["Presentation Adapter"]
  F --> I["i18n Display Adapter"]
  F --> G["3D Scene"]
  I --> H["HUD Panels"]
```

## 3. Rules Engine

The rules engine owns game truth. It must not depend on React, Three.js, browser APIs, or rendering components.

Responsibilities:

- Build the 144-tile Longyan Mahjong deck.
- Shuffle or load a deterministic wall.
- Deal dealer and non-dealer hands.
- Run opening flower replacement.
- Reveal the gold tile.
- Track all player tile zones:
  - hand
  - drawn tile
  - flower area
  - Peng melds
  - open Kongs
  - concealed Kongs
  - discards
- Expose legal actions for the current phase.
- Apply actions and return the next immutable game state.
- Preserve tile visibility rules.

Initial state machine scope:

- `setup`
- `opening-flower-replacement`
- `gold-reveal`
- `dealer-discard`
- `draw`
- `flower-replacement`
- `discard`
- `drawn`

The current settlement model uses an explicit Longyan base scoring table for implemented win types, plus immediate Kong and flower-Kong scoring. Later iterations will refine advanced local settlement variants and rule-preset edge cases around passing You Jin states.

## 4. Robot Strategy

The robot strategy is a separate module that reads the legal actions exposed by the rules engine and chooses one action.

Current robot priorities:

1. Win if legal.
2. Claim Kong when exposed as a legal action and it does not break useful middle-tile sequence structure.
3. Claim Peng when the discarded tile is valuable or the pair is isolated; pass low-value middle-tile Peng when the pair supports useful sequences.
4. Draw when required.
5. Discard the lowest-value tile according to a hand-shape heuristic and public-visible safety signal.

Discard scoring preserves:

- Gold.
- Pairs, triplets, and Kongs.
- Completed sequence members.
- Adjacent and gap waits.

It prefers discarding isolated honors or isolated terminals before breaking useful numbered-tile structure. It also lowers discard priority for tile types already visible in public discards or public melds, making those tiles more likely to be selected as safer robot discards.

The robot must only use:

- Its own hand.
- Public tile zones.
- Current rule state.

It must not inspect other players' private hands unless debug mode is enabled.

Practice mode uses the same robot strategy, but keeps East unhosted and South/West/North hosted. The React controller first holds the table in an opening flow (`开牌` -> dice-selected dealer -> dealer dice gold/draw-position roll), then leaves the automation timer running after gold reveal so robot turns advance until the rules engine reaches the next East decision, response window, settlement, or another manual-only state. When the human East turn has only the `摸牌` action, a controller effect auto-draws and pauses at the resulting decision state instead of requiring a separate click. After a win, the next-round controller uses the settlement winner as dealer and pauses again at the dealer dice step before resuming play.

## 5. Presentation Adapter

The presentation adapter converts engine state into view models suitable for the 3D table and HUD.

Responsibilities:

- Convert tile codes into Chinese display labels.
- Mark tiles as `normal`, `gold`, or `flower`.
- Preserve private hand data so the 3D layer can render it face down, reveal it in debug mode, or automatically reveal it during settlement.
- Preserve public visibility for discards, flowers, Peng, and Kongs.
- Expose settlement/showdown visibility flags without leaking private tiles into robot decision logic.
- Provide compact player summaries for HUD cards.

This layer lets the rules engine remain clean while allowing the UI to evolve quickly.

## 6. Internationalization Layer

The i18n layer sits after presentation state and before HUD rendering. English is the default language, while `?lang=zh` or the HUD language switcher enables Chinese.

Responsibilities:

- Provide typed translation keys in `src/i18n/dictionaries.ts`.
- Keep engine-facing values canonical, especially Chinese tile labels and action labels used by rules and texture atlas lookup.
- Localize display-only fields such as seat names, tile display names, HUD labels, opening prompts, response windows, logs, and settlement summaries.
- Expose small helpers from `src/i18n/gameText.ts` so components do not contain ad hoc translation maps.

The production build keeps this layer in a dedicated `i18n-*.js` chunk. That keeps the main app entry under the existing startup budget while making the bilingual feature visible to the static-build verifier.

## 7. 3D Rendering Layer

The 3D rendering layer owns visual layout only.

Responsibilities:

- Render the table, tile wall, player hands, flowers, melds, concealed Kongs, and discards.
- Represent private tiles face down when they are not visible to the current viewer.
- Reveal all private hands and concealed Kongs after settlement so the finished hand can be reviewed.
- Represent concealed Kongs as semi-public covered sets.
- Render current player focus.
- Render lightweight action-cue feedback for draw, discard, Peng, Kong, Hu, and Pass events.
- Render a persistent settlement cue for Hu and wall-draw showdown review.
- Animate tile mesh entry and layout changes with local position and scale smoothing.
- Support later animation hooks for dealing, flower replacement, Peng, Kong, discard, and Hu.

The current implementation uses traditional-style non-text tile-face atlases, a photo-cropped tile-face atlas, rounded 3D tile bodies, colored tile-back side bands, GLB models for the Mahjong table and gold-accented tile-back relief geometry, and static PBR-style texture maps for table felt, frame, trim, and hidden tile backs. The scripted atlases are generated from deterministic SVG paths, so photo references can be translated into maintainable porcelain-gradient faces, pressed-ink real-tile target-ring Tong dots, reference-style diagonal 2/3 Tong, top-three/bottom-four 7 Tong, 3-by-3 9 Tong, segmented capsule Tiao bars, bird-style 1 Tiao, engraved wind paths, and heavier brush-style Wan markings without runtime text rendering. The photo atlas pipeline stores the source sheet at `src/assets/source/photo-tile-reference.jpeg`, then `npm run assets:photo-faces` crops equal-size 9-by-4 source blocks calibrated from visible tile-corner intersections into a standard 7-by-6 color atlas and a grayscale bump atlas with embedded per-tile image data, so static hosting does not depend on an external image path or fragile browser-side SVG clipping. Face-up tile textures are rendered with `meshStandardMaterial`, use enlarged coverage on the tile face, use a dedicated monochrome tile-face bump atlas for shallow ink-groove relief, add inset face-rim highlights plus low-opacity glaze / scratch overlays, and avoid heavy inner label borders so the markings read as engraved into a worn porcelain tile rather than drawn in a UI panel. A small skin registry maps a skin id to a coordinated texture collection, material palette, lighting preset, color face atlas, and bump atlas, so the HUD can switch among the photo-cropped `照片牌面`, the original `翡翠金边`, and a real-table-inspired `蓝背实战` set without changing rules or layout code. The right HUD also includes a tile-texture previewer that can inspect each skin's full color atlas, full bump atlas, and representative single-tile samples while art is being tuned. The photo-cropped `照片牌面` skin is the default first-open experience, so a bare playable URL starts with the most realistic tile-face style. Both `照片牌面` and `蓝背实战` are treated as real-table skins in the scene layer, so they share the lower camera, brighter room lighting, automatic-table hardware, blue-backed tile side layering, and real-table material tuning. The real-table skin uses its own warmer cream face atlas with darker black ink and more saturated red/green markings, then swaps in light automatic-table frame textures, silver-gray trim, brighter room lighting, molded blue-plastic tile-back base / normal / roughness maps, a lower table-side default camera with tighter orbit limits, and a central Mahjong-machine control/dice console with raised buttons, rounded 3D dice pips, dealer-driven wind-position lights, a transparent dice-well cover, blue LED glow, and small screw heads. The wall is rendered as compact two-tile stacks, matching the common real-table layout of 18 stacks per side when full; after the round is dealt, remaining stacks deplete as one continuous draw wall with a visible wall-break marker instead of shrinking all four sides evenly. Human private hands stand upright on a physical rack, while all private-hand rows sit on table-matched hand rails with per-tile slot grooves so they feel anchored to the table edge. Hidden wall and private-hand tiles wrap the back color onto side bands and add thin ivory/blue side layer seams, and real-table face-up tiles keep a subtler side band so blue-backed skins retain the layered blue-and-ivory look visible on physical Mahjong walls. Each 3D tile also renders a small posture-aware contact shadow under the body so hands, melds, discards, and wall tiles feel seated on the table instead of floating. Discarded tiles keep their compact 6-by-3 river slots but add deterministic micro-offsets and tiny yaw variation, which makes the river read hand-placed without changing rule state. Each visible wall segment gets a length-aware recessed tray with trim rails, end-stop blocks, and a soft shadow plane, so the wall reads as seated in a table channel rather than floating on felt. A subtle felt wear overlay adds low-opacity scuffs and discard-area nap marks above the PBR felt, so the table surface reads as used fabric rather than a perfectly clean texture. A separate felt guide-line overlay draws wall lanes, center discard boundaries, corner alignment ticks, shallow 6-by-3 discard mats with internal slot grooves, and a raised inner rubber rail around the felt so tiles feel placed inside a real automatic Mahjong table rim rather than floating on plain felt. Additional side control panels with display windows, status lights, screw heads, and button recesses, plus corner service caps, molded rail grooves, rail seam marks, recessed cup-holder wells, molded outer-rim bevel strips, and player arm-rest panels with recessed hand slots are layered over the table frame to make the outer rim read more like an automatic Mahjong table. A lightweight room environment reuses the wood PBR maps for a visible floor, adds table pedestal geometry, pooled table shadow, muted side walls, baseboards, and a warm background light so the automatic table feels placed in a room rather than isolated on a stage. The Three.js scene uses ACES tone mapping, soft shadow maps, focused table lighting, and normal / roughness maps to make the table read closer to a physical Mahjong setup. The visual backlog still tracks Blender-authored replacement models, full Mahjong tile GLBs, production-authored tile-face normal / height assets, and higher-fidelity animation.

## 8. HUD Layer

The HUD is a React/CSS overlay above the WebGL canvas.

Responsibilities:

- Compact first-play game-status bar for current seat, phase, scores, gold tile, wall count, and hosting indicators.
- Necessary-action dock for the currently legal player actions and settlement summary.
- Practice-mode entry from the compact status bar; this starts with a full ready wall, then guides opening through `开牌`, `摇骰定庄`, and `庄家摇骰定金位` before normal play. After a winning settlement, the same entry point for `下一局` skips dealer selection, assigns dealer to the winner, and waits for the dealer dice roll.
- Default-collapsed developer console for robot hosting toggles, full hosting, pause/resume, step, finish-round, debug reveal, scenario switching, skin selection, texture atlas preview, and action logs.

The default action dock filters actions to the human player plus next-round settlement actions, while the developer console can still expose full legal actions for demo/debug work. The developer console is styled as a compact automatic-table console with a light bar, metal edge treatment, inset transport controls, and pressed-state action buttons, but it no longer occupies the default table view. Skin selection, scenario switching, and tile texture inspection live inside this console so the first-play experience reads as a playable table rather than a development dashboard.

The HUD calls the game controller. It should not mutate low-level game state directly. It receives a localized view model for labels, but continues to send canonical engine actions back to the controller.

## 9. Major Design Decisions

### Static-first frontend

The MVP stays frontend-only so it can be played from GitLab Pages or GitDocs.

### Rules before animation

The first real game milestone prioritizes a valid state machine over polished motion. Animation hooks should be added without coupling rules to visuals.

### Explicit tile zones

Each player has separate areas for private, public, and semi-public tiles. This directly supports Longyan Mahjong's hand, flower, meld, concealed Kong, and discard rules. Public melds and concealed Kongs render as physical 3-/4-tile groups with small gaps and low table-matched trays, so Peng/open-Kong/concealed-Kong zones read as grouped table objects instead of one continuous mechanical row.

### Real 3D engine

The project uses a WebGL scene through Three.js and `@react-three/fiber`. CSS-only pseudo-3D is out of scope.

### Robot-hosting as core workflow

All four seats can be robot-hosted. This supports demo mode, testing, deterministic scenario playback, and the practice-mode split where the human plays East while the other three seats remain hosted.

### Canonical game state, localized presentation

Rules, tests, tile atlases, and replay traces keep canonical Chinese Mahjong labels because they match the source rules and tile art. Localization is applied only at the display boundary, so English UI support does not fork rules, break texture lookup, or make robot strategy depend on translated strings.

## 10. AI Tooling Used

AI tooling used so far:

- Codex for requirements discussion, rule research, implementation, refactoring, and verification.
- Web search for public Longyan Mahjong rule references.
- In-app browser verification for local UI demo validation.

Expected ongoing AI-native workflow:

1. Discuss and refine a small requirement slice.
2. Update specification or architecture documents.
3. Implement a narrow vertical slice.
4. Run build and browser checks.
5. Record surprises, failures, and reusable patterns for `RETROSPECTIVE.md`.

## 11. Deployment Architecture

The local challenge gate is:

```bash
npm run challenge:check
```

It runs the rules/UI test suite and the static deployment check. The production build itself is generated by:

```bash
npm run build
```

Expected deployment path:

- GitLab CI installs dependencies.
- GitLab CI runs the Vitest suite.
- GitLab CI runs type check, Vite build, and the static deployment check script to verify relative asset paths, bundle budgets, lazy 3D loading, and required docs screenshots.
- GitLab CI jobs target the `jed-wu-longyanmahjong3d` runner tag so the local project runner can pick them up.
- GitLab Pages or GitDocs serves the `dist/` directory.
- `README.md` links directly to the playable page.
- Vite splits React, React Three Fiber, Three extras, Three core, and the 3D Mahjong scene into separate production chunks so the app entry remains small for GitLab Pages.
- Vite also splits the English / Chinese dictionaries and display-text helpers into a dedicated `i18n` chunk.
- Vite uses relative production asset paths so the static game can be hosted from either a domain root or a GitLab Pages project subpath.
- Vite asset inlining is disabled so SVG/PBR texture maps stay as independent static assets instead of inflating the lazy 3D scene chunk.

No credentials should be stored in the repository. Any tokens required by GitLab deployment must live in GitLab CI/CD variables or local secure storage.

## 12. Current Implementation Status

Completed:

- Initial specification.
- 3D UI demo.
- HUD split into a compact first-play status/action layer and a default-collapsed developer console for hosting, settings, scenarios, texture previews, and logs.
- Practice mode reachable from `?mode=play` or `进入实战`, with a real-start opening flow, East manual, three robot-hosted opponents, and a default action dock filtered to human actions after gold reveal.
- Visual representation of private, public, and semi-public tile zones.
- Code split into scene, HUD, data, and domain modules.
- Real state-driven table instead of hardcoded mock state.
- Per-seat hosting badges and toggles in the HUD seat cards.
- Compact action history chips in the HUD log.
- Rules engine loop for deal, flower replacement, flower Kong scoring, gold reveal with flower-indicator reroll, White dragon replacement in win checks, gold wildcard edge waits and gold-completed seven pairs, draw, discard, Hu / open-Kong / Peng response priority arbitration, engine-level response action ownership checks, pattern-tagged Hu, Peng, Kong, added-Kong lockout after passed open Kong, MVP Kong scoring, Longyan base win scoring, three-gold instant Hu, opening Qiang Jin, You Jin / Double You / Triple You MVP state and table restrictions, Kong-replacement draw-source tracking, rob-kong response, settlement, and next round.
- Shared tile helpers mark White as a gold replacement when the current gold tile is not White, so rules, robot keep-value, presentation highlighting, and hand sorting use the same interpretation.
- HUD support for a visible gold tile indicator, atlas-backed gold tile preview, and adjustable hosted robot speed.
- Human discard flow uses 3D hand-tile selection as the source of truth, with the HUD discard action acting as confirmation instead of choosing a default tile.
- HUD scenario switcher for deterministic response, Peng, Kong, self-Hu, seven-pairs, gold-completed seven-pairs, You Jin, Double You, Triple You, Double You Hu, Triple You Hu, flower Kong, gold-flower reroll, three-gold, Qiang Jin, rob-kong, and wall-draw demos while preserving shareable URL parameters.
- Replay import/export helpers for seed-based deterministic action traces.
- Static deployment check script for GitLab Pages readiness.
- Lazy-loaded 3D scene chunk and static build guard for the app-entry bundle budget.
- Dedicated i18n chunk and static build guard for bilingual UI assets.
- Animated current-player focus ring rendered on the 3D table.
- Animated 3D action cue for major game events.
- Structured latest-action view model with a 3D source trail from the acting seat toward the table center.
- Persistent 3D response cue for discard, rob-kong, and opening special-win response windows.
- Temporary 3D responding discard tile rendered in the discarder river slot while `lastDiscard` is waiting for responses.
- Dedicated 3D gold-reveal cue when the gold tile is flipped.
- Persistent 3D settlement cue for Hu and wall-draw outcomes.
- Basic 3D tile drop-in and position-smoothing animation for tile-zone changes.
- Traditional-style non-text tile-face atlas for suits, winds, dragons, and flowers, replacing runtime font-drawn tile contents with generated porcelain, real-tile target-ring dots, physical Tong layout, segmented capsule Tiao bars, bird-style 1 Tiao, wind engravings, and Wan engraving paths.
- Rounded 3D tile bodies with ivory side material, separate face panels, subtle inset face-rim highlights, dedicated atlas-driven bump relief, light glaze / scratch overlays, lit tile-face materials, enlarged texture coverage, and photo-reference-inspired engraved face graphics.
- Upright main-player hand posture, a separate right-side drawn-tile dock, and table-matched physical hand rails with per-tile slot grooves for all private-hand rows.
- Hidden tile backs wrap onto side bands, and real-table face-up tiles keep subtler blue side bands, so wall stacks, robot private hands, and visible tiles keep a physical blue-back/ivory-side profile.
- Posture-aware per-tile contact shadows under hands, melds, discards, and wall tiles.
- Physical 3-/4-tile grouping for public melds and concealed Kongs, with low table-matched trays and small group gaps.
- Deterministic discard-tile micro-offset and yaw variation so public rivers feel naturally hand-placed while remaining compact.
- Compact double-layer wall rendering with two-tile stacks.
- Continuous draw-wall depletion with a visible wall-break marker instead of four-side average shrinking.
- Length-aware wall trays with dark recessed bases, trim rails, end-stop blocks, and soft shadows under the current wall stacks.
- Static GLB table model and GLB tile-back relief model loaded through `GLTFLoader`.
- Static PBR-style texture maps for table felt, wood, brushed gold trim, and tile backs, including the real-table skin's molded blue-plastic back maps.
- Room environment with wood-textured floor, table pedestal, pooled table shadow, muted side walls, baseboards, and warm background light.
- Subtle felt wear overlay for scuffs, fiber direction changes, and discard-area nap marks.
- Felt guide-line overlay for wall lanes, center discard boundaries, corner alignment ticks, and subtle center arcs in demo/debug views.
- Shallow 6-by-3 discard mats with low rails and subtle internal slot grooves under each player's river in demo/debug views.
- Automatic-table hardware details for side control panels with display windows, status lights, screw heads, and button recesses, plus corner service caps, molded rail grooves, and frame seam marks.
- Raised inner rubber rail / cushion ring around the felt.
- Real-table outer rim bevel strips and player arm-rest panels with dark recessed hand slots.
- Recessed rail cup holders / small storage wells on the table frame corners.
- Mahjong skin registry and HUD selector for switching coordinated face-atlas, table, tile-back, material-palette, trim, and lighting texture sets.
- Default first-open skin set to photo-cropped `照片牌面`.
- Central automatic Mahjong table console with raised buttons, rounded 3D dice pips, dealer-driven wind-position lights, a transparent dice-well cover, blue LED glow, and screw heads.
- Four edge-mounted wind-position plaques with lit wind pips and a raised dealer badge, giving seat wind and dealer state a physical table-hardware cue outside the HUD.
- ACES tone mapping and PCF soft-shadow tuning for the 3D table.
- Lower real-table default camera and constrained orbit range for a more table-side first view.
- Settlement auto-reveal for robot private hands and concealed Kongs.
- Debug reveal control for robot private hands and concealed Kongs.
- Robot discard heuristic that uses public discards and public melds as a simple safety signal, while protecting gold-related White replacement value.
- Conservative robot Peng/open-Kong heuristic that can pass low-value sequence-supporting claims.

In progress:

- Advanced Longyan scoring variants beyond the implemented base win/draw/Kong settlement model.
- Rule-preset edge cases for passing You Jin and re-entering gold states.
- Better robot defensive discard and deeper Kong expected-value rules.
- Higher-fidelity 3D assets and animations.
