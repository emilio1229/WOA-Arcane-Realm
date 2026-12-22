# WoA: Rise of the Wizard — Piskel source art

These are editable Piskel model-version-2 projects for the first pixel-art pass. Open the `.piskel` files in Piskel to edit the layers and animation frames, then export transparent PNG sprite sheets for the Phaser game.

## Open and edit

1. Open the Piskel editor: https://www.piskelapp.com/
2. Choose **Import** and open a project from this folder.
3. Edit the frames on the timeline. Unit sheets are four 32×40 frames arranged horizontally at 8 FPS.
4. Export as a transparent PNG sprite sheet, keeping the frame order left-to-right.
5. Replace the matching runtime PNG in `public/assets/idle/` and keep the `.piskel` source in this folder.

## First asset set

| Piskel project | Runtime PNG | Frames | Purpose |
|---|---|---:|---|
| `wizard.piskel` | `wizard.png` | 4 | Arcane ally walk loop |
| `knight.piskel` | `knight.png` | 4 | Armored ally walk loop |
| `goblin.piskel` | `goblin.png` | 4 | Basic enemy walk loop |
| `brute.piskel` | `brute.png` | 4 | Heavy enemy walk loop |
| `boss.piskel` | `boss.png` | 4 | Realm guardian walk loop |
| `fortress_stage_1.piskel` | `fortress_stage_1.png` | 1 | Starting fortress |
| `fortresss_stage_2.piskel` | `fortress_stage_2.png` | 1 | Fortress level 3 form |
| `fortresss_stage_3.piskel` | `fortress_stage_3.png` | 1 | Fortress level 5 form |
| `shattered_frontier.piskel` | `shattered_frontier.png` | 1 | Starter realm background |

| `fortress_stage_4.piskel` | `fortress_stage_4.png` | 1 | Fortress level 8 form |
| `fortress_stage_5.piskel` | `fortress_stage_5.png` | 1 | Fortress level 12 form |

## Art rules

- Keep transparent backgrounds on characters and fortress assets.
- Keep the palette consistent: deep WoA violet, aged gold, muted stone, restrained pink magic, and readable skin/armor accents.
- Preserve the 32×40 unit frame size and baseline when editing unit animations.
- Do not smooth or blur exports; Phaser runs with pixel-art rendering enabled.
- Keep silhouettes readable at phone scale. The game is a simple idle battler, so animations should be short and loop cleanly.

These are first-pass original pixel-art assets, not final polished production art. The source projects remain editable in Piskel.
