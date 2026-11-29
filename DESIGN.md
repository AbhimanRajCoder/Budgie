# DESIGN.md — Budgie (Matiks Dark-Mode Arena Edition)

## 1. Visual Philosophy & Aesthetic Direction
* **Archetype:** Competitive Dark-Mode Gamified Personal Finance Arena.
* **Core Vibe:** High-contrast, kinetic, arcade-meets-fintech precision. Inspired by Matiks, Chess.com's competitive Elo dashboards, and Linear's razor-sharp dark surfaces.
* **Surface Strategy:** Deep charcoal/obsidian canvases (`#121212` / `#161616`) paired with elevated dark-slate cards (`#1A1A1A` / `#222222` / `#2C2C2C`), ultra-thin hairline borders (`1px solid #2D2D2D`), and high-saturation electric accents used strictly for interactive states, ratings, streaks, and primary calls-to-action.
* **Brand Mark:** Geometric Budgie / Ratio glyph rendered in electric lime (`#B8FF47`) on dark obsidian (`#141414`).

---

## 2. Color System & Design Tokens

### 2.1 Background & Surface Hierarchy
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#121212` | Primary app background |
| `--bg-surface-1` | `#1A1A1A` | Bottom tab bar, top status containers, inactive pills |
| `--bg-surface-2` | `#222222` | Standard dashboard cards, expense rows, budget cards |
| `--bg-surface-3` | `#2C2C2C` | Pressed states, elevated modals, input fields |

### 2.2 Brand & Semantic Accents
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--accent-lime` | `#B8FF47` / `#A3E635` | Brand mark, active bottom-nav icon, positive deltas, active timeframe pill |
| `--accent-emerald` | `#22C55E` | Currency/on-track badges, forecast rings, synced states |
| `--accent-lavender` | `#A78BFA` / `#9F85FF` | Primary CTAs (`border: 1.5px solid #A78BFA`), chat confirmation cards, rare achievements |
| `--accent-amber` | `#F59E0B` | Streak flame badge, XP coins, 80% warning, unusual clues |
| `--accent-cyan` | `#38BDF8` | Ask Budgie user bubbles, live status pills, secondary info |
| `--accent-crimson` | `#EF4444` | Over-budget (100%+), error states, failed sync/chat |
| `--accent-blush` | `#F4B8C8` | Player tier banner background (`BUDGET MASTER`) |

### 2.3 Borders & Text
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--border-subtle` | `1px solid #2D2D2D` | Default card outlines, stat boxes, filter pills |
| `--border-active-amber` | `1.5px solid #F59E0B` | Highlighted quest / unusual cards |
| `--border-active-lavender` | `1.5px solid #A78BFA` | Primary bottom buttons & active CTA borders |
| `--border-active-lime` | `1px solid #A3E635` | Active filter pills |
| `--text-primary` | `#FFFFFF` | Primary headings, amounts, merchant names |
| `--text-secondary` | `#9CA3AF` | Subtitles, inactive tab labels, micro-labels |
| `--text-muted` | `#6B7280` | Handles, secondary metadata, timestamps |

---

## 3. Typography System
* **Tabular Numerals (`tabular-nums`):** Mandatory on all currency totals (`₹18,420`), XP counters, percentages, and dates.
* **Hero / Card Display:** `28px–36px`, Weight `800`, tight tracking (`-0.5px`).
* **Section Overlines:** `11px`, Weight `700`, `UPPERCASE`, wide letter-spacing (`+1.2px`), `#9CA3AF`.
* **Stat Figures:** `22px–26px`, Weight `800`, Tabular numerals, `#FFFFFF`.

---

## 4. Layout, Spacing & Elevation
* **Base Grid:** `4px` spatial unit (`4, 8, 12, 16, 20, 24, 32px`).
* **Radii:** `16px` primary feature cards, `12px` stat/expense cards, `10px` inputs/tiles, `9999px` filter pills & resource capsules.
* **Elevation:** Flat dark-mode layering without heavy drop shadows—depth comes strictly from background luminance stepping (`#121212` → `#1A1A1A` → `#222222` → `#2C2C2C`) and `1px` crisp borders.

---

## 5. 6-Sound Micro-Interaction Audio System
Synthesized locally via `expo-av` with zero network latency (respects `settings.soundEnabled`, paired with `expo-haptics`):

1. **`tap`** — Crisp 20ms mechanical click (`880Hz` sine/triangle blip) on keypad keys, filter chips, and tab switches.
2. **`success`** — Bright ascending 2-note chime (`C5 → E5`) when an expense or budget is saved.
3. **`xp`** — Arcade coin arpeggio (`E5 → G5 → B5`) when `+XP` is earned.
4. **`levelUp`** — 4-note triumphant synth fanfare (`C5 → E5 → G5 → C6`) on quest completion or achievement unlock.
5. **`alert`** — Attention double-pulse (`A4 → A4`) on 80%/100% budget alerts or unusual spending warnings.
6. **`error`** — Soft low thud (`190Hz → 140Hz`) on validation error, failed sync/chat, or delete.

---

## 6. Motion & Micro-Interaction Guidelines
* **Instant Press Feedback:** `scale(0.96)` + surface shift (`#222222` → `#2C2C2C`) with light haptic impact + `tap` sound.
* **Bottom Navigation Bar:** Fixed 5-tab bar (`height: 64px`, `#141414`, top border `1px solid #222222`). Active item renders in electric lime (`#A3E635`); inactive items in `#6B7280`.
