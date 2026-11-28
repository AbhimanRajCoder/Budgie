import { NavigatorScreenParams } from '@react-navigation/native';

export type CategoryId =
  | 'food'
  | 'transport'
  | 'shopping'
  | 'bills'
  | 'entertainment'
  | 'health'
  | 'education'
  | 'travel'
  | 'other';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  icon: string; // Ionicons name
  color: string;
  lipColor: string;
}

export type MascotMood = 'happy' | 'celebrating' | 'detective' | 'shocked' | 'sleeping';

export type MascotAccessory = 'none' | 'shades' | 'detective_cap' | 'crown' | 'wizard_hat';

export interface DailyQuest {
  id: string;
  title: string;
  target: number;
  progress: number;
  xpReward: number;
  completed: boolean;
  actionRoute?: 'AddExpenseModal' | 'Insights' | 'Assistant';
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  unlocked: boolean;
}

export interface GamificationState {
  xp: number;
  streakDays: number;
  equippedAccessory: MascotAccessory;
  unlockedAccessories: MascotAccessory[];
  quests: DailyQuest[];
  achievements: Achievement[];
}

export type SyncStatus = 'synced' | 'pending' | 'syncing' | 'failed';

export type ReceiptUploadStatus = 'none' | 'not_uploaded' | 'uploading' | 'saved';

export interface Expense {
  id: string;
  amount: number;
  category: CategoryId;
  merchant: string;
  date: string; // ISO date string YYYY-MM-DD
  note?: string;
  receiptUri?: string;
  receiptStatus: ReceiptUploadStatus;
  syncStatus: SyncStatus;
  syncError?: string;
  isRecurring?: boolean;
  isAnomaly?: boolean;
  clientRequestId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseDraft {
  id?: string; // present if editing an existing expense
  amount: string;
  category: CategoryId;
  merchant: string;
  date: string;
  note: string;
  receiptUri?: string;
  receiptStatus: ReceiptUploadStatus;
}

export interface Budget {
  category: CategoryId;
  limit: number;
  warningThreshold: number; // percentage e.g. 80
}

export type BudgetHealth = 'on_track' | 'close_to_limit' | 'over_budget';

export type ChatMessageStatus = 'sending' | 'sent' | 'delivered' | 'failed';

export interface ChatConfirmationCard {
  title: string;
  subtitle: string;
  amount?: number;
  category?: CategoryId;
  actionLabel?: string;
  expenseId?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  status: ChatMessageStatus;
  createdAt: string;
  card?: ChatConfirmationCard;
  clientRequestId?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface ExpenseFilters {
  query: string;
  category: CategoryId | 'all';
  dateRange: 'all' | 'this_month' | 'last_7_days' | 'last_30_days';
}

export interface AppSettings {
  currencySymbol: '₹' | '$' | '€' | '£';
  themeMode: 'light' | 'dark';
  alertsEnabled: boolean;
  biometricLockEnabled: boolean;
  soundEnabled: boolean;
}

export interface PendingSyncOperation {
  id: string;
  type: 'create_expense' | 'update_expense' | 'delete_expense' | 'chat_message' | 'update_budget';
  payload: Record<string, unknown>;
  clientRequestId: string;
  attempts: number;
  nextRetryAt: number;
  status: 'pending' | 'syncing' | 'failed';
  errorReason?: string;
  createdAt: string;
}

export interface InAppAlert {
  id: string;
  title: string;
  body: string;
  category?: CategoryId;
  type: 'budget_warning' | 'budget_exceeded' | 'anomaly';
  createdAt: string;
  read: boolean;
}

// Navigation types
export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Expenses: undefined;
  Assistant: undefined;
  Insights: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  ExpenseDetail: { expenseId: string };
  CategoryDetail: { categoryId: CategoryId };
  BudgetEditor: { categoryId?: CategoryId };
  AddExpenseModal: { expenseId?: string; prefillCategory?: CategoryId };
  ReceiptPreviewModal: {
    uri: string;
    onConfirm?: (uri: string) => void;
    readOnly?: boolean;
  };
};
