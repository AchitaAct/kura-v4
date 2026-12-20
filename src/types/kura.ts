export type MainTab = 'home' | 'summary' | 'goals' | 'bills' | 'settings';
export type SubBillTab = 'bills' | 'shopping' | 'debts' | 'history';
export type SubGoalTab = 'goals' | 'portfolio';
export type PocketViewMode = 'grid' | 'voronoi';
export type BackdropMode = 'grid' | 'dots' | 'mesh' | 'minimal';
export type GlassStyleMode = 'crystal' | 'frosted';

export interface Pocket {
  id: string;
  name: string;
  balance: number;
  target?: number;
  color: string;
  icon?: string;
  group?: string;
}

export interface Transaction {
  id: string;
  date: string;
  time?: string;
  type: 'income' | 'expense' | 'transfer';
  amount: number;
  pocket: string;
  toPocket?: string;
  desc: string;
  category?: string;
  tags?: string[];
}

export interface BillItem {
  id: string;
  name: string;
  amount: number;
  cycle: 'monthly' | 'yearly' | 'other';
  dueDay?: number;
  paid: boolean;
}

export interface GoalItem {
  id: string;
  name: string;
  current: number;
  target: number;
  color?: string;
  deadline?: string;
}

export interface DebtItem {
  id: string;
  name: string;
  remaining: number;
  total: number;
  note?: string;
}

export interface ShoppingItem {
  id: string;
  name: string;
  price: number;
  saved: number;
  priority: string;
  owned?: boolean;
}

export interface PurchaseHistoryItem {
  id: string;
  date: string;
  name: string;
  price: number;
  category?: string;
  note?: string;
}

export interface PortfolioItem {
  id: string;
  symbol: string;
  name: string;
  amount: number;
  cost: number;
  currentValue: number;
}

export interface KuraState {
  pockets: Pocket[];
  txs: Transaction[];
  bills: BillItem[];
  goals: GoalItem[];
  debts: DebtItem[];
  shopping: ShoppingItem[];
  purchaseHistory: PurchaseHistoryItem[];
  portfolio: PortfolioItem[];
  dark: boolean;
  lang: 'th' | 'en';
  privacy: boolean;
  backdrop: BackdropMode;
  glassStyle: GlassStyleMode;
  glassTint: number;
  glassRefraction: number;
  glassDispersion: number;
  pocketView: PocketViewMode;
  activeTab: MainTab;
  subBill: SubBillTab;
  subGoal: SubGoalTab;
}

export type GasAction =
  | 'getDashboardData'
  | 'addTransaction'
  | 'updateTransaction'
  | 'deleteTransaction'
  | 'batchAddTransactions'
  | 'transferBetweenPockets'
  | 'toggleSubscriptionPaid'
  | 'resetMonthlySubscriptions'
  | 'adjustDebtAndSync'
  | 'addDebtItem'
  | 'addShoppingPlanItem'
  | 'markShoppingItemOwned'
  | 'unmarkShoppingItemOwned'
  | 'addPurchaseHistoryItem'
  | 'updatePurchaseHistoryItem'
  | 'deletePurchaseHistoryItem'
  | 'addPortfolioEntry'
  | 'deletePortfolioEntry'
  | 'saveAppConfig'
  | 'getFullState'
  | 'saveFullState'
  | 'applyDeltaSync'
  | 'setBillReminderEnabled';

export interface GasConfig {
  url: string;
  pin: string;
}
