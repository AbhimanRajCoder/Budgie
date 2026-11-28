# Budgie — Design System & Visual Specification

> **A calm financial desk with tactile, friendly clarity.**  
> Crisp white cards float on a cool chalk canvas (`#F6F7FB`) in light mode—and invert to deep midnight (`#0B1120`) in dark mode—anchored by bold tabular currency figures, tactile pressable actions, and disciplined semantic color for budget health.

---

## 1. Inspiration Synthesis

This design system unifies the strongest patterns from `/INSPIRATION`:

- **Calm Two-Level Surface Hierarchy** *(Quizlet, Deta Surf)*: A cool, distraction-free page canvas (`#F6F7FB`) paired with crisp white cards (`#FFFFFF`) and recessed secondary panels (`#F3F4F6`), keeping financial data readable without visual clutter.
- **Tactile, Pressable Controls** *(Duolingo, Bento)*: Primary actions use a crisp, tactile bottom-border / press-state feel and pill-shaped filter chips (`999px`) rather than heavy, muddy drop shadows.
- **Editorial Numeric Scale** *(Promova, SuperHi Plus)*: Oversized, tight-tracked currency figures (`32px–36px` bold with `tabular-nums`) carry the visual hierarchy on the Dashboard and Detail screens, while body copy stays clean and understated.
- **Disciplined Single Accent + Semantic Status** *(Quizlet, SuperHi Plus)*: Cobalt Blue (`#2563EB`) is the single interactive brand accent; green, amber, and red are reserved strictly for budget health, anomalies, and sync/delivery states.

---

## 2. Tokens — Colors

### 2.1 Light & Dark Theme Tokens

| Token | Light Mode | Dark Mode | Role |
|---|---|---|---|
| `background` | `#F6F7FB` | `#0B1120` | Root screen canvas behind all cards |
| `surface` | `#FFFFFF` | `#111827` | Primary card surfaces, tab bar, modals, inputs |
| `surfaceElevated` | `#FFFFFF` | `#1F2937` | Recessed panels, confirmation cards inside chat, nested containers |
| `text` | `#111827` | `#F9FAFB` | Headlines, amounts, merchant names, primary labels |
| `textSecondary` | `#4B5563` | `#D1D5DB` | Subtitles, category labels, dates, helper copy |
| `textMuted` | `#9CA3AF` | `#6B7280` | Placeholders, disabled states, delivery timestamps |
| `border` | `#E5E7EB` | `#1F2937` | 1px structural card borders, hairlines, input outlines |
| `primary` | `#2563EB` | `#3B82F6` | Primary CTAs, active tab icon, hero card fill, links |
| `primarySoft` | `#DBEAFE` | `#1E3A8A` | Active filter chips, draft resume banner, bot avatar wash |
| `success` | `#16A34A` | `#22C55E` | On-track budgets, synced confirmation |
| `successSoft` | `#DCFCE7` | `#14532D` | "Back online — synced" banner, on-track badge fill |
| `warning` | `#D97706` | `#F59E0B` | Close-to-limit budgets (80%+), anomaly flags, pending sync |
| `warningSoft` | `#FEF3C7` | `#78350F` | Offline banner, unusual spending cards, permission notice |
| `danger` | `#DC2626` | `#EF4444` | Over-budget (100%+), failed sync/chat, delete actions |
| `dangerSoft` | `#FEE2E2` | `#7F1D1D` | Error alerts, sign-out button, over-budget badge fill |
| `skeleton` | `#E5E7EB` | `#1F2937` | Loading skeleton placeholders |

### 2.2 Chat Bubble Tokens

| Token | Light Mode | Dark Mode | Role |
|---|---|---|---|
| `userBubble` | `#2563EB` | `#3B82F6` | Right-aligned user message bubble |
| `userBubbleText` | `#FFFFFF` | `#FFFFFF` | Text inside user bubble |
| `assistantBubble` | `#FFFFFF` | `#1F2937` | Left-aligned Budgie reply bubble (with `1px` `border`) |
| `assistantBubbleText` | `#111827` | `#F9FAFB` | Text inside assistant bubble |

### 2.3 Category Color Palette

Each category uses its color at `100%` for the icon stroke and `12%–15%` opacity (`${color}20`) for its `30px–40px` rounded icon container:

| Category | Hex | Icon (`Ionicons`) |
|---|---|---|
| Food & Drink | `#F97316` | `restaurant-outline` |
| Transport | `#3B82F6` | `car-outline` |
| Shopping | `#EC4899` | `bag-handle-outline` |
| Bills | `#8B5CF6` | `receipt-outline` |
| Entertainment | `#14B8A6` | `film-outline` |
| Health | `#EF4444` | `medkit-outline` |
| Education | `#6366F1` | `school-outline` |
| Travel | `#0EA5E9` | `airplane-outline` |
| Other | `#6B7280` | `ellipsis-horizontal-circle-outline` |

---

## 3. Tokens — Typography

Use the platform's native geometric/humanist sans (`SF Pro` on iOS, `Roboto` on Android; `Inter` or `Plus Jakarta Sans` if custom-loaded). All currency values should use `fontVariant: ['tabular-nums']` so numbers align cleanly in lists and progress bars.

| Role | Size | Weight | Line Height | Tracking | Usage |
|---|---|---|---|---|---|
| `display` | `32–34px` | `800` | `1.1` | `-0.5px` | Monthly total hero figure, Expense Detail amount |
| `screenTitle` | `26px` | `800` | `1.2` | `-0.3px` | Top-level tab titles (`Dashboard`, `Expenses`, `Insights`, `Settings`) |
| `heading` | `20px` | `700` | `1.25` | `-0.2px` | Auth card headings, modal titles |
| `sectionTitle` | `16–17px` | `700` | `1.3` | `0` | Section headers (`Monthly Budgets`, `Unusual Spending`) |
| `bodyBold` | `15px` | `600` | `1.35` | `0` | Merchant names, button labels, budget category names |
| `body` | `15px` | `400`–`500` | `1.45` | `0` | Chat messages, form inputs, notes |
| `caption` | `12–13px` | `500`–`600` | `1.35` | `0` | Dates, category subtitles, sync status, forecast subtext |
| `micro` | `10–11px` | `700` | `1.2` | `+0.6px` | Health badges (`On track`), `Unusual` pill, uppercase section labels |

---

## 4. Tokens — Spacing, Radii & Elevation

**Base unit:** `4px` (8px primary grid)

### 4.1 Spacing Scale
- `xs`: `4px` — Tight inline icon/text gaps
- `sm`: `8px` — Chip gaps, card-to-card vertical rhythm
- `md`: `12px` — Standard card internal padding (compact rows) & form gaps
- `lg`: `16px` — Screen horizontal gutter (`16px`–`24px`) and hero card padding
- `xl`: `24px` — Empty state padding, auth card spacing
- `xxl`: `32px` — Bottom scroll clearance above tab bar

### 4.2 Border Radius
- `sm` (`8px`): Icon boxes, form inputs, inline alerts, confirmation sub-cards
- `md` (`12px`): Standard list rows, budget cards, action buttons
- `lg` (`16px`): Hero summary card, auth cards, chat bubbles, empty-state panels
- `full` (`999px`): Filter chips, suggestion pills, status badges, circular FAB/send buttons

### 4.3 Elevation & Borders
Budgie favors **crisp `1px` borders** over heavy blurred shadows (inspired by Duolingo, Bento, and SuperHi):
- **Standard Cards & Rows:** `borderWidth: 1`, `borderColor: colors.border`, `shadowOpacity: 0` (clean flat separation).
- **Pressable Feedback:** `opacity: 0.82` on press (`Pressable`), paired with `expo-haptics` on save/budget commit.
- **Tactile Primary CTA:** Solid `primary` fill (`#2563EB`) with optional `borderBottomWidth: 3` in `#1D4ED8` for a subtle physical pressable feel.

---

## 5. Core Components

### 5.1 Hero Summary Card (Dashboard)
- **Surface:** Solid `primary` (`#2563EB`), `16px` radius, `16px`–`20px` padding.
- **Content:**
  - Eyebrow label (`Spent this month`) in `#DBEAFE`, `13px` `600`.
  - Oversized amount (`₹18,420`) in `#FFFFFF`, `34px` `800`.
  - Translucent forecast pill (`rgba(255,255,255,0.16)`, `8px` radius): `"At this pace you'll spend ₹X by month end."`

### 5.2 Budget Progress Bar
- **Container:** `surface` fill, `1px` `border`, `12px` radius, `12px` padding.
- **Header:** Category icon (`30x30`, `8px` radius, tinted background) + category label on left; status pill (`On track` / `Close to limit` / `Over budget`) on right.
- **Track:** `8px` height, `999px` radius, `border` background; inner fill uses `success`, `warning`, or `danger` clamped to `100%`.
- **Footer:** `₹spent / ₹limit` left-aligned, percentage right-aligned.

### 5.3 Expense Row
- **Container:** `surface` fill, `1px` `border`, `12px` radius, `12px` padding, `minHeight: 64px` (accessible tap target).
- **Left:** `40x40` tinted category icon box (`8px` radius).
- **Middle:** Merchant name (`15px` `600`), optional receipt icon, optional `Unusual` pill (`warningSoft`/`warning`), and `Category · YYYY-MM-DD` subtitle.
- **Right:** Negative amount (`-₹240`, `15px` `700`) and optional sync indicator (`Pending`, `Syncing…`, `Failed`).

### 5.4 Chat Bubbles & Confirmation Cards (Ask Budgie)
- **Layout:** `maxWidth: '80%'` so bubbles never stretch edge-to-edge; text wraps naturally.
- **User Bubble:** Right-aligned, `primary` fill, white text, `16px` radius, with delivery status (`Sending…` → `Sent` → `Delivered` or red `Failed · Tap to retry`) directly below.
- **Assistant Bubble:** Left-aligned, `assistantBubble` fill with `1px` `border`, optional embedded **Confirmation Card** (`background` fill, `8px` radius, `1px` `border`) with title, subtitle, and `View Expense →` / `View Category →` link.
- **Input Dock:** Pinned above the keyboard via `KeyboardAvoidingView`, bordered top bar (`surface`), `16px` rounded multiline `TextInput`, and `42x42` circular send button.

### 5.5 Status & Offline Banners
- Full-width slim strips (`8px` vertical padding, `12px` horizontal padding) pinned at the top of `SafeAreaView`:
  - **Offline:** `warningSoft` background, cloud-offline icon, `"Showing saved data — offline · N waiting to sync"`.
  - **Pending Sync (Online):** `primarySoft` background, sync icon, `"N changes waiting to sync · Tap to sync"`.
  - **Synced Confirmation:** `successSoft` background, checkmark icon, `"Back online — all changes synced"`.
  - **In-App Budget Alert:** Tappable banner that deep-links directly to `CategoryDetail` when tapped.

---

## 6. Screen Architecture & Navigation

- **Auth Stack (Separate):** `Login` → `Signup` (centered card layout on `background`, inline error banners).
- **Bottom Tabs (5):** `Dashboard` · `Expenses` · `Assistant` · `Insights` · `Settings`.
- **Drill-Down Stack:**
  - `Expenses` / `Dashboard` → `ExpenseDetail`
  - `Dashboard` / `Insights` / `Notifications` → `CategoryDetail`
  - `Dashboard` / `Settings` / `CategoryDetail` → `BudgetEditor`
- **Modals:**
  - `AddExpenseModal` (numeric keypad for amount, auto-saved drafts, unsaved-changes guard)
  - `ReceiptPreviewModal` (dark `#000000` canvas, full-bleed `contain` preview, `Retake / Cancel` vs. `Use Photo`)

---

## 7. Do's and Don'ts

### Do
- **Keep `primary` (`#2563EB`) as the single action color** so primary buttons, active tabs, and links are unmistakable.
- **Use `tabular-nums` and bold weights (`700–800`) on currency amounts** to make totals scannable at a glance.
- **Show immediate local state** (saved expenses, drafts, offline banners) before network sync completes.
- **Provide explicit loading, error (with Retry), and empty states** on every data-driven screen.
- **Respect safe areas (`SafeAreaView`) and minimum `44px` tap targets** on all interactive controls.

### Don't
- **Don't stack heavy blurred drop shadows**—use `1px` `border` separation and surface contrast instead.
- **Don't stretch chat bubbles edge-to-edge**—cap at `80%` width for clear sender/receiver rhythm.
- **Don't use warning/danger colors for decorative UI**—reserve amber and red strictly for budget thresholds, anomalies, and errors.
- **Don't block manual expense entry when camera/photo permissions are denied**—always offer a graceful fallback and `Open Settings` link.
