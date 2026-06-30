# Jed Wu Longyan Mahjong 3D - Specification

## 1. Project Goal

Build a playable browser-based 3D Longyan Mahjong game for the AI-Native Development Challenge.

The project should demonstrate a complete AI-native development lifecycle:

- Idea and requirements
- Planning and specification
- Architecture and design
- Implementation
- Testing and validation
- Documentation
- Iteration and refinement

The final game should be playable directly from GitLab Pages or GitDocs without requiring users to clone the repository or run a local server.

## 2. Game Choice

The game is a 3D browser implementation of Longyan Mahjong core rules.

The first playable version focuses on a complete single-table flow:

- Four seats: East, South, West, North
- One human-controllable seat
- All four seats can also be controlled by robot hosting
- Practice mode starts from a table-opening flow: build the wall, open the round, roll dice to decide dealer, let the dealer roll dice to reveal gold, then play with East controlled by the human and South/West/North robot-hosted
- True 3D table, tiles, wall, discard areas, and player zones
- Fully automated game loop when all seats are hosted by robots

## 3. Rule Sources

The rule baseline is based on public Longyan Mahjong rule references:

- 联众世界: 龙岩新庄麻将游戏规则  
  https://www.ourgame.com/game/game-intro-new/df/fj/h2g/lyxzmj_002.html
- 浙江游戏大厅: 龙岩麻将基本规则（半自摸）  
  https://www.hzbianqu.com/game/1114.html
- 浙江游戏大厅: 乐趣龙岩麻将规则  
  https://www.hzbianqu.com/game/701.html

The implementation scope intentionally starts with the confirmed shared core rules, then leaves advanced local variants for later iterations.

## 4. Confirmed Core Rules

### 4.1 Tile Set

The game uses 144 tiles:

| Tile type | Contents | Count |
| --- | --- | ---: |
| Characters | 1-9 Wan, 4 copies each | 36 |
| Dots | 1-9 Tong, 4 copies each | 36 |
| Bamboo | 1-9 Tiao, 4 copies each | 36 |
| Winds | East, South, West, North, 4 copies each | 16 |
| Dragons | Red, Green, White, 4 copies each | 12 |
| Flowers | Spring, Summer, Autumn, Winter, Plum, Orchid, Bamboo, Chrysanthemum | 8 |

### 4.2 Players

- Four players sit at East, South, West, and North.
- The dealer starts with 14 tiles.
- The other three players start with 13 tiles.
- The first dealer may be selected randomly.
- Later rounds follow winner-dealer flow: the winner becomes dealer; a wall draw keeps the current dealer.

### 4.3 Allowed Actions

- Chow / Chi is not allowed.
- Pong / Peng is allowed.
- Kong / Gang is allowed.
- Flower replacement is required.
- Gold tile reveal is required after opening flower replacement.
- The active rule variant is semi-self-draw (`半自磨`):
  - Players cannot win from another player's discard.
  - Rob-kong Hu is not enabled.
  - Opening Qiang Jin / Three-Gold instant-win windows are not enabled in the playable rule set.
  - Winning the round is limited to normal self-draw Hu and You Jin / Double You / Triple You.
- Kong actions still settle chips immediately:
  - Open Kong and added Kong score as Ming Gang.
  - Concealed Kong scores at the concealed Kong rate.
  - Flower Kong scores when a complete flower group is collected.
- Winning checks must support standard meld-and-pair hands and seven-pairs hands.
- Win settlement should preserve the detected win pattern for later scoring-table expansion.

### 4.4 Flower Replacement

Flower tiles are not part of the winning hand structure.

When a player has a flower tile:

1. The flower tile is moved from the player's hand to the public flower area.
2. The system draws a replacement tile from the wall.
3. If the replacement tile is also a flower, replacement continues.
4. Opening flower replacement has priority over other actions.

Opening flower replacement begins from the dealer and proceeds around the table until all players have no flower tiles in hand.

Flower Kong scoring:

- `春夏秋冬` is one flower Kong set.
- `梅兰竹菊` is one flower Kong set.
- Completing one set scores immediately and only once for that set.
- If the completing player is the dealer, each other player pays 2 points.
- If the completing player is not the dealer, each other player pays 1 point.
- A flower revealed during gold reveal and assigned to the dealer can also complete a flower Kong set.

### 4.5 Gold Tile

After opening flower replacement, the system reveals a gold indicator tile.

Confirmed implementation behavior:

- The revealed tile determines the gold tile.
- Gold functions as a wildcard for winning checks.
- Gold can complete sequence waits from either side, including edge waits such as `8-9 + gold`.
- Gold cannot be used for Peng or Gang.
- If a flower is revealed as the gold indicator, the game must reveal again according to the selected rule variant.
- White dragon behavior follows Longyan-style rules:
  - If the gold tile is not White, White can represent the original gold tile in relevant checks.
  - If White itself is gold, it is treated as direct gold.
- UI behavior: when White represents the original gold tile, it should receive the same gold-style highlight and sort next to the current gold tile type in the player's hand.

The exact scoring impact of White-as-gold behavior can be refined during implementation.

## 5. Player Tile Areas

Each player owns multiple tile areas. These areas define visibility, rule participation, and 3D placement.

| Area key | Chinese name | Owner | Visible to self | Visible to others | Participates in winning check | Description |
| --- | --- | --- | --- | --- | --- | --- |
| `hand` | 手牌 | Player | Yes | No | Yes | Private standing tiles. Core decision area. |
| `drawnTile` | 新摸牌 | Player | Yes | No | Yes | Newly drawn tile, optionally shown separated from the hand. |
| `flowers` | 花牌区 | Player | Yes | Yes | No | Public flower tiles after replacement. |
| `melds.peng` | 碰牌 | Player | Yes | Yes | Yes | Public exposed triplet. |
| `melds.openKong` | 明杠 / 公杠 | Player | Yes | Yes | Yes | Public exposed kong. Includes discard kong and added kong. |
| `melds.concealedKong` | 暗杠 | Player | Yes | Partially | Yes | Concealed kong. Owner sees identity; others see covered tiles. |
| `discards` | 弃牌 / 牌河 | Player | Yes | Yes | No | Tiles discarded by this player and not claimed. |
| `winningTiles` | 胡牌展示 | Player | Yes | Yes | Settled | Temporary full reveal during win settlement. |

### 5.1 Private Information

Private information:

- A player's hand
- A player's newly drawn tile
- The identity of a player's concealed kong

Robot players may only use:

- Their own private tiles
- Public table information
- Rule state exposed by the system

Robots must not inspect other players' hidden hands unless debug mode is explicitly enabled.

### 5.2 Public Information

Public information:

- Discard piles
- Peng melds
- Open kongs
- Flower areas
- Gold indicator
- Current gold tile type
- Seat winds
- Dealer
- Scores
- Action log

### 5.3 Semi-Public Concealed Kong

A concealed kong is represented as four tiles in the owner's meld area.

For the owner:

- The tile faces are visible.

For other players:

- The tile faces are hidden.
- The table still shows that the player has one concealed kong.

This supports both rules and 3D presentation.

### 5.4 Claimed Discards

If a discard is claimed for Peng, Gang, or winning:

- The tile is removed from the discarding player's discard area.
- The tile moves to the claiming player's exposed meld or win display.
- The action log records the claim.

## 6. Global Tile Areas

| Area key | Chinese name | Visibility | Description |
| --- | --- | --- | --- |
| `wall` | 牌墙 | Tile backs only | Undrawn tiles arranged as a 3D wall. |
| `goldIndicator` | 翻金牌 | Public | Revealed tile that determines gold. |
| `goldTile` | 金牌类型 | Public | Logical tile type treated as gold. |
| `lastDiscard` | 最近出牌 | Public | Temporary tile during response window. |
| `claimingTile` | 被响应牌 | System | Tile being transferred due to Peng/Gang/Hu. |
| `reservedTiles` | 保留牌 / 尾墩 | System | Reserved tail or remaining wall tiles for draw threshold and future variants. |

## 7. Game Lifecycle

The game proceeds through the following high-level states:

1. New game setup
2. Shuffle and wall creation
3. Dealer selection
4. Deal tiles
5. Opening flower replacement
6. Gold reveal
7. Opening special checks
8. Normal turn loop
9. Discard response window
10. Win or draw settlement
11. Next round setup

## 8. Operation Flow

### 8.1 New Game Setup

System responsibilities:

- Create 144 tiles.
- Initialize four seats.
- Initialize player scores.
- Initialize hand, meld, flower, and discard areas.
- Initialize robot hosting state for each seat.
- Initialize action log.

Player responsibilities:

- Select a seat if human control is enabled.
- Toggle hosting for one or more seats.
- Start practice mode from the compact HUD when they want a real playable round instead of a deterministic demo.

Robot responsibilities:

- Wait for system state.
- In practice mode, automatically play robot-hosted turns until the next human decision or settlement.

### 8.2 Shuffle, Wall, and Dealer

System responsibilities:

- Shuffle all tiles.
- Build the 3D wall.
- In practice mode, wait for the user to click `开牌`, then roll two dice from East to select the initial dealer.
- After a win, set the next-round dealer to the winner; after a wall draw, keep the current dealer.
- Let the dealer roll dice to determine the gold tile and draw position before play resumes.
- Set the initial current player.

Player and robot responsibilities:

- In practice mode, the user starts the opening and triggers the dice roll for dealer selection.
- Robots wait for system state.

### 8.3 Deal

System responsibilities:

- Deal 14 tiles to dealer.
- Deal 13 tiles to each non-dealer.
- Sort or group each hand for presentation.
- Render hands in the 3D scene.

Player responsibilities:

- View own hand.

Robot responsibilities:

- Store and evaluate own hand.

### 8.4 Opening Flower Replacement

System responsibilities:

- Starting with dealer, scan each player's hand for flowers.
- Move flowers to the player's public flower area.
- Draw replacement tiles from the wall.
- Continue until no player has flowers in hand.
- Record all flower actions in the log.
- Score completed flower Kong sets and record them so they cannot score twice.
- Animate tile movement in 3D.

Player responsibilities:

- No manual decision.

Robot responsibilities:

- No manual decision.

### 8.5 Gold Reveal

System responsibilities:

- In practice mode, wait for the dealer-side gold-roll step before revealing the gold indicator tile after flower replacement.
- Determine the gold tile.
- Apply White dragon replacement behavior.
- Display the gold indicator and gold type.
- Record the reveal in the log.

Player responsibilities:

- Trigger the dealer gold-roll step when the opening prompt is shown, then re-evaluate hand.

Robot responsibilities:

- Recalculate hand value, win potential, and discard priorities.
- If the selected dealer is hosted, the UI still presents the dealer gold-roll control as the table operation that starts gold reveal.

### 8.6 Opening Special Checks

System responsibilities:

- Check for three-gold instant win.
- Check for opening gold-related special cases that are in MVP scope.
- Resolve priority if multiple players qualify.

Player responsibilities:

- If not hosted, choose win or pass when prompted.

Robot responsibilities:

- If hosted, choose win for valid instant win conditions by default.

### 8.7 Draw Phase

System responsibilities:

- Draw one tile for the current player, unless the current state begins with dealer's first discard.
- If the tile is a flower, run flower replacement.
- Update the wall and player hand.
- Trigger self-win and kong checks.

Current player responsibilities:

- If not hosted, choose Hu, Gang, or discard.

Robot responsibilities:

- If hosted, evaluate and choose an action.

Other player responsibilities:

- Wait.

### 8.8 Self-Win Check

System responsibilities:

- Check whether the current player can win.
- Support standard four melds plus one pair.
- Support seven pairs if included in the current milestone.
- Apply gold wildcard behavior.

Current player responsibilities:

- If not hosted, choose Hu or pass.

Robot responsibilities:

- If hosted, win by default unless a later strategy explicitly supports passing.

### 8.9 Kong Phase

System responsibilities:

- Detect concealed kong from four identical private tiles.
- Detect added kong from an existing Peng plus the fourth tile.
- Reject any Kong that uses gold as a normal tile.
- On successful Kong, move tiles to the correct meld area.
- Apply MVP Kong score immediately: open Kong and added Kong use the open-Kong table; concealed Kong doubles it.
- Draw a replacement tile after Kong.
- For added Kong, open a rob-kong response window for other players.

MVP Kong score table:

- Open Kong by dealer: each non-dealer pays 2 points.
- Open Kong by non-dealer: dealer pays 2 points; each other non-dealer pays 1 point.
- Concealed Kong uses the same payer table and doubles every payment.
- Added Kong is scored as open Kong after the rob-kong response window is passed.
- If an added Kong is robbed, no Kong score is applied for that attempted added Kong.

Current player responsibilities:

- If not hosted, choose Gang or pass.

Robot responsibilities:

- If hosted, decide whether Gang improves the position.

Other player responsibilities:

- For added Kong, choose Hu or pass if rob-kong is available.

### 8.10 You Jin Flow

Current MVP behavior:

- If a player can self-win and one gold tile forms one half of the winning pair, the player may declare You Jin by discarding the other half of that pair.
- The game records a persistent You Jin state for that seat.
- When that player next draws a non-flower tile, Hu is legal regardless of the drawn tile and settles as single You / `youJin`.
- If that player is already in You Jin state and draws another gold, the player may discard that gold to upgrade to Double You.
- If that player is already in Double You state and draws another gold, the player may discard that gold to upgrade to Triple You.
- Single You, Double You, and Triple You have separate MVP settlement win types and base points.
- While Double You is active, other players cannot Peng, discard-Hu, rob-kong Hu, or ordinary self-Hu.
- While Triple You is active, other players cannot Peng, open Kong, added Kong, discard-Hu, rob-kong Hu, or ordinary self-Hu.
- While Triple You is active, other players may still perform concealed Kong.
- Kong replacement draws are tracked separately from ordinary wall draws.
- While Double You is active, other players may still self-Hu after a Kong replacement draw.
- While Triple You is active, other players may only self-Hu after a concealed-Kong replacement draw.

Deferred advanced behavior:

- Rule-preset differences for passing You Jin and later re-entering the same state.

Current player responsibilities:

- If not hosted, choose You Jin / Double You / Triple You or choose another legal action.

Robot responsibilities:

- If hosted, prefer You Jin upgrades over ordinary Hu to demonstrate the higher-value flow.

### 8.11 Discard Phase

System responsibilities:

- Require the current player to discard one tile.
- Move the tile to `lastDiscard`.
- Render the discard in the current player's discard area unless claimed.
- Open a response window for other players.

Current player responsibilities:

- If not hosted, select one tile to discard.

Robot responsibilities:

- If hosted, select a discard using the robot strategy.

Other player responsibilities:

- Evaluate possible Gang or Peng response.

### 8.12 Discard Response Window

System responsibilities:

- Check the three other players for legal responses.
- Action priority:
  1. Gang
  2. Peng
- Hu is not offered for another player's discard under the active semi-self-draw rule.
- If at least one player can Gang, Gang-capable players respond before Peng-only players.
- Chi is never offered.
- Resolve ties according to seat order and selected rule variant.
- If no one responds, commit the discard to the discarding player's discard pile and advance turn.
- If someone responds, transfer the tile and update current player.

Responding player responsibilities:

- If not hosted, choose one available action or pass.

Robot responsibilities:

- If hosted, decide automatically.

Discarding player responsibilities:

- Wait for response resolution.

### 8.13 Peng Flow

System responsibilities:

- Remove two matching tiles from the responding player's hand.
- Move the claimed discard into that player's public Peng meld.
- Set the responding player as the current player.
- Require that player to discard next.
- Record and animate the action.

Responding player responsibilities:

- If not hosted, confirm Peng and then discard.

Robot responsibilities:

- If hosted, Peng only when it improves hand value or blocks a high-value threat.

### 8.14 Open Kong Flow

System responsibilities:

- Remove three matching tiles from the responding player's hand.
- Move the claimed discard into that player's public open Kong meld.
- Apply MVP Kong score immediately after a successful open Kong.
- Draw a replacement tile.
- Continue with flower, win, Kong, or discard checks.

Responding player responsibilities:

- If not hosted, confirm Gang.

Robot responsibilities:

- If hosted, decide automatically.

### 8.15 Win Flow

System responsibilities:

- Validate the winning hand.
- Determine win type:
  - Self draw
  - You Jin / Double You / Triple You
- Reveal all hands.
- Calculate score.
- Update totals.
- Show settlement.
- Provide next round control.

Implemented round-winning scoring table:

| Win type | Base points | Payment model |
| --- | ---: | --- |
| 自摸 / `selfDraw` | 2 | All non-winners pay. Dealer win or dealer payment doubles the payment. |
| 游金 / `youJin` | 4 | All non-winners pay. Dealer win or dealer payment doubles the payment. |
| 双游 / `doubleYou` | 8 | All non-winners pay. Dealer win or dealer payment doubles the payment. |
| 三游 / `tripleYou` | 16 | All non-winners pay. Dealer win or dealer payment doubles the payment. |

Inactive scoring variants retained only as historical rule references / future extension points:

| Variant | Runtime behavior |
| --- | --- |
| 点炮胡 / `discard` | Not offered. The discard may still be claimed for Peng or Gang. |
| 抢杠胡 / `robKong` | Not offered. Added Kong finalizes directly and scores Ming Gang chips. |
| 抢金 / `qiangJin` | Not offered after gold reveal. |
| 三金倒 / `threeGold` | Not offered as a standalone instant win. |

Winning player responsibilities:

- If not hosted, confirm Hu.

Robot responsibilities:

- If hosted, confirm Hu automatically.

Other players:

- Reveal hands during settlement.

### 8.16 Draw Flow

System responsibilities:

- End the round when the wall reaches the configured draw threshold.
- Reveal or summarize hands as needed.
- Preserve previously applied Kong scores and settle the draw without additional win deltas.
- Determine dealer continuation.
- Offer next round.

Player and robot responsibilities:

- No direct action.

## 9. Robot Hosting

### 9.1 Hosting Modes

The game must support:

- Human mode: one human seat, three robot seats.
- Full hosting mode: all four seats controlled by robots.
- Per-seat hosting toggle: any seat can be switched between human and robot control.
- Pause, resume, and step controls for observing automated play.

### 9.2 Robot Decision Priorities

Initial robot strategy:

1. Win if legal.
2. Trigger three-gold win if legal.
3. Rob Kong if legal and available.
4. Kong if the expected value is positive; pass low-value middle-tile open Kong when the triplet supports useful sequences.
5. Peng if it improves hand structure; pass low-value middle-tile Peng when the pair supports useful sequences.
6. Discard the lowest-value tile.

Discard scoring heuristics:

- Prefer discarding isolated honors.
- Prefer discarding isolated terminal tiles.
- Preserve pairs.
- Preserve connected sequences.
- Preserve gold-related tiles.
- Avoid discarding gold unless strategy specifically allows it.
- Prefer discarding tile types already visible in public discards or public melds.

### 9.3 Full Hosting Acceptance

When all four seats are hosted:

- The game must proceed from deal to win or draw without manual input.
- Every robot decision must be logged.
- The user must be able to pause and resume automated play.
- The user must be able to run one action at a time in step mode.

## 10. Functional Requirements

### 10.1 Rules Engine

- The rules engine must be independent from the 3D rendering layer.
- It must expose legal actions for the current state.
- It must validate every player action.
- It must enforce tile visibility boundaries.
- It must support deterministic tests using seeded shuffles or scripted tile walls.

### 10.2 3D Presentation

- The game must use a real 3D engine, not CSS-only pseudo-3D.
- Mahjong tiles must be rendered as 3D objects.
- The table, wall, hands, melds, flowers, and discards must occupy distinct 3D zones.
- Camera, lighting, shadows, and tile animations should make the table readable.
- Public and private tile visibility must be represented visually.
- The UI should support selectable Mahjong skin collections for texture and material comparison during visual iteration.

### 10.3 User Interface

- The UI must show:
  - Current dealer
  - Current turn
  - Current gold tile
  - Player scores
  - Hosting status per seat
  - Available actions
  - Action log
  - Pause/resume/step controls
  - Finish-current-round control for quickly advancing a playable/demo round to settlement
- The first-play UI must default to a compact game-status bar and necessary-action dock rather than always-open side panels.
- Developer controls, skin selection, scenario switching, and texture previews should be grouped inside a collapsed developer console.
- The UI must work for both manual play and full hosting demo mode.
- Practice mode must be reachable from the compact HUD and via `?mode=play`.
- In practice mode, the initial screen must show `开牌`, then `摇骰定庄`, then `庄家摇骰定金位` before normal play.
- In practice mode after a win, clicking `下一局` must start the next round with the winner as dealer and pause at the dealer dice step for gold/draw-position selection.
- In practice mode after gold reveal, the default action dock must expose only the human player's legal actions, while robot-hosted turns advance automatically.
- In practice mode, when the human seat's only legal action is `摸牌`, the system must auto-draw and pause only after a decision action becomes available.

### 10.4 Deployment

- The project must build into static frontend assets.
- The repository should include GitLab Pages or GitDocs deployment configuration.
- README must include a playable link after deployment is configured.
- `npm run challenge:check` must pass locally as the challenge validation gate.

## 11. Acceptance Criteria

The MVP is acceptable when:

- A new round can be started from the browser.
- Four players receive the correct number of tiles.
- Opening flower replacement works.
- Gold reveal works.
- A player cannot Chi.
- A player can Peng.
- A player can perform legal Kongs.
- A player can discard.
- Other players can respond to a discard with Peng or Gang, but not Hu.
- Gang responses take priority over Peng claims on the same discard.
- The game can detect at least standard winning hands.
- Four hosted robots can complete a round without human input.
- A human can start practice mode, open the table, roll dice for dealer, roll for gold reveal, play East manually, receive automatic draws when no decision is required, and have the other three seats robot-hosted.
- A user can trigger a finish-round control and reach settlement plus a ready next-round action.
- The default browser view keeps the developer console collapsed while preserving access to settings and debug controls.
- The 3D table visibly shows hands, wall, flowers, melds, and discards.
- Hidden and public tile areas follow the visibility rules in this document.
- The user can switch between available Mahjong texture collections without restarting the demo.
- The project can be deployed as a static playable site.
- The repository contains the challenge-required documentation files and a local validation command for tests plus static deployment checks.

## 12. Iteration Scope

### MVP

- 144-tile Longyan Mahjong core deck
- Four-player table
- Flower replacement
- Gold reveal
- No Chi
- Peng
- Open Kong
- Concealed Kong
- Basic standard and seven-pairs win detection
- Robot hosting for all seats
- 3D table and tile interaction

### Iteration 2

- White dragon replacement edge cases
- Three-gold instant win
- Opening Qiang Jin instant win
- Rob Kong
- Seven pairs
- Improved robot discard strategy
- Win, draw, MVP Kong score settlement, and flower Kong scoring

### Iteration 3

- You Jin / Double You / Triple You MVP state and settlement
- Follow-discard scoring
- Advanced gold discard restrictions
- Replay and deterministic scenario viewer

## 13. Open Questions

These details need confirmation before final implementation:

- Final confirmation of the complete Longyan scoring table beyond the MVP win/draw/Kong model.
- Exact final scoring treatment for White dragon replacement edge cases.
- Exact Qiang Jin and You Jin edge-case handling for local rule variants.
- Whether advanced Longyan variants should be selectable as rule presets.
- Whether the challenge group will provide an active GitLab Runner or GitDocs path for the optional one-click playable deployment.
