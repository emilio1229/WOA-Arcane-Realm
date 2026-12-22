# WoA: Rise of the Wizard — idle game rebuild plan

## Product direction

This repository is being repurposed from the Arcane Realm active-RPG prototype into **WoA: Rise of the Wizard**, a lightweight, mobile-friendly fantasy idle game for the Wizards of Ark community.

The idle game is now the primary product direction for this repository. Preserve useful original art and engineering infrastructure where it helps, but do not preserve active-RPG mechanics merely for compatibility.

## Player experience

A player manages and grows a wizard's magical fortress while an expedition force automatically marches out to battle waves of enemies.

The game should be immediately understandable:
1. Allies automatically leave the fortress and fight enemies.
2. Defeated enemies generate the game's progression resources.
3. Players spend resources on fortress, army, and magical upgrades.
4. The fortress visibly grows and becomes more impressive as its level rises.
5. Enemy waves become more challenging, with major boss encounters at milestone waves.
6. Unlocking new realms expands the battlefield, enemy roster, allies, and upgrade path.

The game is simple to operate, but should offer long-term progression depth. It should feel rewarding to check in, upgrade, unlock, and watch the army become stronger without requiring constant tapping or active combat.

## Visual direction — strict

- **2D / 2.5D only. No 3D models, 3D scenes, or 3D-rendered game presentation.**
- Side-view battlefield composition: wizard fortress on one side, allied force moving toward enemies on the other.
- Illustrated, polished fantasy art with a restrained low-poly-inspired shape language; not childish or overly cartoonish.
- WoA visual identity: rich arcane purple, magical pink, aged gold, stone, timber, and luminous spell effects.
- Keep silhouettes and action readable at phone scale.
- Use layered realm backdrops, subtle environmental motion, ambient magic, and depth from overlapping 2D layers/parallax rather than 3D geometry.
- Keep the fortress central to the experience. Upgrades must produce visible architectural changes: taller towers, added wings, stronger walls, banners, glowing runes, bridges, and magical structures.
- Populate battles with many allies and enemies. Avoid a lonely one-unit-versus-one-unit scene.
- Bosses should read as major encounters through scale, silhouette, effects, and a distinct health display.
- Keep UI clean, legible, compact, and consistent with the world. Avoid clutter and excessive panels.

## Gameplay systems

### Automatic battle
- Allies spawn or deploy from the fortress and advance automatically.
- Allies select targets and attack without requiring manual combat input.
- Enemies approach or defend their position and fight the allied force.
- Combat feedback includes clear hit flashes, projectiles, spell impacts, health bars where useful, and defeat effects.
- The simulation must be lightweight and support multiple units on screen.
- Provide sensible limits/aggregation so late-game armies do not overwhelm mobile devices.

### Waves and bosses
- Waves progress automatically while the player is in the battle.
- A boss appears on a predictable milestone cadence, initially every fifth wave.
- Boss waves are clearly announced and visually distinct.
- Bosses have larger health pools, distinct attacks/telegraphs, and meaningful milestone rewards.
- Do not make boss fights require reflex-based player control; the core game remains idle/automatic.

### Fortress progression
- Fortress level is a headline progression track.
- Each major milestone changes the actual fortress artwork/structure, not just a number or color tint.
- Upgrade visuals should be cumulative and coherent so a high-level fortress looks substantially larger and more powerful than its starting form.
- Upgrades can unlock towers, walls, wings, banners, magical conduits, gates, and other readable architectural elements.

### Allies and enemies
- Include a varied roster of allies with distinct silhouettes, roles, and attack styles.
- Include many enemy archetypes across realms, with recognizable visual identities and escalating threats.
- Roster growth should be data-driven so new units can be added without rewriting the battle loop.
- Allies and enemies should be authored as original WoA fantasy artwork, not generic emoji placeholders.

### Realms
- Realms provide progression chapters with distinct palettes, backgrounds, enemy sets, allies, and bosses.
- Realm transitions should feel like meaningful unlocks while retaining the same easy-to-read battle layout.
- Use reusable 2D layers and data-driven realm definitions.

### Idle/offline progression
- Design progression around automatic play and a clear idle loop.
- Offline rewards should be calculated from elapsed time with a cap and server-safe validation if/when accounts or backend persistence are introduced.
- For the local prototype, keep persistence explicit and robust; do not imply secure or authoritative rewards when state is client-only.
- Avoid monetization or paid-currency assumptions unless the user explicitly defines them.

## Technical approach

- First inspect and reuse the existing Vite + TypeScript + Phaser 3 shell only where it remains useful.
- Replace the active RPG scene and interface with a dedicated idle-game scene and UI.
- Use Phaser as a 2D renderer for sprites, layers, animation, camera, and lightweight battle presentation. Do not use Phaser 3D plugins or add a 3D engine.
- Keep game simulation separate from rendering and UI. Use data-driven definitions for units, waves, bosses, realms, fortress milestones, and upgrades.
- Keep simulation deterministic where practical so it can be tested independently of animation frame rate.
- Use delta-time updates, pooled/reused visual objects, and sensible on-screen entity limits for mobile performance.
- Preserve the existing asset validation/scaffolding workflow where it helps. Replace or retire RPG-specific assets only after checking references.
- Keep accessibility and responsive behavior: readable mobile UI, safe touch targets, reduced-motion support, and desktop support.

## Migration guardrails

- Work on branch `feat/woa-rise-of-the-wizard-idle`; do not overwrite the existing `main` branch.
- Preserve the original RPG state on `main` as historical work unless the user explicitly asks to replace it.
- Do not touch the WoA website or Discord bot repositories.
- Do not add backend services, Discord production integration, accounts, payments, or live player data without explicit approval.
- Do not claim that builds, tests, browser playtests, or deployment passed unless they were actually run.
- Keep commits focused and explain what visibly changed.

## First playable milestone

A first useful idle-game build should include:
1. A polished side-view 2D/2.5D battlefield with a visibly illustrated starter fortress.
2. A continuously growing group of allied units marching from the fortress.
3. Several enemy types approaching from the opposite side.
4. Automatic target selection, attacks, damage, defeat, and wave progression.
5. A boss encounter on a milestone wave.
6. A working resource counter and a small set of meaningful upgrade buttons.
7. At least three visually distinct fortress upgrade stages.
8. Responsive layout and basic local save/restore.
9. A simple, readable way to unlock or preview the next realm.

The milestone is not complete if it only shows a static mockup, counters without a battle, or a fortress whose upgrades change only text.

## Current status

- Repository inspected: Vite + TypeScript + Phaser 3 foundation, with existing isometric sanctuary, active movement, NPC, spell, familiar, and enemy code.
- New idle-game feature branch created from `main`.
- This document records the new product direction; the active-RPG implementation has not yet been replaced.
