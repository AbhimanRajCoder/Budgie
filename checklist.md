# SpendWise — Implementation & QA Checklist

Source: [prd.md](file:///Users/abhimanraj/Budgie/prd.md)

---

## 1. Account & Session
- [ ] Sign up and log in with email and password **(C3)**
- [ ] Persist login session across app close and reopen **(C3)**
- [ ] Show friendly error messages for wrong password, no internet, and server errors **(C3, C6)**
- [ ] Sign out from Settings

## 2. Dashboard (Home)
- [ ] Display total spent this month at a glance
- [ ] Show end-of-month forecast ("At this pace you'll spend ₹X by month end.")
- [ ] Render budget progress bars per category; tapping a bar opens that category's detail screen **(C2)**
- [ ] Show unusual spending strip highlighting odd expenses
- [ ] Show "Continue where you left off" card that reopens the last viewed expense **(C3)**
- [ ] Provide loading skeleton, error state with Retry, and empty state for new users **(C3)**
- [ ] Support pull-down to refresh

## 3. Expense Tracking
- [ ] Add expense form: amount, category, merchant, date, note, and optional receipt photo
- [ ] Open numeric keypad for amount field
- [ ] Draft auto-save: preserve half-typed expense when leaving screen or closing the app **(C1, C3)**
- [ ] Warn user before discarding unsaved changes **(C2)**
- [ ] Smooth-scrolling expense list with incremental pagination/load-more **(C3)**
- [ ] Search and filter by category and date range; persist selected filters across sessions **(C3)**
- [ ] Expense detail screen displaying all info and receipt image, with edit and delete actions **(C2)**
- [ ] Show visible loading, error (with Retry), and empty states on every list **(C3)**
- [ ] Show saved data immediately, then refresh quietly in the background **(C3)**
- [ ] Show "Showing saved data — offline" banner when disconnected **(C3, C6)**

## 4. Categories & Budgets
- [ ] Include ready-made categories: Food & Drink, Transport, Shopping, Bills, Entertainment, Health, Education, Travel, Other
- [ ] Set a monthly budget per category
- [ ] Configure warning threshold per budget (default 80%)
- [ ] Category detail screen: spending vs. budget, mini chart, and all expenses in that category **(C2)**
- [ ] Show budget health status at a glance: on track, close to limit, over budget

## 5. Ask SpendWise — Chat Assistant **(C4)**
- [ ] Natural-language quick add (e.g., "coffee 120 at Starbucks", "uber 340 yesterday")
- [ ] Natural-language questions (e.g., "How much did I spend on food this month?")
- [ ] Natural-language commands (e.g., "Set food budget 6000")
- [ ] Render replies as clear confirmation cards
- [ ] Chat layout: user messages right-aligned, replies left-aligned, bubbles never stretch edge-to-edge, long text wraps
- [ ] Keep message input box visible above the keyboard
- [ ] Live message status: `sending` → `sent` → `delivered`, and `failed` with tap-to-retry
- [ ] Show "SpendWise is thinking…" typing indicator
- [ ] Provide starter suggestion chips for new users
- [ ] Ensure retrying a failed message never creates duplicate expenses **(C6)**
- [ ] Preserve unsent text in the message box when leaving the screen **(C1)**

## 6. Receipt Scanning **(C5)**
- [ ] Attach receipt by taking a photo or choosing from gallery
- [ ] Request camera/gallery permission just-in-time on tap, preceded by a clear explanation
- [ ] Handle permission denial gracefully with a helpful message and manual entry option (no crashes)
- [ ] Show an "Open Settings" button when permission is permanently blocked
- [ ] Detect permission changes made in OS settings while the app was backgrounded and update UI on resume
- [ ] Preview photo before saving (retake, choose another, or use photo); attach only after confirmation
- [ ] Display upload status on photo: `not uploaded yet` → `uploading` → `saved`
- [ ] Persist receipts on the server so they still load after clearing device cache
- [ ] Store offline-captured photos safely on device until uploaded

## 7. Smart Insights
- [ ] Monthly summary: breakdown by category, by day, and comparison with last month
- [ ] End-of-month spending forecast
- [ ] Anomaly detection flagging purchases far larger than usual for their category
- [ ] Recurring charges detection for subscriptions and repeating bills
- [ ] Show friendly note when there is insufficient data

## 8. Alerts & Notifications **(C6)**
- [ ] Trigger alerts when a budget hits warning level (80%), goes over (100%), or an unusual expense appears
- [ ] Deliver notifications even when the app is in the background
- [ ] Request notification permission only when turning on alerts or setting the first budget, with a clear reason
- [ ] If permission is denied, explain why on the toggle and offer "Open Settings"
- [ ] Tap-to-jump: tapping a notification opens the target category screen (works from background and cold start)
- [ ] Suppress repeat/redundant alerts when the user is already viewing that screen; show an in-screen highlight instead
- [ ] Send each budget threshold alert at most once per month
- [ ] Deliver live updates while the app is open, with automatic fallback if live connection drops **(C4)**
- [ ] Catch up on any missed alerts when returning to the app **(C4)**

## 9. Offline & Failure Handling **(C6)**
- [ ] Support adding, editing, deleting expenses and sending chat messages offline
- [ ] Queue offline changes and sync automatically on reconnect or app reopen
- [ ] Implement exponential backoff / smart retries after failures
- [ ] Guarantee no duplicate records even if connection drops mid-save
- [ ] Show per-item sync status: `Pending` · `Syncing` · `Failed (Retry)`
- [ ] Display status banners: e.g., "3 changes waiting to sync" and "Back online — synced"
- [ ] Redirect to login on session expiry without losing pending offline changes
- [ ] Mark invalid entries as failed with a clear reason instead of retrying indefinitely
- [ ] Provide a friendly recovery screen for unexpected errors

## 10. Native Feel & App Lifecycle **(C1)**
- [ ] Use native mobile components throughout (no web-style patterns)
- [ ] Ensure accessible tap targets, pressed feedback, and screen-reader labels
- [ ] Handle safe areas on notched screens and respect the status bar
- [ ] Preserve exact screen and data across minimize and reopen
- [ ] On background: save drafts; on foreground: reconnect, recheck permissions, and refresh stale data
- [ ] Trigger haptic feedback on save

## 11. Navigation Structure **(C2)**
- [ ] Bottom tabs: `Dashboard` · `Expenses` · `Assistant` · `Insights` · `Settings`
- [ ] Drill-down screens: `Expenses → Expense detail`, `Dashboard → Category detail`, `Settings → Budget editor`
- [ ] Modal/pop-up screens: `Add expense` and `Receipt preview`
- [ ] Tapping any item opens the corresponding screen with the right data
- [ ] Handle back button, swipe-back gesture, and Android hardware back properly
- [ ] Support deep links directly to specific screens (e.g., an expense or category)
- [ ] Keep auth/login stack separate from the main app navigation

## 12. Settings
- [ ] Currency and light/dark theme preferences
- [ ] Toggle budget alerts on/off
- [ ] Edit budgets
- [ ] *(Nice-to-have)* Optional biometric lock (fingerprint/face) with graceful permission handling
- [ ] Show "Pending sync" count with a manual sync button
- [ ] Sign out

---

## Rubric Verification Sign-Off
- [ ] **C1 — Mobile Fundamentals:** Native components only; survives minimize/reopen without losing state
- [ ] **C2 — Navigation:** Tabs + drill-downs + pop-ups; correct data on every screen; clean back behavior
- [ ] **C3 — Data Layer:** Real data with loading/error/empty states; smooth lists; saved data restored after app close
- [ ] **C4 — Real-Time UX:** Chat with keyboard-safe input and visible `sending → sent → delivered → failed` states
- [ ] **C5 — Hardware & Permissions:** Permission asked with reason; denied/revoked handled; preview before saving; local vs. server-saved photo
- [ ] **C6 — Notifications & Failure Handling:** Alert opens target screen; no repeat alerts; offline queue with backoff retry and no duplicates
