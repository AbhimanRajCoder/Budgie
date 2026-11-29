# Budgie — Implementation & QA Checklist

Source: [prd.md](file:///Users/abhimanraj/Budgie/prd.md) · Design: [DESIGN.md](file:///Users/abhimanraj/Budgie/DESIGN.md)

---

## 1. Account & Session
- [x] Sign up and log in with email and password **(C3)** *(mock auth)*
- [x] Persist login session across app close and reopen **(C3)**
- [x] Show friendly error messages for wrong password, no internet, and server errors **(C3, C6)**
- [x] Sign out from Settings

## 2. Dashboard (Home)
- [x] Display total spent this month at a glance
- [x] Show end-of-month forecast ("At this pace you'll spend ₹X by month end.")
- [x] Render budget progress bars per category; tapping a bar opens that category's detail screen **(C2)**
- [x] Show unusual spending strip highlighting odd expenses
- [x] Show "Continue where you left off" card that reopens the last viewed expense **(C3)**
- [x] Provide loading skeleton, error state with Retry, and empty state for new users **(C3)**
- [x] Support pull-down to refresh

## 3. Expense Tracking
- [x] Add expense form: amount, category, merchant, date, note, and optional receipt photo
- [x] Open numeric keypad for amount field
- [x] Draft auto-save: preserve half-typed expense when leaving screen or closing the app **(C1, C3)**
- [x] Warn user before discarding unsaved changes **(C2)**
- [x] Smooth-scrolling expense list with incremental pagination/load-more **(C3)**
- [x] Search and filter by category and date range; persist selected filters across sessions **(C3)**
- [x] Expense detail screen displaying all info and receipt image, with edit and delete actions **(C2)**
- [x] Show visible loading, error (with Retry), and empty states on every list **(C3)**
- [x] Show saved data immediately, then refresh quietly in the background **(C3)**
- [x] Show "Showing saved data — offline" banner when disconnected **(C3, C6)**

## 4. Categories & Budgets
- [x] Include ready-made categories: Food & Drink, Transport, Shopping, Bills, Entertainment, Health, Education, Travel, Other
- [x] Set a monthly budget per category
- [x] Configure warning threshold per budget (default 80%)
- [x] Category detail screen: spending vs. budget, mini chart, and all expenses in that category **(C2)**
- [x] Show budget health status at a glance: on track, close to limit, over budget

## 5. Ask Budgie — Chat Assistant **(C4)**
- [x] Natural-language quick add (e.g., "coffee 120 at Starbucks", "uber 340 yesterday")
- [x] Natural-language questions (e.g., "How much did I spend on food this month?")
- [x] Natural-language commands (e.g., "Set food budget 6000")
- [x] Render replies as clear confirmation cards
- [x] Chat layout: user messages right-aligned, replies left-aligned, bubbles never stretch edge-to-edge, long text wraps
- [x] Keep message input box visible above the keyboard
- [x] Live message status: `sending` → `sent` → `delivered`, and `failed` with tap-to-retry
- [x] Show "Budgie is thinking…" typing indicator
- [x] Provide starter suggestion chips for new users
- [x] Ensure retrying a failed message never creates duplicate expenses **(C6)**
- [x] Preserve unsent text in the message box when leaving the screen **(C1)**

## 6. Receipt Scanning **(C5)**
- [x] Attach receipt by taking a photo or choosing from gallery
- [x] Request camera/gallery permission just-in-time on tap, preceded by a clear explanation
- [x] Handle permission denial gracefully with a helpful message and manual entry option (no crashes)
- [x] Show an "Open Settings" button when permission is permanently blocked
- [x] Detect permission changes made in OS settings while the app was backgrounded and update UI on resume
- [x] Preview photo before saving (retake, choose another, or use photo); attach only after confirmation
- [x] Display upload status on photo: `not uploaded yet` → `uploading` → `saved`
- [x] Persist receipts on the server so they still load after clearing device cache
- [x] Store offline-captured photos safely on device until uploaded

## 7. Smart Insights
- [x] Monthly summary: breakdown by category, by day, and comparison with last month
- [x] End-of-month spending forecast
- [x] Anomaly detection flagging purchases far larger than usual for their category
- [x] Recurring charges detection for subscriptions and repeating bills
- [x] Show friendly note when there is insufficient data

## 8. Alerts & Notifications **(C6)**
- [x] Trigger alerts when a budget hits warning level (80%), goes over (100%), or an unusual expense appears
- [x] Deliver notifications even when the app is in the background
- [x] Request notification permission only when turning on alerts or setting the first budget, with a clear reason
- [x] If permission is denied, explain why on the toggle and offer "Open Settings"
- [x] Tap-to-jump: tapping a notification opens the target category screen (works from background and cold start)
- [x] Suppress repeat/redundant alerts when the user is already viewing that screen; show an in-screen highlight instead
- [x] Send each budget threshold alert at most once per month
- [x] Deliver live updates while the app is open, with automatic fallback if live connection drops **(C4)**
- [x] Catch up on any missed alerts when returning to the app **(C4)**

## 9. Offline & Failure Handling **(C6)**
- [x] Support adding, editing, deleting expenses and sending chat messages offline
- [x] Queue offline changes and sync automatically on reconnect or app reopen
- [x] Implement exponential backoff / smart retries after failures
- [x] Guarantee no duplicate records even if connection drops mid-save
- [x] Show per-item sync status: `Pending` · `Syncing` · `Failed (Retry)`
- [x] Display status banners: e.g., "3 changes waiting to sync" and "Back online — synced"
- [x] Redirect to login on session expiry without losing pending offline changes
- [x] Mark invalid entries as failed with a clear reason instead of retrying indefinitely
- [x] Provide a friendly recovery screen for unexpected errors

## 10. Native Feel & App Lifecycle **(C1)**
- [x] Use native mobile components throughout (no web-style patterns)
- [x] Ensure accessible tap targets, pressed feedback, and screen-reader labels
- [x] Handle safe areas on notched screens and respect the status bar
- [x] Preserve exact screen and data across minimize and reopen
- [x] On background: save drafts; on foreground: reconnect, recheck permissions, and refresh stale data
- [x] Trigger haptic feedback on save

## 11. Navigation Structure **(C2)**
- [x] Bottom tabs: `Dashboard` · `Expenses` · `Assistant` · `Insights` · `Settings`
- [x] Drill-down screens: `Expenses → Expense detail`, `Dashboard → Category detail`, `Settings → Budget editor`
- [x] Modal/pop-up screens: `Add expense` and `Receipt preview`
- [x] Tapping any item opens the corresponding screen with the right data
- [x] Handle back button, swipe-back gesture, and Android hardware back properly
- [x] Support deep links directly to specific screens (e.g., an expense or category)
- [x] Keep auth/login stack separate from the main app navigation

## 12. Settings
- [x] Currency and light/dark theme preferences
- [x] Toggle budget alerts on/off
- [x] Edit budgets
- [x] *(Nice-to-have)* Optional biometric lock (fingerprint/face) with graceful permission handling
- [x] Show "Pending sync" count with a manual sync button
- [x] Sign out

---

## Rubric Verification Sign-Off
- [x] **C1 — Mobile Fundamentals:** Native components only; survives minimize/reopen without losing state
- [x] **C2 — Navigation:** Tabs + drill-downs + pop-ups; correct data on every screen; clean back behavior
- [x] **C3 — Data Layer:** Real data with loading/error/empty states; smooth lists; saved data restored after app close
- [x] **C4 — Real-Time UX:** Chat with keyboard-safe input and visible `sending → sent → delivered → failed` states
- [x] **C5 — Hardware & Permissions:** Permission asked with reason; denied/revoked handled; preview before saving; local vs. server-saved photo
- [x] **C6 — Notifications & Failure Handling:** Alert opens target screen; no repeat alerts; offline queue with backoff retry and no duplicates
