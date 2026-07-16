import { create } from "zustand";
import type { AppScreen, UserProfile, Wallet, Transaction, Notification, SavingsGoal, Investment, SplitBill, BillReminder } from "@/types";

interface AppState {
  // Navigation
  currentScreen: AppScreen;
  previousScreen: AppScreen | null;
  screenHistory: AppScreen[];
  navigationData: Record<string, unknown>;
  setScreen: (screen: AppScreen, data?: Record<string, unknown>) => void;
  goBack: () => void;

  // Auth
  isAuthenticated: boolean;
  isLoading: boolean;
  currentUser: UserProfile | null;
  setUser: (user: UserProfile | null) => void;
  setAuthenticated: (val: boolean) => void;
  setLoading: (val: boolean) => void;

  // Balance visibility
  isBalanceHidden: boolean;
  toggleBalanceVisibility: () => void;

  // Wallets
  wallets: Wallet[];
  activeWalletId: string | null;
  setWallets: (wallets: Wallet[]) => void;
  setActiveWallet: (id: string | null) => void;

  // Transactions
  transactions: Transaction[];
  setTransactions: (txns: Transaction[]) => void;

  // Notifications
  notifications: Notification[];
  unreadCount: number;
  setNotifications: (notifs: Notification[]) => void;

  // Savings Goals
  savingsGoals: SavingsGoal[];
  setSavingsGoals: (goals: SavingsGoal[]) => void;

  // Investments
  investments: Investment[];
  setInvestments: (inv: Investment[]) => void;

  // Split Bills
  splitBills: SplitBill[];
  setSplitBills: (bills: SplitBill[]) => void;

  // Bills
  billReminders: BillReminder[];
  setBillReminders: (bills: BillReminder[]) => void;

  // Theme
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  // Navigation
  currentScreen: "splash",
  previousScreen: null,
  screenHistory: [],
  navigationData: {},
  setScreen: (screen, data = {}) => {
    const { currentScreen, screenHistory } = get();
    set({
      previousScreen: currentScreen,
      currentScreen: screen,
      screenHistory: [...screenHistory, currentScreen],
      navigationData: data,
    });
  },
  goBack: () => {
    const { screenHistory, currentScreen } = get();
    if (screenHistory.length > 0) {
      const prev = screenHistory[screenHistory.length - 1];
      set({
        currentScreen: prev,
        previousScreen: currentScreen,
        screenHistory: screenHistory.slice(0, -1),
      });
    }
  },

  // Auth
  isAuthenticated: false,
  isLoading: true,
  currentUser: null,
  setUser: (user) => set({ currentUser: user, isAuthenticated: !!user }),
  setAuthenticated: (val) => set({ isAuthenticated: val }),
  setLoading: (val) => set({ isLoading: val }),

  // Balance visibility
  isBalanceHidden: false,
  toggleBalanceVisibility: () => set((s) => ({ isBalanceHidden: !s.isBalanceHidden })),

  // Wallets
  wallets: [],
  activeWalletId: null,
  setWallets: (wallets) => set({ wallets }),
  setActiveWallet: (id) => set({ activeWalletId: id }),

  // Transactions
  transactions: [],
  setTransactions: (txns) => set({ transactions: txns }),

  // Notifications
  notifications: [],
  unreadCount: 0,
  setNotifications: (notifs) => set({
    notifications: notifs,
    unreadCount: notifs.filter((n) => !n.read).length,
  }),

  // Savings Goals
  savingsGoals: [],
  setSavingsGoals: (goals) => set({ savingsGoals: goals }),

  // Investments
  investments: [],
  setInvestments: (inv) => set({ investments: inv }),

  // Split Bills
  splitBills: [],
  setSplitBills: (bills) => set({ splitBills: bills }),

  // Bills
  billReminders: [],
  setBillReminders: (bills) => set({ billReminders: bills }),

  // Theme
  isDarkMode: false,
  toggleDarkMode: () => {
    const next = !get().isDarkMode;
    if (next) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    set({ isDarkMode: next });
  },
}));