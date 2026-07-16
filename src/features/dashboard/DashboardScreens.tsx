'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';
import { formatCurrency, formatNumber } from '@/services/firebase';
import type { Transaction, Wallet, Investment, SavingsGoal } from '@/types';

// ─── Animation Variants ──────────────────────────────────────────────

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.05, duration: 0.45, ease: [0.16, 1, 0.3, 1] },
  }),
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.05 } },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } },
};

// ─── Helpers ─────────────────────────────────────────────────────────

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function getTransactionIcon(type: Transaction['type']): { icon: string; bg: string; color: string } {
  switch (type) {
    case 'transfer_in': return { icon: 'arrow_downward', bg: 'bg-emerald-100 dark:bg-emerald-900/40', color: 'text-emerald-600 dark:text-emerald-400' };
    case 'transfer_out': return { icon: 'arrow_upward', bg: 'bg-rose-100 dark:bg-rose-900/40', color: 'text-rose-600 dark:text-rose-400' };
    case 'payment': return { icon: 'receipt_long', bg: 'bg-amber-100 dark:bg-amber-900/40', color: 'text-amber-600 dark:text-amber-400' };
    case 'topup': return { icon: 'add_circle', bg: 'bg-blue-100 dark:bg-blue-900/40', color: 'text-blue-600 dark:text-blue-400' };
    case 'withdraw': return { icon: 'currency_exchange', bg: 'bg-orange-100 dark:bg-orange-900/40', color: 'text-orange-600 dark:text-orange-400' };
    case 'split_bill': return { icon: 'group', bg: 'bg-violet-100 dark:bg-violet-900/40', color: 'text-violet-600 dark:text-violet-400' };
    case 'qris': return { icon: 'qr_code_2', bg: 'bg-sky-100 dark:bg-sky-900/40', color: 'text-sky-600 dark:text-sky-400' };
    case 'invest': return { icon: 'trending_up', bg: 'bg-indigo-100 dark:bg-indigo-900/40', color: 'text-indigo-600 dark:text-indigo-400' };
    case 'reward': return { icon: 'card_giftcard', bg: 'bg-pink-100 dark:bg-pink-900/40', color: 'text-pink-600 dark:text-pink-400' };
    default: return { icon: 'payments', bg: 'bg-slate-100 dark:bg-slate-800', color: 'text-slate-600 dark:text-slate-400' };
  }
}

function relativeTime(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ═══════════════════════════════════════════════════════════════════════
// DashboardScreen
// ═══════════════════════════════════════════════════════════════════════

export function DashboardScreen() {
  const {
    currentUser, wallets, transactions, investments, savingsGoals,
    isBalanceHidden, toggleBalanceVisibility, setScreen, notifications,
  } = useAppStore();

  const defaultWallet = wallets.find((w) => w.isDefault) || wallets[0];
  const balance = defaultWallet?.balance ?? 0;
  const currency = defaultWallet?.currency ?? 'IDR';

  const totalInvestment = useMemo(() => investments.reduce((sum, inv) => sum + inv.amount, 0), [investments]);
  const totalSavings = useMemo(() => savingsGoals.reduce((sum, g) => sum + g.currentAmount, 0), [savingsGoals]);
  const recentTxns = useMemo(() => transactions.slice(0, 5), [transactions]);
  const unreadNotifs = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  return (
    <motion.div
      className="min-h-dvh bg-[var(--sp-surface)] pb-24"
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
    >
      {/* ── Header ─────────────────────────────────────────────── */}
      <motion.header variants={fadeInUp} custom={0} className="sticky top-0 z-40 glass-strong px-5 py-4">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[var(--sp-primary)] to-[var(--sp-tertiary)] flex items-center justify-center text-white font-bold text-sm shadow-medium">
              {currentUser?.fullName?.charAt(0)?.toUpperCase() || 'S'}
            </div>
            <div>
              <p className="text-xs text-[var(--sp-on-surface-muted)] font-medium">{getGreeting()}</p>
              <p className="text-base font-bold text-[var(--sp-on-surface)] leading-tight">
                {currentUser?.fullName?.split(' ')[0] || 'User'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setScreen('notifications')}
              className="relative touch-feedback w-11 h-11 rounded-xl bg-[var(--sp-surface-container-low)] flex items-center justify-center"
              aria-label="Notifications"
            >
              <span className="ms text-[var(--sp-on-surface)]">notifications</span>
              {unreadNotifs > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-[var(--sp-error)] text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-[var(--sp-surface)]">
                  {unreadNotifs > 9 ? '9+' : unreadNotifs}
                </span>
              )}
            </button>
            <button
              onClick={() => setScreen('profile')}
              className="touch-feedback w-11 h-11 rounded-xl bg-[var(--sp-surface-container-low)] flex items-center justify-center overflow-hidden"
              aria-label="Profile"
            >
              {currentUser?.avatarUrl ? (
                <img src={currentUser.avatarUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="ms text-[var(--sp-on-surface-variant)]">person</span>
              )}
            </button>
          </div>
        </div>
      </motion.header>

      <div className="px-5 max-w-lg mx-auto space-y-5">
        {/* ── Balance Card ─────────────────────────────────── */}
        <motion.div variants={fadeInUp} custom={1}>
          <div className="relative rounded-3xl premium-gradient p-6 overflow-hidden shadow-premium">
            {/* Card decoration */}
            <div className="pointer-events-none absolute top-[-20%] right-[-10%] w-40 h-40 bg-white/10 rounded-full blur-2xl" />
            <div className="pointer-events-none absolute bottom-[-20%] left-[-10%] w-32 h-32 bg-purple-400/15 rounded-full blur-2xl" />

            <div className="relative z-10">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-medium text-white/70">Total Balance</p>
                <button onClick={toggleBalanceVisibility} className="touch-feedback w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                  <span className="ms text-lg text-white">{isBalanceHidden ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
              <h2 className="text-[32px] font-extrabold text-white tracking-tight leading-tight">
                {isBalanceHidden ? '•••••••' : formatCurrency(balance, currency)}
              </h2>
              <p className="text-white/50 text-xs mt-1 font-medium">
                {defaultWallet?.name || 'Main Wallet'}
              </p>

              {/* Quick stats */}
              <div className="flex gap-4 mt-5">
                <div className="flex items-center gap-2 bg-white/10 rounded-xl px-3.5 py-2">
                  <span className="ms text-base text-emerald-300 ms-filled">trending_up</span>
                  <div>
                    <p className="text-[10px] text-white/60 font-medium">Savings</p>
                    <p className="text-xs font-bold text-white">{isBalanceHidden ? '•••' : formatCurrency(totalSavings, currency)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-white/10 rounded-xl px-3.5 py-2">
                  <span className="ms text-base text-blue-300 ms-filled">show_chart</span>
                  <div>
                    <p className="text-[10px] text-white/60 font-medium">Invested</p>
                    <p className="text-xs font-bold text-white">{isBalanceHidden ? '•••' : formatCurrency(totalInvestment, currency)}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ── Quick Actions ────────────────────────────────── */}
        <motion.div variants={fadeInUp} custom={2}>
          <div className="grid grid-cols-4 gap-3">
            {[
              { icon: 'qr_code_scanner', label: 'Scan', color: 'from-blue-500 to-blue-600', screen: 'qris-scanner' as const },
              { icon: 'send', label: 'Transfer', color: 'from-emerald-500 to-emerald-600', screen: 'transfer' as const },
              { icon: 'add_circle', label: 'Top Up', color: 'from-violet-500 to-violet-600', screen: 'topup' as const },
              { icon: 'group', label: 'Split', color: 'from-amber-500 to-amber-600', screen: 'split-select-friends' as const },
            ].map((action) => (
              <button
                key={action.label}
                onClick={() => setScreen(action.screen)}
                className="touch-feedback flex flex-col items-center gap-2"
              >
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${action.color} flex items-center justify-center shadow-medium`}>
                  <span className="ms text-2xl text-white">{action.icon}</span>
                </div>
                <span className="text-xs font-semibold text-[var(--sp-on-surface-variant)]">{action.label}</span>
              </button>
            ))}
          </div>
        </motion.div>

        {/* ── Promo Banner ─────────────────────────────────── */}
        <motion.div variants={fadeInUp} custom={3}>
          <div className="rounded-2xl bg-gradient-to-r from-[var(--sp-tertiary)] to-[var(--sp-primary)] p-5 flex items-center gap-4 shadow-medium overflow-hidden relative">
            <div className="pointer-events-none absolute right-[-20px] top-[-20px] w-32 h-32 bg-white/10 rounded-full blur-xl" />
            <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <span className="ms text-2xl text-white ms-filled">local_fire_department</span>
            </div>
            <div className="flex-1 min-w-0 relative z-10">
              <p className="text-white font-bold text-sm">Free Transfer Fee!</p>
              <p className="text-white/70 text-xs mt-0.5">Transfer to any bank for free this week</p>
            </div>
            <span className="ms text-white/50 shrink-0">chevron_right</span>
          </div>
        </motion.div>

        {/* ── Financial Overview ───────────────────────────── */}
        {(investments.length > 0 || savingsGoals.length > 0) && (
          <motion.div variants={fadeInUp} custom={4}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-[var(--sp-on-surface)]">Financial Overview</h3>
              <button onClick={() => setScreen('analytics')} className="text-xs font-semibold text-[var(--sp-primary)]">
                See All
              </button>
            </div>
            <div className="flex gap-3">
              {savingsGoals.length > 0 && (
                <div className="flex-1 card-premium p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                      <span className="ms text-lg text-emerald-600 dark:text-emerald-400">savings</span>
                    </div>
                    <span className="text-xs font-medium text-[var(--sp-on-surface-variant)]">Goals</span>
                  </div>
                  <p className="text-lg font-bold text-[var(--sp-on-surface)]">{savingsGoals.length}</p>
                  <p className="text-[11px] text-[var(--sp-on-surface-muted)] mt-0.5">Active goals</p>
                </div>
              )}
              {investments.length > 0 && (
                <div className="flex-1 card-premium p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-900/40 flex items-center justify-center">
                      <span className="ms text-lg text-violet-600 dark:text-violet-400">monitoring</span>
                    </div>
                    <span className="text-xs font-medium text-[var(--sp-on-surface-variant)]">Investments</span>
                  </div>
                  <p className="text-lg font-bold text-[var(--sp-on-surface)]">{investments.length}</p>
                  <p className="text-[11px] text-[var(--sp-on-surface-muted)] mt-0.5">Portfolios</p>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ── Recent Transactions ──────────────────────────── */}
        <motion.div variants={fadeInUp} custom={5}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-[var(--sp-on-surface)]">Recent Transactions</h3>
            <button onClick={() => setScreen('history')} className="text-xs font-semibold text-[var(--sp-primary)]">
              See All
            </button>
          </div>

          {recentTxns.length === 0 ? (
            <div className="card-premium p-8 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-[var(--sp-surface-container-low)] flex items-center justify-center mb-3">
                <span className="ms text-3xl text-[var(--sp-on-surface-muted)]">receipt_long</span>
              </div>
              <p className="text-sm font-semibold text-[var(--sp-on-surface)]">No Transactions Yet</p>
              <p className="text-xs text-[var(--sp-on-surface-muted)] mt-1 max-w-[240px]">
                Start by topping up your wallet or scanning a QRIS code to make your first transaction.
              </p>
              <button onClick={() => setScreen('topup')} className="btn-primary mt-4 px-6 py-2.5 text-sm">
                Top Up Now
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {recentTxns.map((txn) => {
                const { icon, bg, color } = getTransactionIcon(txn.type);
                const isCredit = ['transfer_in', 'topup', 'reward'].includes(txn.type);
                return (
                  <motion.button
                    key={txn.id}
                    onClick={() => setScreen('payment-confirmation', { transaction: txn })}
                    className="w-full card-premium p-4 flex items-center gap-3.5 text-left hover-lift"
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className={`w-11 h-11 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
                      <span className={`ms text-xl ${color}`}>{icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[var(--sp-on-surface)] truncate">
                        {txn.merchantName || txn.description}
                      </p>
                      <p className="text-xs text-[var(--sp-on-surface-muted)] mt-0.5">
                        {relativeTime(txn.createdAt)} · {txn.category}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-sm font-bold ${isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--sp-on-surface)]'}`}>
                        {isCredit ? '+' : '-'}{formatCurrency(txn.amount, txn.currency)}
                      </p>
                      <p className={`text-[10px] font-medium mt-0.5 ${txn.status === 'completed' ? 'text-emerald-500' : txn.status === 'pending' ? 'text-amber-500' : 'text-red-500'}`}>
                        {txn.status}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* ── Bill Reminders ───────────────────────────────── */}
        <motion.div variants={fadeInUp} custom={6}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-[var(--sp-on-surface)]">Upcoming Bills</h3>
          </div>
          <BillRemindersQuick />
        </motion.div>
      </div>
    </motion.div>
  );
}

function BillRemindersQuick() {
  const { billReminders, setScreen } = useAppStore();
  const upcoming = billReminders.filter((b) => !b.isPaid).slice(0, 3);

  if (upcoming.length === 0) {
    return (
      <div className="card-premium p-5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[var(--sp-surface-container-low)] flex items-center justify-center">
          <span className="ms text-xl text-[var(--sp-on-surface-muted)]">event_available</span>
        </div>
        <div>
          <p className="text-sm font-medium text-[var(--sp-on-surface)]">All bills paid!</p>
          <p className="text-xs text-[var(--sp-on-surface-muted)]">No upcoming bill reminders.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {upcoming.map((bill) => {
        const dueDate = new Date(bill.dueDate);
        const isUrgent = dueDate.getTime() - Date.now() < 3 * 86400000;
        return (
          <div key={bill.id} className={`card-premium p-4 flex items-center gap-3 ${isUrgent ? 'border-l-4 border-l-[var(--sp-warning)]' : ''}`}>
            <div className={`w-10 h-10 rounded-xl ${isUrgent ? 'bg-amber-100 dark:bg-amber-900/40' : 'bg-[var(--sp-surface-container-low)]'} flex items-center justify-center`}>
              <span className={`ms text-xl ${isUrgent ? 'text-amber-600 dark:text-amber-400' : 'text-[var(--sp-on-surface-muted)]'}`}>{bill.icon}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[var(--sp-on-surface)] truncate">{bill.name}</p>
              <p className="text-xs text-[var(--sp-on-surface-muted)] mt-0.5">
                Due {dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </p>
            </div>
            <p className="text-sm font-bold text-[var(--sp-on-surface)] shrink-0">
              {formatCurrency(bill.amount, bill.currency)}
            </p>
          </div>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// WalletScreen
// ═══════════════════════════════════════════════════════════════════════

export function WalletScreen() {
  const { wallets, transactions, isBalanceHidden, toggleBalanceVisibility, setScreen, savingsGoals } = useAppStore();

  const totalBalance = useMemo(() => wallets.reduce((s, w) => s + w.balance, 0), [wallets]);
  const walletTxnCount = useMemo(() => {
    const counts: Record<string, number> = {};
    transactions.forEach((t) => { counts[t.walletId] = (counts[t.walletId] || 0) + 1; });
    return counts;
  }, [transactions]);

  return (
    <motion.div
      className="min-h-dvh bg-[var(--sp-surface)] pb-24"
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <motion.header variants={fadeInUp} custom={0} className="sticky top-0 z-40 glass-strong px-5 py-4">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <h1 className="text-xl font-bold text-[var(--sp-on-surface)]">My Wallets</h1>
          <button
            onClick={() => setScreen('topup')}
            className="touch-feedback flex items-center gap-1.5 bg-[var(--sp-primary)] text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-medium"
          >
            <span className="ms text-lg ms-filled">add</span>
            Top Up
          </button>
        </div>
      </motion.header>

      <div className="px-5 max-w-lg mx-auto space-y-5">
        {/* Total Balance */}
        <motion.div variants={fadeInUp} custom={1} className="card-premium p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--sp-on-surface-muted)]">Total Across All Wallets</p>
            <h2 className="text-2xl font-extrabold text-[var(--sp-on-surface)] mt-1">
              {isBalanceHidden ? '•••••••' : formatCurrency(totalBalance, 'IDR')}
            </h2>
          </div>
          <button onClick={toggleBalanceVisibility} className="touch-feedback w-10 h-10 rounded-xl bg-[var(--sp-surface-container-low)] flex items-center justify-center">
            <span className="ms text-[var(--sp-on-surface-variant)]">{isBalanceHidden ? 'visibility_off' : 'visibility'}</span>
          </button>
        </motion.div>

        {/* Wallet Cards */}
        <motion.div variants={fadeInUp} custom={2}>
          <h3 className="text-sm font-bold text-[var(--sp-on-surface-variant)] mb-3 uppercase tracking-wider">Wallets ({wallets.length})</h3>
          {wallets.length === 0 ? (
            <div className="card-premium p-8 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-[var(--sp-surface-container-low)] flex items-center justify-center mb-3">
                <span className="ms text-3xl text-[var(--sp-on-surface-muted)]">account_balance_wallet</span>
              </div>
              <p className="text-sm font-semibold text-[var(--sp-on-surface)]">No Wallets</p>
              <p className="text-xs text-[var(--sp-on-surface-muted)] mt-1">Create a wallet to get started</p>
            </div>
          ) : (
            <div className="space-y-3">
              {wallets.map((wallet, idx) => {
                const gradients = [
                  'from-[#1e3a8a] via-[#2563eb] to-[#6d28d9]',
                  'from-[#047857] via-[#059669] to-[#0d9488]',
                  'from-[#9333ea] via-[#7c3aed] to-[#2563eb]',
                  'from-[#b45309] via-[#d97706] to-[#ea580c]',
                ];
                const gradient = gradients[idx % gradients.length];
                const txnCount = walletTxnCount[wallet.id] || 0;

                return (
                  <motion.div
                    key={wallet.id}
                    className={`rounded-2xl bg-gradient-to-br ${gradient} p-5 relative overflow-hidden shadow-medium`}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="pointer-events-none absolute top-[-15%] right-[-8%] w-28 h-28 bg-white/10 rounded-full blur-xl" />
                    <div className="relative z-10">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="ms text-xl text-white/80">{wallet.type === 'savings' ? 'savings' : wallet.type === 'crypto' ? 'currency_bitcoin' : wallet.type === 'business' ? 'business' : 'account_balance_wallet'}</span>
                          <span className="text-sm font-semibold text-white">{wallet.name}</span>
                        </div>
                        {wallet.isDefault && (
                          <span className="text-[10px] font-bold text-white/80 bg-white/15 px-2 py-0.5 rounded-full">DEFAULT</span>
                        )}
                      </div>
                      <p className="text-2xl font-extrabold text-white mt-3">
                        {isBalanceHidden ? '••••••' : formatCurrency(wallet.balance, wallet.currency)}
                      </p>
                      <div className="flex items-center gap-3 mt-3">
                        <span className="text-[11px] text-white/60 font-medium">{wallet.currency}</span>
                        <span className="text-white/30">·</span>
                        <span className="text-[11px] text-white/60 font-medium">{txnCount} transactions</span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Savings Goals */}
        {savingsGoals.length > 0 && (
          <motion.div variants={fadeInUp} custom={3}>
            <h3 className="text-sm font-bold text-[var(--sp-on-surface-variant)] mb-3 uppercase tracking-wider">Savings Goals</h3>
            <div className="space-y-3">
              {savingsGoals.map((goal) => {
                const progress = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
                return (
                  <div key={goal.id} className="card-premium p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-xl bg-[var(--sp-secondary-container)] flex items-center justify-center">
                        <span className="ms text-xl text-[var(--sp-secondary)]">{goal.icon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[var(--sp-on-surface)]">{goal.name}</p>
                        <p className="text-xs text-[var(--sp-on-surface-muted)]">
                          {goal.deadline ? `Due ${new Date(goal.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : 'No deadline'}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-[var(--sp-secondary)]">{Math.round(progress)}%</span>
                    </div>
                    {/* Progress bar */}
                    <div className="w-full h-2.5 bg-[var(--sp-surface-container)] rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-gradient-to-r from-[var(--sp-secondary)] to-[var(--sp-secondary-light)] rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                      />
                    </div>
                    <div className="flex justify-between mt-2">
                      <span className="text-xs text-[var(--sp-on-surface-muted)]">
                        {formatCurrency(goal.currentAmount, goal.currency)}
                      </span>
                      <span className="text-xs text-[var(--sp-on-surface-muted)]">
                        {formatCurrency(goal.targetAmount, goal.currency)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Investments Quick View */}
        {useAppStore.getState().investments.length > 0 && (
          <motion.div variants={fadeInUp} custom={4}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[var(--sp-on-surface-variant)] uppercase tracking-wider">Investments</h3>
              <button onClick={() => setScreen('investments')} className="text-xs font-semibold text-[var(--sp-primary)]">See All</button>
            </div>
            <InvestmentsQuick />
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

function InvestmentsQuick() {
  const { investments } = useAppStore();
  const items = investments.slice(0, 4);

  return (
    <div className="grid grid-cols-2 gap-3">
      {items.map((inv) => (
        <div key={inv.id} className="card-premium p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              inv.changePercent >= 0 ? 'bg-emerald-100 dark:bg-emerald-900/40' : 'bg-red-100 dark:bg-red-900/40'
            }`}>
              <span className={`ms text-lg ${inv.changePercent >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                {inv.changePercent >= 0 ? 'trending_up' : 'trending_down'}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--sp-on-surface)] truncate">{inv.symbol}</p>
              <p className="text-[10px] text-[var(--sp-on-surface-muted)] truncate">{inv.name}</p>
            </div>
          </div>
          <p className="text-sm font-bold text-[var(--sp-on-surface)]">{formatCurrency(inv.amount, 'IDR')}</p>
          <p className={`text-xs font-semibold mt-0.5 ${inv.changePercent >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            {inv.changePercent >= 0 ? '+' : ''}{inv.changePercent.toFixed(2)}%
          </p>
        </div>
      ))}
    </div>
  );
}