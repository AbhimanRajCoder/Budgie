import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { AppState, AppStateStatus } from 'react-native';
import { ApiError, apiRequest, uploadReceiptFile } from '../api/client';
import { playSound } from '../utils/sounds';
import {
  CATEGORY_MAP,
  INITIAL_ACHIEVEMENTS,
  INITIAL_BUDGETS,
  INITIAL_CHAT_MESSAGES,
  INITIAL_EXPENSES,
  INITIAL_QUESTS,
  LEVELS,
  MOCK_USER,
} from '../data/mockData';
import { darkColors, lightColors, ThemeColors } from '../theme/colors';
import {
  AppSettings,
  Budget,
  CategoryId,
  ChatMessage,
  Expense,
  ExpenseDraft,
  ExpenseFilters,
  GamificationState,
  InAppAlert,
  MascotAccessory,
  MascotMood,
  PendingSyncOperation,
  User,
} from '../types';
import { formatCurrency, getBudgetHealth, getCategorySpend, getMonthlyTotal, parseAssistantInput } from '../utils/finance';

const STORAGE_KEYS = {
  USER: '@budgie/user',
  TOKEN: '@budgie/token',
  EXPENSES: '@budgie/expenses',
  BUDGETS: '@budgie/budgets',
  SETTINGS: '@budgie/settings',
  DRAFT_EXPENSE: '@budgie/draft_expense',
  DRAFT_CHAT: '@budgie/draft_chat',
  FILTERS: '@budgie/filters',
  LAST_EXPENSE_ID: '@budgie/last_expense_id',
  CHAT_MESSAGES: '@budgie/chat_messages',
  PENDING_QUEUE: '@budgie/pending_queue',
  SENT_ALERTS: '@budgie/sent_alerts',
  GAMIFICATION: '@budgie/gamification',
};

const DEFAULT_SETTINGS: AppSettings = {
  currencySymbol: '₹',
  themeMode: 'dark',
  alertsEnabled: true,
  biometricLockEnabled: false,
  soundEnabled: true,
};

const DEFAULT_GAMIFICATION: GamificationState = {
  xp: 120,
  streakDays: 5,
  equippedAccessory: 'shades',
  unlockedAccessories: ['none', 'shades'],
  quests: INITIAL_QUESTS,
  achievements: INITIAL_ACHIEVEMENTS,
};

const DEFAULT_FILTERS: ExpenseFilters = {
  query: '',
  category: 'all',
  dateRange: 'all',
};

interface AppContextValue {
  isHydrated: boolean;
  user: User | null;
  isOffline: boolean;
  forceOfflineSim: boolean;
  setForceOfflineSim: (val: boolean) => void;
  colors: ThemeColors;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;

  // Auth
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signup: (name: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;

  // Expenses & Budgets
  expenses: Expense[];
  budgets: Budget[];
  isLoadingData: boolean;
  dataError: string | null;
  refreshData: () => Promise<void>;
  addOrUpdateExpense: (
    data: Omit<Expense, 'id' | 'syncStatus' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<Expense>;
  deleteExpense: (id: string) => Promise<void>;
  updateBudget: (category: CategoryId, limit: number, warningThreshold?: number) => void;

  // Drafts & Persistence (C1, C3)
  expenseDraft: ExpenseDraft | null;
  saveExpenseDraft: (draft: ExpenseDraft | null) => void;
  chatDraft: string;
  saveChatDraft: (text: string) => void;
  filters: ExpenseFilters;
  updateFilters: (patch: Partial<ExpenseFilters>) => void;
  lastViewedExpenseId: string | null;
  setLastViewedExpenseId: (id: string | null) => void;

  // Chat Assistant (C4)
  chatMessages: ChatMessage[];
  isAssistantTyping: boolean;
  sendChatMessage: (text: string, retryMessageId?: string) => Promise<void>;

  // Sync & Alerts (C6)
  pendingQueue: PendingSyncOperation[];
  syncBannerMessage: string | null;
  manualSyncNow: () => Promise<void>;
  activeInAppAlert: InAppAlert | null;
  dismissInAppAlert: () => void;
  currentViewedCategory: CategoryId | null;
  setCurrentViewedCategory: (cat: CategoryId | null) => void;

  // Gamification & Mascot
  gamification: GamificationState;
  levelInfo: { level: number; title: string; nextXp: number; progressRatio: number };
  mascotMood: MascotMood;
  xpToast: { amount: number; label: string } | null;
  equipAccessory: (accessory: MascotAccessory) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [networkOffline, setNetworkOffline] = useState(false);
  const [forceOfflineSim, setForceOfflineSim] = useState(false);
  const isOffline = networkOffline || forceOfflineSim;

  const [expenses, setExpenses] = useState<Expense[]>(INITIAL_EXPENSES);
  const [budgets, setBudgets] = useState<Budget[]>(INITIAL_BUDGETS);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [expenseDraft, setExpenseDraft] = useState<ExpenseDraft | null>(null);
  const [chatDraft, setChatDraft] = useState('');
  const [filters, setFilters] = useState<ExpenseFilters>(DEFAULT_FILTERS);
  const [lastViewedExpenseId, setLastViewedExpenseIdState] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT_MESSAGES);
  const [isAssistantTyping, setIsAssistantTyping] = useState(false);

  const [pendingQueue, setPendingQueue] = useState<PendingSyncOperation[]>([]);
  const [syncBannerMessage, setSyncBannerMessage] = useState<string | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [activeInAppAlert, setActiveInAppAlert] = useState<InAppAlert | null>(null);
  const [currentViewedCategory, setCurrentViewedCategory] = useState<CategoryId | null>(null);
  const sentAlertsThisMonth = useRef<Set<string>>(new Set());

  const [gamification, setGamification] = useState<GamificationState>(DEFAULT_GAMIFICATION);
  const [xpToast, setXpToast] = useState<{ amount: number; label: string } | null>(null);

  const colors = useMemo(
    () => (settings.themeMode === 'dark' ? darkColors : lightColors),
    [settings.themeMode],
  );

  // Hydrate persisted state from AsyncStorage on launch (C1, C3)
  useEffect(() => {
    (async () => {
      try {
        const entries = await AsyncStorage.multiGet(Object.values(STORAGE_KEYS));
        const map = Object.fromEntries(entries);

        if (map[STORAGE_KEYS.USER]) setUser(JSON.parse(map[STORAGE_KEYS.USER]!));
        if (map[STORAGE_KEYS.TOKEN]) setAuthToken(map[STORAGE_KEYS.TOKEN]!);
        if (map[STORAGE_KEYS.EXPENSES]) setExpenses(JSON.parse(map[STORAGE_KEYS.EXPENSES]!));
        if (map[STORAGE_KEYS.BUDGETS]) setBudgets(JSON.parse(map[STORAGE_KEYS.BUDGETS]!));
        if (map[STORAGE_KEYS.SETTINGS]) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(map[STORAGE_KEYS.SETTINGS]!) });
        if (map[STORAGE_KEYS.DRAFT_EXPENSE]) setExpenseDraft(JSON.parse(map[STORAGE_KEYS.DRAFT_EXPENSE]!));
        if (map[STORAGE_KEYS.DRAFT_CHAT]) setChatDraft(map[STORAGE_KEYS.DRAFT_CHAT]!);
        if (map[STORAGE_KEYS.FILTERS]) setFilters({ ...DEFAULT_FILTERS, ...JSON.parse(map[STORAGE_KEYS.FILTERS]!) });
        if (map[STORAGE_KEYS.LAST_EXPENSE_ID]) setLastViewedExpenseIdState(map[STORAGE_KEYS.LAST_EXPENSE_ID]!);
        if (map[STORAGE_KEYS.CHAT_MESSAGES]) setChatMessages(JSON.parse(map[STORAGE_KEYS.CHAT_MESSAGES]!));
        if (map[STORAGE_KEYS.PENDING_QUEUE]) setPendingQueue(JSON.parse(map[STORAGE_KEYS.PENDING_QUEUE]!));
        if (map[STORAGE_KEYS.SENT_ALERTS]) {
          sentAlertsThisMonth.current = new Set(JSON.parse(map[STORAGE_KEYS.SENT_ALERTS]!));
        }
        if (map[STORAGE_KEYS.GAMIFICATION]) {
          setGamification({ ...DEFAULT_GAMIFICATION, ...JSON.parse(map[STORAGE_KEYS.GAMIFICATION]!) });
        }
      } catch {
        // Fallback safely to defaults
      } finally {
        setIsHydrated(true);
      }
    })();
  }, []);

  // Network listener (C6)
  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      setNetworkOffline(state.isConnected === false);
    });
    return () => unsub();
  }, []);

  // Persist key slices automatically
  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  }, [expenses, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgets));
  }, [budgets, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }, [settings, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.CHAT_MESSAGES, JSON.stringify(chatMessages));
  }, [chatMessages, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.PENDING_QUEUE, JSON.stringify(pendingQueue));
  }, [pendingQueue, isHydrated]);

  const lastAlertSyncRef = useRef<string>(new Date().toISOString());

  const catchUpMissedAlerts = useCallback(async () => {
    if (isOffline || !authToken || authToken === 'local-mock-token') return;
    try {
      const res = await apiRequest<{ alerts: InAppAlert[] }>(
        `/api/alerts/missed?since=${encodeURIComponent(lastAlertSyncRef.current)}`,
        {},
        authToken,
      );
      lastAlertSyncRef.current = new Date().toISOString();
      if (res.alerts.length > 0) {
        const latest = res.alerts[res.alerts.length - 1];
        setActiveInAppAlert(latest);
      }
    } catch {
      // Silent fallback when server is unreachable
    }
  }, [isOffline, authToken]);

  // Process pending offline queue with exponential backoff, 401 & 4xx handling (C6)
  const manualSyncNow = useCallback(async () => {
    if (isOffline || pendingQueue.length === 0) return;

    const now = Date.now();
    const readyOps = pendingQueue.filter((op) => op.status !== 'failed' || op.nextRetryAt <= now);
    if (readyOps.length === 0) return;

    setPendingQueue((prev) =>
      prev.map((op) => (readyOps.some((r) => r.id === op.id) ? { ...op, status: 'syncing' } : op)),
    );

    // Local mock mode when backend server isn't used
    if (!authToken || authToken === 'local-mock-token') {
      await new Promise((r) => setTimeout(r, 500));
      setExpenses((prev) =>
        prev.map((e) =>
          e.syncStatus !== 'synced'
            ? { ...e, syncStatus: 'synced', receiptStatus: e.receiptUri ? 'saved' : e.receiptStatus }
            : e,
        ),
      );
      setPendingQueue([]);
      setSyncBannerMessage('Back online — all changes synced');
      setTimeout(() => setSyncBannerMessage(null), 3500);
      return;
    }

    const remaining: PendingSyncOperation[] = [];
    let sessionExpired = false;

    for (const op of pendingQueue) {
      if (op.status === 'failed' && op.errorReason) {
        // Permanent 4xx validation failure — do not retry forever
        remaining.push(op);
        continue;
      }

      try {
        if (op.type === 'create_expense' || op.type === 'update_expense') {
          const payload = { ...op.payload } as unknown as Expense;
          let finalReceiptUri = payload.receiptUri;
          if (finalReceiptUri && (finalReceiptUri.startsWith('file://') || finalReceiptUri.startsWith('content://'))) {
            finalReceiptUri = await uploadReceiptFile(finalReceiptUri, authToken);
          }
          const path = op.type === 'create_expense' ? '/api/expenses' : `/api/expenses/${payload.id}`;
          const method = op.type === 'create_expense' ? 'POST' : 'PUT';
          await apiRequest(path, { method, body: JSON.stringify({ ...payload, receiptUri: finalReceiptUri }) }, authToken);

          setExpenses((prev) =>
            prev.map((e) =>
              e.id === payload.id
                ? { ...e, receiptUri: finalReceiptUri, syncStatus: 'synced', receiptStatus: finalReceiptUri ? 'saved' : 'none' }
                : e,
            ),
          );
        } else if (op.type === 'delete_expense') {
          await apiRequest(`/api/expenses/${op.payload.id}`, { method: 'DELETE' }, authToken);
        } else if (op.type === 'update_budget') {
          await apiRequest('/api/budgets', { method: 'PUT', body: JSON.stringify(op.payload) }, authToken);
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          // Redirect to login without losing pending offline changes
          sessionExpired = true;
          remaining.push({ ...op, status: 'pending' });
        } else if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
          // Mark invalid entry failed with clear reason instead of retrying indefinitely
          remaining.push({ ...op, status: 'failed', errorReason: err.message });
          const expId = (op.payload as any)?.id;
          if (expId) {
            setExpenses((prev) =>
              prev.map((e) => (e.id === expId ? { ...e, syncStatus: 'failed', syncError: err.message } : e)),
            );
          }
        } else {
          // Exponential backoff for transient failures
          const attempts = op.attempts + 1;
          const delayMs = Math.min(2000 * Math.pow(2, attempts), 60000);
          remaining.push({ ...op, status: 'failed', attempts, nextRetryAt: Date.now() + delayMs });
        }
      }
    }

    setPendingQueue(remaining);

    if (sessionExpired) {
      setUser(null);
      setAuthToken(null);
      await AsyncStorage.multiRemove([STORAGE_KEYS.USER, STORAGE_KEYS.TOKEN]);
      return;
    }

    if (remaining.length === 0) {
      setSyncBannerMessage('Back online — all changes synced');
      setTimeout(() => setSyncBannerMessage(null), 3500);
    }
  }, [isOffline, pendingQueue, authToken]);

  useEffect(() => {
    if (!isOffline && pendingQueue.length > 0 && isHydrated) {
      manualSyncNow();
    }
  }, [isOffline, pendingQueue.length, isHydrated, manualSyncNow]);

  // AppState foreground listener + live alert polling fallback (C1, C4)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        if (!isOffline && pendingQueue.length > 0) {
          manualSyncNow();
        }
        catchUpMissedAlerts();
      }
    });
    const poll = setInterval(() => {
      if (user && !isOffline) {
        catchUpMissedAlerts();
      }
    }, 15000);
    return () => {
      sub.remove();
      clearInterval(poll);
    };
  }, [user, isOffline, pendingQueue.length, manualSyncNow, catchUpMissedAlerts]);

  const awardXp = useCallback((amount: number, label: string, questId?: string) => {
    setXpToast({ amount, label });
    setTimeout(() => setXpToast(null), 2400);

    setGamification((prev) => {
      let bonusXp = 0;
      let questCompletedNow = false;
      const updatedQuests = prev.quests.map((q) => {
        if (q.id === questId && !q.completed) {
          const nextProg = Math.min(q.progress + 1, q.target);
          const nowDone = nextProg >= q.target;
          if (nowDone) {
            bonusXp += q.xpReward;
            questCompletedNow = true;
          }
          return { ...q, progress: nextProg, completed: nowDone };
        }
        return q;
      });

      const nextXp = prev.xp + amount + bonusXp;
      const unlocked = [...prev.unlockedAccessories];
      let unlockedNew = false;
      for (const lvl of LEVELS) {
        if (nextXp >= lvl.minXp && !unlocked.includes(lvl.accessory)) {
          unlocked.push(lvl.accessory);
          unlockedNew = true;
        }
      }

      playSound(questCompletedNow || unlockedNew ? 'levelUp' : 'xp', settings.soundEnabled);

      const updatedAchievements = prev.achievements.map((a) => {
        if (a.unlocked) return a;
        if (a.id === 'ach-first' && questId === 'quest-log') return { ...a, unlocked: true };
        if (a.id === 'ach-receipt' && label.includes('Receipt')) return { ...a, unlocked: true };
        if (a.id === 'ach-chat' && questId === 'quest-chat') return { ...a, unlocked: true };
        return a;
      });

      const next: GamificationState = {
        ...prev,
        xp: nextXp,
        quests: updatedQuests,
        achievements: updatedAchievements,
        unlockedAccessories: unlocked,
      };
      AsyncStorage.setItem(STORAGE_KEYS.GAMIFICATION, JSON.stringify(next));
      return next;
    });
  }, []);

  const equipAccessory = (accessory: MascotAccessory) => {
    setGamification((prev) => {
      const next = { ...prev, equippedAccessory: accessory };
      AsyncStorage.setItem(STORAGE_KEYS.GAMIFICATION, JSON.stringify(next));
      return next;
    });
  };

  const levelInfo = useMemo(() => {
    let current = LEVELS[0];
    let next = LEVELS[LEVELS.length - 1];
    for (let i = 0; i < LEVELS.length; i++) {
      if (gamification.xp >= LEVELS[i].minXp) {
        current = LEVELS[i];
        next = LEVELS[i + 1] || LEVELS[i];
      }
    }
    const span = Math.max(next.minXp - current.minXp, 1);
    const progressRatio = current.level === next.level ? 1 : Math.min((gamification.xp - current.minXp) / span, 1);
    return {
      level: current.level,
      title: current.title,
      nextXp: next.minXp,
      progressRatio,
    };
  }, [gamification.xp]);

  const mascotMood: MascotMood = useMemo(() => {
    if (expenses.length === 0) return 'sleeping';
    const anyOver = budgets.some((b) => getBudgetHealth(getCategorySpend(expenses, b.category), b) === 'over_budget');
    if (anyOver) return 'shocked';
    if (gamification.quests.every((q) => q.completed)) return 'celebrating';
    return 'happy';
  }, [expenses, budgets, gamification.quests]);

  const checkBudgetAlert = useCallback(
    (updatedExpenses: Expense[], category: CategoryId) => {
      if (!settings.alertsEnabled) return;
      const budget = budgets.find((b) => b.category === category);
      if (!budget) return;
      const spent = getCategorySpend(updatedExpenses, category);
      const health = getBudgetHealth(spent, budget);
      if (health === 'on_track') return;

      const ym = new Date().toISOString().slice(0, 7);
      const alertKey = `${ym}:${category}:${health}`;
      if (sentAlertsThisMonth.current.has(alertKey)) return;

      sentAlertsThisMonth.current.add(alertKey);
      AsyncStorage.setItem(STORAGE_KEYS.SENT_ALERTS, JSON.stringify([...sentAlertsThisMonth.current]));

      const meta = CATEGORY_MAP[category];
      const title =
        health === 'over_budget'
          ? `${meta.label} budget exceeded`
          : `${meta.label} budget at ${budget.warningThreshold}%+`;
      const body = `Spent ${formatCurrency(spent, settings.currencySymbol)} of ${formatCurrency(
        budget.limit,
        settings.currencySymbol,
      )}.`;

      setActiveInAppAlert({
        id: `alert-${Date.now()}`,
        title,
        body,
        category,
        type: health === 'over_budget' ? 'budget_exceeded' : 'budget_warning',
        createdAt: new Date().toISOString(),
        read: false,
      });
      playSound('alert', settings.soundEnabled);

      // Only fire an OS notification if the user isn't already viewing that category
      if (currentViewedCategory !== category) {
        Notifications.scheduleNotificationAsync({
          content: {
            title,
            body,
            data: { categoryId: category },
          },
          trigger: null,
        }).catch(() => {});
      }
    },
    [budgets, settings.alertsEnabled, settings.currencySymbol, currentViewedCategory],
  );

  const login = async (email: string, password: string) => {
    if (isOffline) {
      return { ok: false, error: 'No internet connection. Please reconnect and try again.' };
    }
    if (!email.includes('@') || password.length < 4) {
      return { ok: false, error: 'Incorrect email or password. Please check your credentials.' };
    }
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setUser(res.user);
      setAuthToken(res.token);
      await AsyncStorage.multiSet([
        [STORAGE_KEYS.USER, JSON.stringify(res.user)],
        [STORAGE_KEYS.TOKEN, res.token],
      ]);
      await syncFromServer(res.token);
      return { ok: true };
    } catch (err) {
      if (err instanceof ApiError) {
        return { ok: false, error: err.message };
      }
      // Graceful fallback to local demo session if backend isn't running
      const loggedInUser: User = { ...MOCK_USER, email: email.trim().toLowerCase() };
      setUser(loggedInUser);
      setAuthToken('local-mock-token');
      await AsyncStorage.multiSet([
        [STORAGE_KEYS.USER, JSON.stringify(loggedInUser)],
        [STORAGE_KEYS.TOKEN, 'local-mock-token'],
      ]);
      return { ok: true };
    }
  };

  const signup = async (name: string, email: string, password: string) => {
    if (isOffline) {
      return { ok: false, error: 'No internet connection. Please reconnect and try again.' };
    }
    if (!name.trim() || !email.includes('@') || password.length < 6) {
      return { ok: false, error: 'Enter a valid name, email, and a password of at least 6 characters.' };
    }
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      setUser(res.user);
      setAuthToken(res.token);
      await AsyncStorage.multiSet([
        [STORAGE_KEYS.USER, JSON.stringify(res.user)],
        [STORAGE_KEYS.TOKEN, res.token],
      ]);
      await syncFromServer(res.token);
      return { ok: true };
    } catch (err) {
      if (err instanceof ApiError) {
        return { ok: false, error: err.message };
      }
      const newUser: User = { id: `user-${Date.now()}`, name: name.trim(), email: email.trim().toLowerCase() };
      setUser(newUser);
      setAuthToken('local-mock-token');
      await AsyncStorage.multiSet([
        [STORAGE_KEYS.USER, JSON.stringify(newUser)],
        [STORAGE_KEYS.TOKEN, 'local-mock-token'],
      ]);
      return { ok: true };
    }
  };

  const logout = async () => {
    setUser(null);
    setAuthToken(null);
    await AsyncStorage.multiRemove([STORAGE_KEYS.USER, STORAGE_KEYS.TOKEN]);
  };

  const syncFromServer = useCallback(async (tokenToUse: string) => {
    if (!tokenToUse || tokenToUse === 'local-mock-token') return;
    setIsLoadingData(true);
    setDataError(null);
    try {
      const [expRes, budRes, chatRes] = await Promise.all([
        apiRequest<{ expenses: Expense[] }>('/api/expenses', {}, tokenToUse),
        apiRequest<{ budgets: Budget[] }>('/api/budgets', {}, tokenToUse),
        apiRequest<{ messages: ChatMessage[] }>('/api/assistant/messages', {}, tokenToUse),
      ]);
      setExpenses(expRes.expenses);
      setBudgets(budRes.budgets);
      if (chatRes.messages.length > 0) {
        setChatMessages(chatRes.messages);
      } else {
        setChatMessages(INITIAL_CHAT_MESSAGES);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
        setAuthToken(null);
        await AsyncStorage.multiRemove([STORAGE_KEYS.USER, STORAGE_KEYS.TOKEN]);
      } else {
        setDataError('Could not refresh data from server. Showing saved data.');
      }
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  const refreshData = async () => {
    if (authToken && authToken !== 'local-mock-token' && !isOffline) {
      await syncFromServer(authToken);
      return;
    }
    setIsLoadingData(true);
    setDataError(null);
    await new Promise((r) => setTimeout(r, 400));
    setIsLoadingData(false);
  };

  const addOrUpdateExpense = async (
    data: Omit<Expense, 'id' | 'syncStatus' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ): Promise<Expense> => {
    const now = new Date().toISOString();
    const clientRequestId = data.clientRequestId || `req-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const nextExpense: Expense = {
      ...data,
      id: existingId || `exp-${Date.now()}`,
      clientRequestId,
      syncStatus: isOffline ? 'pending' : 'synced',
      receiptStatus: data.receiptUri ? (isOffline ? 'not_uploaded' : 'saved') : 'none',
      createdAt: now,
      updatedAt: now,
    };

    let updatedList: Expense[] = [];
    setExpenses((prev) => {
      if (existingId) {
        updatedList = prev.map((e) => (e.id === existingId ? { ...e, ...nextExpense, createdAt: e.createdAt } : e));
      } else {
        // Idempotency check
        if (prev.some((e) => e.clientRequestId === clientRequestId)) {
          updatedList = prev;
        } else {
          updatedList = [nextExpense, ...prev];
        }
      }
      return updatedList;
    });

    if (isOffline || (authToken && authToken !== 'local-mock-token')) {
      setPendingQueue((prev) => [
        ...prev,
        {
          id: `op-${Date.now()}`,
          type: existingId ? 'update_expense' : 'create_expense',
          payload: nextExpense as unknown as Record<string, unknown>,
          clientRequestId,
          attempts: 0,
          nextRetryAt: Date.now() + 500,
          status: 'pending',
          createdAt: now,
        },
      ]);
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    playSound('success', settings.soundEnabled);
    if (!existingId) {
      const xpGain = data.receiptUri ? 15 : 10;
      awardXp(xpGain, data.receiptUri ? 'Expense + Receipt' : 'Expense logged', 'quest-log');
    }
    checkBudgetAlert(updatedList.length ? updatedList : [nextExpense, ...expenses], nextExpense.category);
    return nextExpense;
  };

  const deleteExpense = async (id: string) => {
    playSound('error', settings.soundEnabled);
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    if (lastViewedExpenseId === id) {
      setLastViewedExpenseIdState(null);
      AsyncStorage.removeItem(STORAGE_KEYS.LAST_EXPENSE_ID);
    }
    if (isOffline || (authToken && authToken !== 'local-mock-token')) {
      setPendingQueue((prev) => [
        ...prev,
        {
          id: `op-${Date.now()}`,
          type: 'delete_expense',
          payload: { id },
          clientRequestId: `del-${id}`,
          attempts: 0,
          nextRetryAt: Date.now() + 500,
          status: 'pending',
          createdAt: new Date().toISOString(),
        },
      ]);
    }
  };

  const updateBudget = (category: CategoryId, limit: number, warningThreshold = 80) => {
    let updatedBudgets: Budget[] = [];
    setBudgets((prev) => {
      const exists = prev.some((b) => b.category === category);
      updatedBudgets = exists
        ? prev.map((b) => (b.category === category ? { ...b, limit, warningThreshold } : b))
        : [...prev, { category, limit, warningThreshold }];
      return updatedBudgets;
    });
    if (authToken && authToken !== 'local-mock-token') {
      setPendingQueue((prev) => [
        ...prev,
        {
          id: `op-${Date.now()}`,
          type: 'update_budget',
          payload: { budgets: updatedBudgets },
          clientRequestId: `bud-${Date.now()}`,
          attempts: 0,
          nextRetryAt: Date.now() + 500,
          status: 'pending',
          createdAt: new Date().toISOString(),
        },
      ]);
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const saveExpenseDraft = (draft: ExpenseDraft | null) => {
    setExpenseDraft(draft);
    if (draft) {
      AsyncStorage.setItem(STORAGE_KEYS.DRAFT_EXPENSE, JSON.stringify(draft));
    } else {
      AsyncStorage.removeItem(STORAGE_KEYS.DRAFT_EXPENSE);
    }
  };

  const saveChatDraft = (text: string) => {
    setChatDraft(text);
    AsyncStorage.setItem(STORAGE_KEYS.DRAFT_CHAT, text);
  };

  const updateFilters = (patch: Partial<ExpenseFilters>) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(STORAGE_KEYS.FILTERS, JSON.stringify(next));
      return next;
    });
  };

  const setLastViewedExpenseId = (id: string | null) => {
    setLastViewedExpenseIdState(id);
    if (id) {
      AsyncStorage.setItem(STORAGE_KEYS.LAST_EXPENSE_ID, id);
    } else {
      AsyncStorage.removeItem(STORAGE_KEYS.LAST_EXPENSE_ID);
    }
  };

  const sendChatMessage = async (text: string, retryMessageId?: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const msgId = retryMessageId || `msg-${Date.now()}`;
    const clientRequestId = `chat-${msgId}`;

    if (retryMessageId) {
      setChatMessages((prev) => prev.map((m) => (m.id === retryMessageId ? { ...m, status: 'sending' } : m)));
    } else {
      const userMsg: ChatMessage = {
        id: msgId,
        sender: 'user',
        text: trimmed,
        status: 'sending',
        createdAt: new Date().toISOString(),
        clientRequestId,
      };
      setChatMessages((prev) => [...prev, userMsg]);
      saveChatDraft('');
    }

    await new Promise((r) => setTimeout(r, 250));

    if (isOffline) {
      setChatMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, status: 'failed' } : m)));
      return;
    }

    setChatMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, status: 'sent' } : m)));
    setIsAssistantTyping(true);

    if (authToken && authToken !== 'local-mock-token') {
      try {
        const res = await apiRequest<{ replyMessage?: ChatMessage }>(
          '/api/assistant/message',
          { method: 'POST', body: JSON.stringify({ text: trimmed, clientRequestId }) },
          authToken,
        );
        setChatMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, status: 'delivered' } : m)));
        if (res.replyMessage) {
          setChatMessages((prev) => [...prev, res.replyMessage!]);
        }
        setIsAssistantTyping(false);
        awardXp(15, 'Asked Budgie', 'quest-chat');
        syncFromServer(authToken);
        return;
      } catch {
        setIsAssistantTyping(false);
        setChatMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, status: 'failed' } : m)));
        return;
      }
    }

    await new Promise((r) => setTimeout(r, 650));

    setChatMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, status: 'delivered' } : m)));

    const intent = parseAssistantInput(trimmed);
    let reply: ChatMessage;

    if (intent.kind === 'add_expense' && intent.amount && intent.category && intent.merchant) {
      const created = await addOrUpdateExpense({
        amount: intent.amount,
        category: intent.category,
        merchant: intent.merchant,
        date: intent.date || new Date().toISOString().split('T')[0],
        note: intent.note,
        receiptStatus: 'none',
        clientRequestId,
      });

      reply = {
        id: `msg-reply-${Date.now()}`,
        sender: 'assistant',
        text: `Logged ${formatCurrency(created.amount, settings.currencySymbol)} at ${created.merchant}.`,
        status: 'delivered',
        createdAt: new Date().toISOString(),
        card: {
          title: `${created.merchant} · ${formatCurrency(created.amount, settings.currencySymbol)}`,
          subtitle: `${CATEGORY_MAP[created.category].label} · ${created.date}`,
          amount: created.amount,
          category: created.category,
          actionLabel: 'View Expense',
          expenseId: created.id,
        },
      };
    } else if (intent.kind === 'set_budget' && intent.category && intent.amount) {
      updateBudget(intent.category, intent.amount);
      const cat = CATEGORY_MAP[intent.category];
      reply = {
        id: `msg-reply-${Date.now()}`,
        sender: 'assistant',
        text: `Updated your monthly ${cat.label} budget.`,
        status: 'delivered',
        createdAt: new Date().toISOString(),
        card: {
          title: `${cat.label} Budget`,
          subtitle: `New monthly limit: ${formatCurrency(intent.amount, settings.currencySymbol)}`,
          amount: intent.amount,
          category: intent.category,
          actionLabel: 'View Category',
        },
      };
    } else if (intent.kind === 'query_spend') {
      const total = intent.category
        ? getCategorySpend(expenses, intent.category)
        : getMonthlyTotal(expenses);
      const label = intent.category ? CATEGORY_MAP[intent.category].label : 'all categories';
      reply = {
        id: `msg-reply-${Date.now()}`,
        sender: 'assistant',
        text: `This month you've spent ${formatCurrency(total, settings.currencySymbol)} on ${label}.`,
        status: 'delivered',
        createdAt: new Date().toISOString(),
        card: {
          title: `${intent.category ? CATEGORY_MAP[intent.category].label : 'Monthly Total'}`,
          subtitle: `${formatCurrency(total, settings.currencySymbol)} spent this month`,
          amount: total,
          category: intent.category,
          actionLabel: intent.category ? 'View Category' : undefined,
        },
      };
    } else {
      reply = {
        id: `msg-reply-${Date.now()}`,
        sender: 'assistant',
        text: 'I can help log expenses ("coffee 120 at Starbucks"), answer spending questions ("How much did I spend on food?"), or update budgets ("Set food budget 6000").',
        status: 'delivered',
        createdAt: new Date().toISOString(),
      };
    }

    setIsAssistantTyping(false);
    setChatMessages((prev) => [...prev, reply]);
    awardXp(15, 'Asked Budgie', 'quest-chat');
  };

  return (
    <AppContext.Provider
      value={{
        isHydrated,
        user,
        isOffline,
        forceOfflineSim,
        setForceOfflineSim,
        colors,
        settings,
        updateSettings,
        login,
        signup,
        logout,
        expenses,
        budgets,
        isLoadingData,
        dataError,
        refreshData,
        addOrUpdateExpense,
        deleteExpense,
        updateBudget,
        expenseDraft,
        saveExpenseDraft,
        chatDraft,
        saveChatDraft,
        filters,
        updateFilters,
        lastViewedExpenseId,
        setLastViewedExpenseId,
        chatMessages,
        isAssistantTyping,
        sendChatMessage,
        pendingQueue,
        syncBannerMessage,
        manualSyncNow,
        activeInAppAlert,
        dismissInAppAlert: () => setActiveInAppAlert(null),
        currentViewedCategory,
        setCurrentViewedCategory,
        gamification,
        levelInfo,
        mascotMood,
        xpToast,
        equipAccessory,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
