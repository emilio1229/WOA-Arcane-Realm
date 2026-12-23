# WoA: Rise of the Wizard — idle game plan

## Direction

This repository is being repurposed from the Arcane Realm active-RPG prototype into **WoA: Rise of the Wizard**, a simple, mobile-friendly Wizards of Ark idle battler. The idle game is the primary product direction. Work stays on `feat/woa-rise-of-the-wizard-idle`; `main` remains untouched.

## The simple gameplay loop

1. Allies automatically leave the fortress and fight enemies.
2. Defeated enemies drop gold.
3. Spend gold on only two core upgrades: the fortress and the army.
4. Waves get harder, with a larger guardian every fifth wave.
5. Check back later for capped offline gold.

No inventory, crafting, manual combat, skill-tree maze, or extra currencies in the first version. Long-term depth comes from more allies, stronger enemies, boss milestones, visibly larger fortress stages, and additional realms added as straightforward chapters.

## Art direction — Piskel pixel art

- 2D side-view pixel art only; no 3D models, scenes, or 3D-rendered presentation.
- Piskel-compatible `.piskel` files are the editable source for characters, enemies, fortress stages, and realm backgrounds.
- Export transparent PNG sprite sheets for Phaser. Unit sprites use a consistent 32×40 frame size, four frames per horizontal sheet, and 8 FPS.
- WoA palette: deep violet, restrained magical pink, aged gold, muted stone, and readable armor/robe accents.
- Keep silhouettes readable at phone scale. Pixel edges stay crisp; never smooth or blur sprite exports.
- The fortress is a headline visual: stage artwork must change at major upgrade milestones, not just a number or tint.
- Populate the battlefield with multiple allies and enemies. Regular waves can field up to 18 enemies in staggered rows; bosses use a larger silhouette and dedicated live health bar.

## Core game systems

### Automatic battle
- Wizard and knight allies spawn from the fortress, find targets, advance, and attack automatically.
- Goblins and brutes approach the allied line in staggered formations of up to 18; the realm guardian appears every fifth wave and enrages below half health.
- Units have simple health, damage, speed, and attack timing. No player combat controls are required.
- Keep on-screen unit counts bounded for mobile performance.

### Progression
- Gold is the only spendable resource in the first version.
- Fortress upgrades change the visible fortress at levels 3, 5, 8, and 12.
- Army upgrades increase ally strength and the number of allies that can be deployed.
- Enemy health and rewards scale with the wave. Boss defeats grant a larger gold reward.
- Local save/restore and offline rewards are device-local and capped at eight hours; they are not secure or server-authoritative.

### Realms
- Additional realms are a later content chapter, not another system to manage in the first screen.
- Each realm will reuse the same simple battle loop with its own Piskel background, enemies, allies, and guardian.

## Technical approach

- Reuse the existing Vite + TypeScript + Phaser 3 shell.
- Use Phaser for 2D sprite sheets, animation, scene layout, and battle presentation.
- Keep the idle loop automatic and UI limited to gold, wave, fortress upgrade, and army upgrade.
- Keep the scene mobile-friendly, use delta-time movement, bounded unit counts, and pixel-art rendering.
- Store editable art projects in `art/piskel/` and runtime PNG exports in `public/assets/idle/`.
- Do not add backend services, accounts, payments, Discord integration, or multiplayer without explicit approval.

## Migration guardrails

- Keep changes on `feat/woa-rise-of-the-wizard-idle`; never overwrite `main` as part of this work.
- Do not touch the WoA website or Discord bot repositories.
- Do not claim a build, browser playtest, or deployment passed unless it was actually run.
- Keep commits focused and explain visible changes.

## Current status

- Made `index.html` and `/idle.html` open the Phaser idle battle; preserved the original active-RPG prototype at `/arcane-realm.html`.
- Replaced procedural character/fortress placeholder drawings with Piskel-compatible pixel-art source projects and PNG runtime sprite sheets.
- First art set includes wizard, knight, goblin, brute, realm guardian, five fortress stages, and the Shattered Frontier background.
- First playable loop includes automatic battles, waves, a boss every fifth wave, gold rewards, two upgrades, local saving, and capped offline gold.
- TypeScript syntax and Piskel/PNG structure checks were run locally. A full dependency-backed build and browser playtest are still pending; the branch is not deployed.
