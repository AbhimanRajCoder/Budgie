# Budgie — Money, But Make It Fun (Design System 2.0)

> **A complete, playable personal finance game inspired by Duolingo.**  
> Opening Budgie should feel like opening Duolingo—except instead of learning languages, you're leveling up your financial intelligence through positive reinforcement, daily quests, XP, streaks, and a reactive Budgie mascot.

---

## 1. Visual Direction & Design Principles

Budgie evolves the classic 3D-border Duolingo aesthetic into a **60 / 25 / 10 / 5** color discipline—keeping financial data effortless to scan while making every tap feel like progress:

- **60% Clean Surfaces:** Pure Paper White (`#FFFFFF`) and Snow (`#F7F7F7`) in light mode; Deep Slate (`#131F24`) and Night Card (`#202F36`) in dark mode.
- **25% Vibrant Green & Blue:** Feather Green (`#58CC02`) for wins, primary CTAs, and XP; Macaw Blue (`#1CB0F6`) for Ask Budgie chat, quests, and insights.
- **10% Yellow & Orange Rewards:** Bee Gold (`#FFC800`) and Tangerine (`#FF9600`) for streaks, XP coins, achievements, and 80% budget warnings.
- **5% Red for Critical Alerts:** Cardinal Red (`#FF4B4B`) reserved strictly for over-budget (100%+), failed sync/messages, and destructive actions.
- **Zero Blurred Drop Shadows:** Depth comes 100% from **`2px` solid ink borders and `3px–5px` darker bottom lips** (`borderBottomWidth: 4`). No glassmorphism, no heavy gradients, no generic banking-dashboard clutter.

---

## 2. New Color Palette

### 2.1 Core Theme Tokens

| Token | Light Mode | Dark Mode | Role |
|---|---|---|---|
| `background` | `#FFFFFF` | `#131F24` | Root screen canvas (60% clean surface) |
| `surface` | `#FFFFFF` | `#202F36` | Tactile cards, modals, tab bar |
| `surfaceRecessed` | `#F7F7F7` | `#1A282E` | Search bars, quest sub-rows, chat confirmation cards |
| `text` | `#3C3C3C` | `#FFFFFF` | Primary headings, merchant names, currency figures |
| `textSecondary` | `#777777` | `#AFAFAF` | Dates, subtitles, quest descriptions |
| `textMuted` | `#AFAFAF` | `#6F8590` | Placeholders, disabled labels, delivery timestamps |
| `border` | `#E5E5E5` | `#37464F` | `2px` structural card borders |
| `borderStrong` | `#CECECE` | `#2B3940` | `3px–4px` bottom-lip border on neutral cards & ghost buttons |

### 2.2 Brand, Reward & Semantic Tokens

| Token | Fill Hex | 3D Lip Hex | Soft Wash Hex | Role |
|---|---|---|---|---|
| `primary` *(Feather Green)* | `#58CC02` | `#46A302` | `#D7FFB8` (`#1E3A14` dark) | Primary 3D CTAs, XP gains, on-track budgets, completed quests |
| `primaryOutline` *(Lingot Lime)* | `#A5ED6E` | `#78D636` | — | `2px` glowing border for secondary links & active filter pills |
| `secondary` *(Macaw Blue)* | `#1CB0F6` | `#1899D6` | `#DDF4FF` (`#143447` dark) | User chat bubbles, Ask Budgie, Spending Detective, info banners |
| `gold` *(Bee Gold)* | `#FFC800` | `#E5B400` | `#FFF4CC` (`#3D310A` dark) | XP coins, level badges, achievement trophies, 80% budget warnings |
| `orange` *(Tangerine)* | `#FF9600` | `#E07D00` | `#FFEAD1` (`#3D260A` dark) | Daily streak flame, Category Boss challenges, unusual spending |
| `purple` *(Mystic Plum)* | `#CE82FF` | `#A855F7` | `#F3E8FF` (`#2E1A47` dark) | Rare badges, seasonal events, mascot accessories |
| `danger` *(Cardinal Red)* | `#FF4B4B` | `#EA2B2B` | `#FFDFE0` (`#3D1A1C` dark) | Over-budget (100%+), failed sync/chat, delete actions |

### 2.3 Category Sticker Palette

| Category | Fill Hex | Lip Hex | Icon (`Ionicons`) |
|---|---|---|---|
| Food & Drink | `#FF9600` | `#E07D00` | `restaurant` |
| Transport | `#1CB0F6` | `#1899D6` | `car` |
| Shopping | `#CE82FF` | `#A855F7` | `bag-handle` |
| Bills | `#8B5CF6` | `#7C3AED` | `receipt` |
| Entertainment | `#2B70C9` | `#1E56A0` | `game-controller` |
| Health | `#FF4B4B` | `#EA2B2B` | `heart` |
| Education | `#58CC02` | `#46A302` | `school` |
| Travel | `#00CD9C` | `#00A87E` | `airplane` |
| Other | `#777777` | `#595959` | `sparkles` |

---

## 3. Typography & Playable Framing

- **Typeface:** Rounded geometric sans (`Nunito` / `SF Pro Rounded` on iOS, rounded system sans on Android). All currency and XP numbers use `fontVariant: ['tabular-nums']`.
- **Scale:** `heroDisplay` (`36px`, `800`), `screenTitle` (`26px`, `800`), `heading` (`20px`, `800`), `buttonLabel` (`15px`, `800`, uppercase, `+0.6px` tracking), `bodyBold` (`15px`, `700`), `body` (`15px`, `500`), `caption` (`13px`, `600`), `badge` (`11px`, `800`, uppercase).

### Playable Experience Mapping

| Traditional Finance | Budgie Playable Experience |
|---|---|
| Monthly Budget | **Budget Health Challenge** |
| Expense Tracking | **Daily XP Quest** |
| Savings Goal | **Savings Mission** |
| Spending Analysis | **Spending Detective** |
| Financial Habits | **Weekly Streak** |
| Category Limits | **Category Boss Challenge** |

---

## 4. Gamification Design System *(Critical)*

### 4.1 Core Loop
**Log Expense / Ask Budgie → Earn Instant XP → Advance Daily Quests → Protect Streak → Level Up & Unlock Mascot Accessories.**  
Discipline is driven by **positive reinforcement**, never guilt.

### 4.2 XP, Levels & Rewards
- **XP Actions:**
  - Log an expense: `+10 XP` (bonus `+5 XP` for attaching a receipt photo).
  - Log via Ask Budgie natural language: `+15 XP`.
  - Complete a Daily Quest: `+15` to `+30 XP`.
  - Finish a day under budget: `+25 XP` streak bonus.
- **Level Progression:**
  - Level 1 (*Penny Hatchling*, 0 XP) → Level 2 (*Budget Finch*, 100 XP) → Level 3 (*Savvy Sparrow*, 250 XP) → Level 4 (*Coin Falcon*, 500 XP) → Level 5 (*Treasury Owl*, 1,000 XP).
  - Each level-up triggers a full-screen celebration modal with confetti and unlocks a new Budgie accessory.

### 4.3 Daily Quests & Challenges
Displayed prominently on the **Dashboard** as a compact 3-row **Daily Quests Card**:
- Header: `"Your Daily Quests"` + `"2/3 completed"` + `"50/65 XP"` glossy gold progress bar.
- Example Quests:
  1. `Log 3 expenses` — **Completed** (`+20 XP`, green checkmark)
  2. `Stay under today's budget` — **Completed** (`+30 XP`, green checkmark)
  3. `Review your spending` — **Next quest** (`+15 XP`, Macaw Blue `"GO"` pill)
- **Category Boss Challenges:** Tap any category budget to enter its *Category Boss* view—staying under 80% keeps the boss shield intact.

### 4.4 Achievement Collection
A trophy grid in **Insights** (or **Profile/Settings**) with unlocked colorful 3D badges and locked silhouettes:
- **First Feather:** Log your very first expense.
- **7-Day Flame:** Log expenses 7 days in a row.
- **Receipt Ninja:** Scan and save 5 receipts.
- **Budget Boss:** Finish a full month with all categories on track.
- **Zero-Spend Day:** Complete a day with ₹0 spent.
- **Chat Wiz:** Log 5 expenses using Ask Budgie.

---

## 5. Budgie Mascot Character System *(Critical)*

Budgie is a expressive green-and-gold **parakeet mascot** that reacts dynamically to the user's financial state across the Dashboard, Ask Budgie chat, Empty States, and Alerts:

| State | Expression | Trigger | Copy Tone |
|---|---|---|---|
| **Happy / Cheering** | Big sparkle eyes, wings up | Logged an expense, on track for the month | *"Nice! +10 XP. You're cruising under budget!"* |
| **Celebrating** | Party hat + confetti | Completed all 3 daily quests or leveled up | *"Quest complete! +30 XP earned!"* |
| **Detective** | Holding magnifying glass | Insights tab / anomaly detected | *"Hmm, that Uniqlo spend looks 2x bigger than usual!"* |
| **Shocked** | Wide eyes, feathers puffed | Category hits 100% over-budget | *"Whoa! Food & Drink just crossed 100%. Let's rebalance!"* |
| **Sleeping** | Cozy perch, `Zzz` bubble | No expenses logged in 48+ hours | *"Zzz... Tap + to wake me up and keep your streak!"* |

### Unlockable Mascot Accessories
As users level up, they can equip accessories on Budgie in Settings/Profile:
- **Level 2:** Cool Shades (`#1CB0F6`)
- **Level 3:** Detective Cap (`#FF9600`)
- **Level 4:** Golden Crown (`#FFC800`)
- **Level 5:** Mystic Wizard Hat (`#CE82FF`)

---

## 6. Core UI Components (3D Border System)

- **3D Primary Button:** `primary` (`#58CC02`), `16px` radius, `borderBottomWidth: 4` (`#46A302`), uppercase `15px` `800` white label. Press state: `translateY: 2`, `borderBottomWidth: 2`.
- **Glossy Budget Progress Bar:** `16px` tall pill (`999px`), `border` track, filled with `primary` / `gold` / `danger` + a `4px` inner top shine strip (`rgba(255,255,255,0.32)`).
- **Sticker Expense Row:** `minHeight: 68`, `2px` `border` + `3px` `borderStrong` bottom lip, `44x44` vibrant category squircle with `3px` darker bottom lip, bold `tabular-nums` amount.
- **Ask Budgie Chat:** `maxWidth: 80%` bubbles (`#1CB0F6` user bubble with `#1899D6` lip; `#FFFFFF` / `#202F36` Budgie bubble with `2px` border), quest-style confirmation cards, and `2px` Lingot Lime (`#A5ED6E`) suggestion chips.
- **Offline & Sync Banners:** High-contrast top strips (`goldSoft` for offline, `secondarySoft` for pending sync, `primarySoft` for synced) that never block local logging.

---

## 7. Animated Interaction Guidelines

- **Button Press Physics:** `100ms` spring down (`translateY: 2`, `borderBottomWidth: 2`) on `onPressIn`, spring back on `onPressOut`.
- **Animated XP Counters:** Count up smoothly (`+10 XP` floating pill) when an expense is logged.
- **Progress Bar Fill:** Smooth `400ms` ease-out width transition whenever spending updates.
- **Confetti Celebrations:** Lightweight burst of green/gold/blue confetti particles on quest completion, streak milestones, and level-ups.
- **Bottom-Sheet Modals:** Smooth slide-up transitions for `AddExpenseModal` and `ReceiptPreviewModal`.
- **Skeleton Shimmer:** Soft pulsing `surfaceRecessed` placeholders during initial data loads.

---

## 8. Empty States & Onboarding

- **New User Dashboard:** Sleeping/waving Budgie mascot + `"Ready for your first quest?"` + single big 3D green `"LOG FIRST EXPENSE (+10 XP)"` button.
- **Filtered Empty List:** Detective Budgie + `"Nothing matched those filters"` + `"CLEAR FILTERS"` ghost 3D button.
- **Insufficient Insights Data:** `"Log 3 expenses this month to unlock Spending Detective & Forecasts!"`

---

## 9. Sound Effects & Haptics

- **Haptics (`expo-haptics`):**
  - `ImpactFeedbackStyle.Light`: Filter chip tap, tab switch, 3D button press-in.
  - `NotificationFeedbackType.Success`: Expense saved, XP earned, quest completed.
  - `NotificationFeedbackType.Warning`: Budget hits 80% or unsaved-changes prompt.
- **Optional Sound Effects** *(toggleable in Settings, respects device mute)*:
  - Soft wooden pop on button press, cheerful 2-note coin chime on `+XP`, fanfare chime on level-up.

---

## 10. Seasonal Events & Leaderboards *(Future / Phase 2)*

- **Monthly Savings League:** Opt-in, privacy-first friendly league where users compete on *% of budget stayed on track* (never raw rupee/dollar amounts).
- **Seasonal Events:** Limited-time themed quests (e.g., *No-Takeout November*, *Holiday Budget Shield*) awarding exclusive seasonal Budgie accessories.

---

## 11. Do's and Don'ts

### Do
- **Follow the 60 / 25 / 10 / 5 color split** so the app stays vibrant yet effortless to read.
- **Use `2px` borders + `3px–4px` darker bottom lips** on every interactive card and button.
- **Celebrate small wins** with XP pills, Budgie reactions, and positive copy.
- **Use `tabular-nums`** on all currency, XP, and percentage figures.

### Don't
- **Don't use blurred drop shadows, glassmorphism, or dark banking gradients.**
- **Don't shame users for overspending**—have Shocked Budgie offer a helpful next step instead.
- **Don't block offline logging or manual entry** when permissions or network are unavailable.
