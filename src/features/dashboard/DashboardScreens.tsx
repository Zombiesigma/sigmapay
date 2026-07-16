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
    transition: { delay: i * 0.06, duration: 0.45, ease: [0.16, 1, 0.3, 1] },
  }),
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } },
};

// ─── Helpers ─────────────────────────────────────────────────────────

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning,';
  if (h < 17) return 'Good Afternoon,';
  return 'Good Evening,';
}

function getTransactionIcon(type: Transaction['type']): { icon: string; bg: string; color: string } {
  switch (type) {
    case 'transfer_in':
      return { icon: 'arrow_downward', bg: 'bg-emerald-100 dark:bg-emerald-900/40', color: 'text-emerald-600 dark:text-emerald-400' };
    case 'transfer_out':
      return { icon: 'arrow_upward', bg: 'bg-red-100 dark:bg-red-900/40', color: 'text-red-600 dark:text-red-400' };
    case 'payment':
      return { icon: 'receipt_long', bg: 'bg-orange-100 dark:bg-orange-900/40', color: 'text-orange-600 dark:text-orange-400' };
    case 'topup':
      return { icon: 'add_circle', bg: 'bg-blue-100 dark:bg-blue-900/40', color: 'text-blue-600 dark:text-blue-400' };
    case 'withdraw':
      return { icon: 'currency_exchange', bg: 'bg-purple-100 dark:bg-purple-900/40', color: 'text-purple-600 dark:text-purple-400' };
    case 'qris':
      return { icon: 'qr_code_2', bg: 'bg-indigo-100 dark:bg-indigo-900/40', color: 'text-indigo-600 dark:text-indigo-400' };
    case 'invest':
      return { icon: 'trending_up', bg: 'bg-teal-100 dark:bg-teal-900/40', color: 'text-teal-600 dark:text-teal-400' };
    case 'reward':
      return { icon: 'card_giftcard', bg: 'bg-amber-100 dark:bg-amber-900/40', color: 'text-amber-600 dark:text-amber-400' };
    case 'split_bill':
      return { icon: 'call_split', bg: 'bg-cyan-100 dark:bg-cyan-900/40', color: 'text-cyan-600 dark:text-cyan-400' };
    default:
      return { icon: 'swap_horiz', bg: 'bg-gray-100 dark:bg-gray-800', color: 'text-gray-600 dark:text-gray-400' };
  }
}

function isExpense(type: Transaction['type']): boolean {
  return ['transfer_out', 'payment', 'withdraw', 'qris', 'split_bill'].includes(type);
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getWalletMeta(type: Wallet['type']): { icon: string; gradient: string; textColor: string } {
  switch (type) {
    case 'idr':
      return { icon: 'account_balance_wallet', gradient: 'from-[#2d5bff] to-[#0040df]', textColor: 'text-white' };
    case 'usd':
      return { icon: 'paid', gradient: 'from-emerald-500 to-emerald-700', textColor: 'text-white' };
    case 'eur':
      return { icon: 'euro', gradient: 'from-blue-500 to-blue-700', textColor: 'text-white' };
    case 'crypto':
      return { icon: 'currency_bitcoin', gradient: 'from-amber-500 to-orange-600', textColor: 'text-white' };
    case 'gold':
      return { icon: 'diamond', gradient: 'from-yellow-400 to-amber-600', textColor: 'text-white' };
    case 'savings':
      return { icon: 'savings', gradient: 'from-teal-500 to-teal-700', textColor: 'text-white' };
    case 'emergency':
      return { icon: 'emergency', gradient: 'from-red-500 to-rose-700', textColor: 'text-white' };
    case 'business':
      return { icon: 'business_center', gradient: 'from-slate-600 to-slate-800', textColor: 'text-white' };
    case 'family':
      return { icon: 'family_restroom', gradient: 'from-pink-500 to-rose-600', textColor: 'text-white' };
    default:
      return { icon: 'wallet', gradient: 'from-gray-500 to-gray-700', textColor: 'text-white' };
  }
}

// ─── Skeleton Components ─────────────────────────────────────────────

function SkeletonLine({ className = '' }: { className?: string }) {
  return <div className={`h-4 rounded-lg bg-[var(--sp-surface-container)] animate-pulse ${className}`} />;
}

function SkeletonCircle({ size = 40 }: { size?: number }) {
  return (
    <div
      className="rounded-full bg-[var(--sp-surface-container)] animate-pulse shrink-0"
      style={{ width: size, height: size }}
    />
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 px-5 pb-8 pt-4">
      {/* Top bar skeleton */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SkeletonCircle size={44} />
          <div className="space-y-2">
            <SkeletonLine className="w-28 h-3" />
            <SkeletonLine className="w-36 h-5" />
          </div>
        </div>
        <SkeletonCircle size={40} />
      </div>

      {/* Balance card skeleton */}
      <div className="h-52 rounded-3xl bg-[var(--sp-surface-container)] animate-pulse" />

      {/* Bento grid skeleton */}
      <div className="grid grid-cols-2 gap-4">
        <div className="h-36 rounded-2xl bg-[var(--sp-surface-container)] animate-pulse" />
        <div className="h-36 rounded-2xl bg-[var(--sp-surface-container)] animate-pulse" />
      </div>

      {/* Quick menu skeleton */}
      <div>
        <SkeletonLine className="w-32 h-5 mb-4" />
        <div className="grid grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-2xl bg-[var(--sp-surface-container)] animate-pulse" />
              <SkeletonLine className="w-14 h-3" />
            </div>
          ))}
        </div>
      </div>

      {/* Recent activity skeleton */}
      <div>
        <SkeletonLine className="w-40 h-5 mb-4" />
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-2xl">
              <SkeletonCircle size={40} />
              <div className="flex-1 space-y-2">
                <SkeletonLine className="w-32 h-4" />
                <SkeletonLine className="w-20 h-3" />
              </div>
              <SkeletonLine className="w-24 h-4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function WalletSkeleton() {
  return (
    <div className="space-y-6 px-5 pb-8 pt-4">
      <div className="flex items-center justify-between">
        <SkeletonLine className="w-28 h-7" />
        <SkeletonCircle size={40} />
      </div>
      <div className="h-48 rounded-3xl bg-[var(--sp-surface-container)] animate-pulse" />
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="w-44 h-28 rounded-2xl bg-[var(--sp-surface-container)] animate-pulse shrink-0" />
        ))}
      </div>
      <SkeletonLine className="w-40 h-6" />
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-20 rounded-2xl bg-[var(--sp-surface-container)] animate-pulse" />
        ))}
      </div>
    </div>
  );
}

// ─── Spending Progress Circle ────────────────────────────────────────

function SpendingProgressCircle({ percentage, size = 80 }: { percentage: number; size?: number }) {
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = Math.min(percentage, 100);
  const offset = circumference - (clampedPct / 100) * circumference;

  const getColor = () => {
    if (clampedPct >= 90) return '#ef4444';
    if (clampedPct >= 70) return '#f59e0b';
    return '#2d5bff';
  };

  return (
    <svg width={size} height={size} className="shrink-0">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--sp-surface-container)"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={getColor()}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className="transition-all duration-1000 ease-out"
      />
      <text
        x={size / 2}
        y={size / 2}
        textAnchor="middle"
        dominantBaseline="central"
        className="text-sm font-bold"
        fill="var(--sp-on-surface)"
        fontSize={16}
      >
        {Math.round(clampedPct)}%
      </text>
    </svg>
  );
}

// ─── Mini Bar Chart ──────────────────────────────────────────────────

function MiniBarChart({ changePercent }: { changePercent: number }) {
  const isPositive = changePercent >= 0;
  const bars = [40, 65, 45, 80, 55, 70, 60, 85, 50, 75, 90, 68];

  return (
    <div className="flex items-end gap-[3px] h-10">
      {bars.map((bar, i) => (
        <motion.div
          key={i}
          className={`w-[4px] rounded-full ${isPositive ? 'bg-emerald-400' : 'bg-red-400'}`}
          initial={{ height: 0 }}
          animate={{ height: `${(bar / 100) * 40}px` }}
          transition={{ delay: i * 0.05, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
    </div>
  );
}

// ─── Quick Menu Item ─────────────────────────────────────────────────

interface QuickMenuItem {
  icon: string;
  label: string;
  color: string;
  bgColor: string;
}

const quickMenuItems: QuickMenuItem[] = [
  { icon: 'smartphone', label: 'Pulsa/Data', color: 'text-[#2d5bff]', bgColor: 'bg-blue-50 dark:bg-blue-900/30' },
  { icon: 'electric_bolt', label: 'Electricity', color: 'text-amber-500', bgColor: 'bg-amber-50 dark:bg-amber-900/30' },
  { icon: 'water_drop', label: 'PDAM', color: 'text-sky-500', bgColor: 'bg-sky-50 dark:bg-sky-900/30' },
  { icon: 'wifi', label: 'Internet', color: 'text-violet-500', bgColor: 'bg-violet-50 dark:bg-violet-900/30' },
  { icon: 'health_and_safety', label: 'BPJS', color: 'text-green-500', bgColor: 'bg-green-50 dark:bg-green-900/30' },
  { icon: 'sports_esports', label: 'Games', color: 'text-rose-500', bgColor: 'bg-rose-50 dark:bg-rose-900/30' },
  { icon: 'train', label: 'Travel', color: 'text-teal-500', bgColor: 'bg-teal-50 dark:bg-teal-900/30' },
  { icon: 'grid_view', label: 'More', color: 'text-[var(--sp-on-surface-variant)]', bgColor: 'bg-[var(--sp-surface-container)]' },
];

// ═════════════════════════════════════════════════════════════════════
// DASHBOARD SCREEN
// ═════════════════════════════════════════════════════════════════════

export function DashboardScreen() {
  const {
    currentUser,
    wallets,
    transactions,
    unreadCount,
    isBalanceHidden,
    toggleBalanceVisibility,
    setScreen,
    isLoading,
  } = useAppStore();

  // ─── Derived Data ────────────────────────────────────────────────
  const totalBalance = useMemo(() => {
    return wallets.reduce((sum, w) => sum + w.balance, 0);
  }, [wallets]);

  const defaultWalletCurrency = useMemo(() => {
    const def = wallets.find((w) => w.isDefault);
    return def?.currency || 'IDR';
  }, [wallets]);

  const spendingThisMonth = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    return transactions
      .filter((t) => isExpense(t.type) && t.createdAt >= monthStart && t.status === 'completed')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  // Budget: use 5x the average monthly spend, minimum 2M IDR
  const monthlyBudget = useMemo(() => {
    if (spendingThisMonth === 0) return 2000000;
    return Math.max(spendingThisMonth * 2, 2000000);
  }, [spendingThisMonth]);

  const spendingPercentage = useMemo(() => {
    return (spendingThisMonth / monthlyBudget) * 100;
  }, [spendingThisMonth, monthlyBudget]);

  const recentTransactions = useMemo(() => {
    return transactions.slice(0, 5);
  }, [transactions]);

  const isDataLoading = isLoading || (!currentUser && wallets.length === 0);

  if (isDataLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <main className="min-h-screen bg-[var(--sp-surface)] pb-28">
      <div className="space-y-6 px-5 pb-8 pt-4">
        {/* ─── Top Bar ──────────────────────────────────────────── */}
        <motion.div
          className="flex items-center justify-between"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <img
                src={currentUser?.avatarUrl || '/default-avatar.png'}
                alt={currentUser?.fullName || 'User'}
                className="w-11 h-11 rounded-full border-2 border-[#2d5bff] object-cover bg-[var(--sp-surface-container)]"
              />
              {currentUser?.isVerified && (
                <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#2d5bff] flex items-center justify-center">
                  <span className="ms text-white !text-[10px]">check</span>
                </div>
              )}
            </div>
            <div>
              <p className="text-xs text-[var(--sp-on-surface-variant)]">{getGreeting()}</p>
              <p className="text-base font-bold text-[var(--sp-on-surface)] leading-tight">
                {currentUser?.fullName || 'User'}
              </p>
            </div>
          </div>

          <button
            onClick={() => setScreen('notifications')}
            className="relative w-10 h-10 rounded-full bg-[var(--sp-surface-container-low)] flex items-center justify-center touch-feedback"
            aria-label="Notifications"
          >
            <span className="ms text-[var(--sp-on-surface)]">notifications</span>
            {unreadCount > 0 && (
              <motion.span
                className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </motion.span>
            )}
          </button>
        </motion.div>

        {/* ─── Balance Card ─────────────────────────────────────── */}
        <motion.div
          className="rounded-3xl bg-gradient-to-br from-[#2d5bff] to-[#7c4ce6] p-6 premium-shadow relative overflow-hidden"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Decorative circles */}
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10 animate-pulse-soft" />
          <div className="absolute -bottom-8 -left-8 w-32 h-32 rounded-full bg-white/5 animate-pulse-soft" />

          <div className="relative z-10">
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-medium text-white/70 tracking-wider uppercase">Total Balance</p>
              <button
                onClick={toggleBalanceVisibility}
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center touch-feedback"
                aria-label={isBalanceHidden ? 'Show balance' : 'Hide balance'}
              >
                <span className="ms text-white !text-[18px]">
                  {isBalanceHidden ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>

            <p className="text-3xl font-extrabold text-white mb-1 tracking-tight">
              {isBalanceHidden ? 'Rp ••••••' : formatCurrency(totalBalance, defaultWalletCurrency)}
            </p>

            <div className="flex items-center gap-1.5 mb-6">
              <span className="ms text-[#60fcc6] !text-[14px] ms-filled">verified</span>
              <span className="text-xs font-medium text-[#60fcc6]">Verified Account</span>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => setScreen('topup')}
                className="flex flex-col items-center gap-1.5 bg-white/15 hover:bg-white/25 rounded-2xl py-3.5 px-2 transition-colors touch-feedback"
              >
                <span className="ms text-white !text-[22px]">add_box</span>
                <span className="text-xs font-semibold text-white">Top Up</span>
              </button>
              <button
                onClick={() => setScreen('transfer')}
                className="flex flex-col items-center gap-1.5 bg-white/15 hover:bg-white/25 rounded-2xl py-3.5 px-2 transition-colors touch-feedback"
              >
                <span className="ms text-white !text-[22px]">send</span>
                <span className="text-xs font-semibold text-white">Transfer</span>
              </button>
              <button
                onClick={() => setScreen('qris-scanner')}
                className="flex flex-col items-center gap-1.5 bg-white/15 hover:bg-white/25 rounded-2xl py-3.5 px-2 transition-colors touch-feedback"
              >
                <span className="ms text-white !text-[22px]">qr_code_scanner</span>
                <span className="text-xs font-semibold text-white">Scan</span>
              </button>
            </div>
          </div>
        </motion.div>

        {/* ─── Bento Grid ───────────────────────────────────────── */}
        <motion.div
          className="grid grid-cols-2 gap-4"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          {/* Spending Card */}
          <motion.div
            variants={scaleIn}
            className="bg-[var(--sp-surface-container-lowest)] rounded-2xl p-4 standard-shadow"
          >
            <div className="flex items-center gap-3 mb-3">
              <SpendingProgressCircle percentage={spendingPercentage} size={72} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-[var(--sp-on-surface-variant)] mb-0.5">
                  Spending this Month
                </p>
                <p className="text-sm font-bold text-[var(--sp-on-surface)] truncate">
                  {isBalanceHidden ? 'Rp ••••' : formatCurrency(spendingThisMonth, 'IDR')}
                </p>
                <p className="text-[10px] text-[var(--sp-on-surface-variant)] mt-0.5">
                  of {formatCurrency(monthlyBudget, 'IDR')}
                </p>
              </div>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[var(--sp-surface-container)] overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${
                  spendingPercentage >= 90
                    ? 'bg-red-500'
                    : spendingPercentage >= 70
                      ? 'bg-amber-500'
                      : 'bg-[#2d5bff]'
                }`}
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(spendingPercentage, 100)}%` }}
                transition={{ delay: 0.4, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </motion.div>

          {/* Reward Points Card */}
          <motion.div
            variants={scaleIn}
            className="rounded-2xl p-4 bg-[var(--sp-tertiary-container)] standard-shadow"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                <span className="ms text-white !text-[20px]">stars</span>
              </div>
              <span className="text-[10px] font-medium text-white/70 bg-white/15 rounded-full px-2 py-0.5">
                Silver
              </span>
            </div>
            <p className="text-xs font-medium text-white/80 mb-0.5">Reward Points</p>
            <p className="text-2xl font-extrabold text-white">
              {isBalanceHidden ? '••••' : formatNumber(24850)}
            </p>
            <p className="text-[10px] text-white/60 mt-1">1,150 pts to Gold</p>
            <div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden mt-2">
              <motion.div
                className="h-full rounded-full bg-white/80"
                initial={{ width: 0 }}
                animate={{ width: '95%' }}
                transition={{ delay: 0.5, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </motion.div>
        </motion.div>

        {/* ─── Quick Menu ───────────────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <h3 className="text-sm font-bold text-[var(--sp-on-surface)] mb-4">Quick Menu</h3>
          <motion.div
            className="grid grid-cols-4 gap-y-5 gap-x-2"
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            {quickMenuItems.map((item, i) => (
              <motion.button
                key={item.label}
                variants={fadeInUp}
                custom={i}
                className="flex flex-col items-center gap-1.5 touch-feedback"
              >
                <div
                  className={`w-12 h-12 rounded-2xl ${item.bgColor} flex items-center justify-center`}
                >
                  <span className={`ms ${item.color} !text-[22px]`}>{item.icon}</span>
                </div>
                <span className="text-[10px] font-medium text-[var(--sp-on-surface-variant)] text-center leading-tight">
                  {item.label}
                </span>
              </motion.button>
            ))}
          </motion.div>
        </motion.section>

        {/* ─── Special Offers ───────────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <h3 className="text-sm font-bold text-[var(--sp-on-surface)] mb-4">Special Offers</h3>
          <div className="flex gap-4 overflow-x-auto no-scrollbar -mx-5 px-5 pb-2">
            {/* Promo Card 1 */}
            <div className="shrink-0 w-72 h-36 rounded-2xl bg-gradient-to-br from-[#2d5bff] to-[#0040df] p-5 relative overflow-hidden">
              <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
              <div className="absolute bottom-2 right-3">
                <span className="ms text-white/20 !text-[60px]">local_offer</span>
              </div>
              <p className="text-[10px] font-semibold text-white/70 uppercase tracking-wider mb-1">
                Limited Time
              </p>
              <p className="text-base font-bold text-white mb-1">Free Transfer Fee</p>
              <p className="text-xs text-white/80 mb-3">
                All bank transfers with 0 admin fee for this month
              </p>
              <span className="inline-block bg-white/20 text-white text-[10px] font-bold px-3 py-1 rounded-full">
                Claim Now
              </span>
            </div>

            {/* Promo Card 2 */}
            <div className="shrink-0 w-72 h-36 rounded-2xl bg-gradient-to-br from-[#632ecd] to-[#7c4ce6] p-5 relative overflow-hidden">
              <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
              <div className="absolute bottom-2 right-3">
                <span className="ms text-white/20 !text-[60px]">redeem</span>
              </div>
              <p className="text-[10px] font-semibold text-white/70 uppercase tracking-wider mb-1">
                Cashback
              </p>
              <p className="text-base font-bold text-white mb-1">5% Cashback Bills</p>
              <p className="text-xs text-white/80 mb-3">
                Pay electricity & internet and get 5% cashback
              </p>
              <span className="inline-block bg-white/20 text-white text-[10px] font-bold px-3 py-1 rounded-full">
                Use Code: BILL5
              </span>
            </div>

            {/* Promo Card 3 */}
            <div className="shrink-0 w-72 h-36 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-5 relative overflow-hidden">
              <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
              <div className="absolute bottom-2 right-3">
                <span className="ms text-white/20 !text-[60px]">card_giftcard</span>
              </div>
              <p className="text-[10px] font-semibold text-white/70 uppercase tracking-wider mb-1">
                Referral Bonus
              </p>
              <p className="text-base font-bold text-white mb-1">Invite & Earn Rp50K</p>
              <p className="text-xs text-white/80 mb-3">
                Share your referral code and earn Rp50.000 per friend
              </p>
              <span className="inline-block bg-white/20 text-white text-[10px] font-bold px-3 py-1 rounded-full">
                Invite Friends
              </span>
            </div>
          </div>
        </motion.section>

        {/* ─── Recent Activity ──────────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[var(--sp-on-surface)]">Recent Activity</h3>
            <button
              onClick={() => setScreen('history')}
              className="text-xs font-semibold text-[#2d5bff] touch-feedback"
            >
              View All
            </button>
          </div>

          <div className="bg-[var(--sp-surface-container-lowest)] rounded-2xl standard-shadow overflow-hidden">
            {recentTransactions.length === 0 ? (
              <motion.div
                className="flex flex-col items-center justify-center py-12 px-6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <div className="w-16 h-16 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center mb-3">
                  <span className="ms text-[var(--sp-outline)] !text-[28px]">receipt_long</span>
                </div>
                <p className="text-sm font-medium text-[var(--sp-on-surface-variant)]">
                  No transactions yet
                </p>
                <p className="text-xs text-[var(--sp-outline)] mt-1">
                  Start by topping up your wallet
                </p>
              </motion.div>
            ) : (
              <AnimatePresence mode="popLayout">
                {recentTransactions.map((txn, i) => {
                  const iconData = getTransactionIcon(txn.type);
                  const expense = isExpense(txn.type);

                  return (
                    <motion.button
                      key={txn.id}
                      className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-[var(--sp-surface-container-low)] transition-colors text-left border-b border-[var(--sp-outline-variant)]/30 last:border-b-0 touch-feedback"
                      onClick={() => setScreen('payments')}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + i * 0.05, duration: 0.35 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl ${iconData.bg} flex items-center justify-center shrink-0`}
                      >
                        <span className={`ms ${iconData.color} !text-[20px]`}>{iconData.icon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[var(--sp-on-surface)] truncate">
                          {txn.merchantName || txn.description}
                        </p>
                        <p className="text-[11px] text-[var(--sp-on-surface-variant)] mt-0.5">
                          {formatDate(txn.createdAt)}
                        </p>
                      </div>
                      <p
                        className={`text-sm font-bold whitespace-nowrap ${
                          expense
                            ? 'text-red-500'
                            : 'text-emerald-500'
                        }`}
                      >
                        {expense ? '-' : '+'}
                        {isBalanceHidden ? '••••' : formatCurrency(txn.amount, txn.currency)}
                      </p>
                    </motion.button>
                  );
                })}
              </AnimatePresence>
            )}
          </div>
        </motion.section>
      </div>
    </main>
  );
}

// ═════════════════════════════════════════════════════════════════════
// WALLET SCREEN
// ═════════════════════════════════════════════════════════════════════

export function WalletScreen() {
  const {
    wallets,
    investments,
    savingsGoals,
    unreadCount,
    isBalanceHidden,
    setScreen,
    isLoading,
  } = useAppStore();

  // ─── Derived Data ────────────────────────────────────────────────
  const netWorth = useMemo(() => {
    const walletTotal = wallets.reduce((s, w) => s + w.balance, 0);
    const investmentTotal = investments.reduce((s, inv) => s + inv.amount, 0);
    const savingsTotal = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
    return { total: walletTotal + investmentTotal + savingsTotal, walletTotal, investmentTotal, savingsTotal };
  }, [wallets, investments, savingsGoals]);

  const defaultCurrency = useMemo(() => {
    const def = wallets.find((w) => w.isDefault);
    return def?.currency || 'IDR';
  }, [wallets]);

  const isDataLoading = isLoading || (wallets.length === 0 && investments.length === 0);

  if (isDataLoading) {
    return <WalletSkeleton />;
  }

  return (
    <main className="min-h-screen bg-[var(--sp-surface)] pb-28">
      <div className="space-y-6 px-5 pb-8 pt-4">
        {/* ─── Top Bar ──────────────────────────────────────────── */}
        <motion.div
          className="flex items-center justify-between"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="text-xl font-extrabold text-[var(--sp-on-surface)]">
            <span className="text-[#2d5bff]">Sigma</span>Pay
          </h1>
          <button
            onClick={() => setScreen('notifications')}
            className="relative w-10 h-10 rounded-full bg-[var(--sp-surface-container-low)] flex items-center justify-center touch-feedback"
            aria-label="Notifications"
          >
            <span className="ms text-[var(--sp-on-surface)]">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
        </motion.div>

        {/* ─── Net Worth Card ───────────────────────────────────── */}
        <motion.div
          className="rounded-3xl bg-gradient-to-br from-[#0040df] to-[#632ecd] p-6 premium-shadow relative overflow-hidden"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="absolute -top-12 -right-12 w-44 h-44 rounded-full bg-white/10 animate-pulse-soft" />
          <div className="absolute -bottom-10 -left-10 w-36 h-36 rounded-full bg-white/5 animate-pulse-soft" />

          <div className="relative z-10">
            <p className="text-xs font-medium text-white/70 tracking-wider uppercase mb-1">Net Worth</p>
            <p className="text-3xl font-extrabold text-white mb-5 tracking-tight">
              {isBalanceHidden ? 'Rp ••••••' : formatCurrency(netWorth.total, defaultCurrency)}
            </p>

            {/* Breakdown */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white/10 rounded-xl p-3 text-center">
                <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center mx-auto mb-1.5">
                  <span className="ms text-white !text-[16px]">account_balance_wallet</span>
                </div>
                <p className="text-[10px] text-white/70 mb-0.5">Cash</p>
                <p className="text-xs font-bold text-white">
                  {isBalanceHidden ? '••••' : formatCurrency(netWorth.walletTotal, defaultCurrency)}
                </p>
              </div>
              <div className="bg-white/10 rounded-xl p-3 text-center">
                <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center mx-auto mb-1.5">
                  <span className="ms text-white !text-[16px]">trending_up</span>
                </div>
                <p className="text-[10px] text-white/70 mb-0.5">Investment</p>
                <p className="text-xs font-bold text-white">
                  {isBalanceHidden ? '••••' : formatCurrency(netWorth.investmentTotal, defaultCurrency)}
                </p>
              </div>
              <div className="bg-white/10 rounded-xl p-3 text-center">
                <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center mx-auto mb-1.5">
                  <span className="ms text-white !text-[16px]">savings</span>
                </div>
                <p className="text-[10px] text-white/70 mb-0.5">Savings</p>
                <p className="text-xs font-bold text-white">
                  {isBalanceHidden ? '••••' : formatCurrency(netWorth.savingsTotal, defaultCurrency)}
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ─── Wallets Horizontal Scroll ────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <h3 className="text-sm font-bold text-[var(--sp-on-surface)] mb-4">My Wallets</h3>
          <div className="flex gap-4 overflow-x-auto no-scrollbar -mx-5 px-5 pb-2">
            {wallets.length === 0 ? (
              <div className="flex items-center justify-center w-full py-6">
                <p className="text-sm text-[var(--sp-on-surface-variant)]">No wallets yet</p>
              </div>
            ) : (
              wallets.map((wallet, i) => {
                const meta = getWalletMeta(wallet.type);
                return (
                  <motion.button
                    key={wallet.id}
                    className={`shrink-0 w-44 rounded-2xl bg-gradient-to-br ${meta.gradient} p-4 relative overflow-hidden touch-feedback`}
                    onClick={() => setScreen('wallet', { walletId: wallet.id })}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.25 + i * 0.08, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full bg-white/10" />
                    <div className="relative z-10">
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                          <span className="ms text-white !text-[18px]">{meta.icon}</span>
                        </div>
                        {wallet.isDefault && (
                          <span className="text-[9px] font-bold text-white/90 bg-white/20 rounded-full px-2 py-0.5">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-white/70 mb-0.5">{wallet.name}</p>
                      <p className={`text-base font-bold ${meta.textColor} truncate`}>
                        {isBalanceHidden
                          ? '••••••'
                          : formatCurrency(wallet.balance, wallet.currency)}
                      </p>
                    </div>
                  </motion.button>
                );
              })
            )}
          </div>
        </motion.section>

        {/* ─── Target Savings ───────────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[var(--sp-on-surface)]">Target Savings</h3>
            <button className="flex items-center gap-1 text-xs font-semibold text-[#2d5bff] touch-feedback">
              <span className="ms !text-[16px]">add_circle</span>
              New Goal
            </button>
          </div>

          {savingsGoals.length === 0 ? (
            <div className="bg-[var(--sp-surface-container-lowest)] rounded-2xl standard-shadow p-6 flex flex-col items-center">
              <div className="w-14 h-14 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center mb-3">
                <span className="ms text-[var(--sp-outline)] !text-[24px]">savings</span>
              </div>
              <p className="text-sm font-medium text-[var(--sp-on-surface-variant)]">
                No savings goals yet
              </p>
              <p className="text-xs text-[var(--sp-outline)] mt-1 text-center">
                Create a savings goal and start your journey
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {savingsGoals.map((goal, i) => {
                const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
                const isCompleted = goal.status === 'completed' || progress >= 100;

                return (
                  <motion.div
                    key={goal.id}
                    className="bg-[var(--sp-surface-container-lowest)] rounded-2xl p-4 standard-shadow"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 + i * 0.06, duration: 0.35 }}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          isCompleted
                            ? 'bg-emerald-100 dark:bg-emerald-900/40'
                            : 'bg-[#2d5bff]/10 dark:bg-[#2d5bff]/20'
                        }`}
                      >
                        <span
                          className={`ms !text-[20px] ${
                            isCompleted
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-[#2d5bff]'
                          }`}
                        >
                          {isCompleted ? 'check_circle' : (goal.icon || 'flag')}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[var(--sp-on-surface)] truncate">
                          {goal.name}
                        </p>
                        <p className="text-[11px] text-[var(--sp-on-surface-variant)]">
                          {isBalanceHidden
                            ? '•••• / ••••'
                            : `${formatCurrency(goal.currentAmount, goal.currency)} / ${formatCurrency(goal.targetAmount, goal.currency)}`}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold ${
                          isCompleted
                            ? 'text-emerald-500'
                            : 'text-[#2d5bff]'
                        }`}
                      >
                        {Math.round(progress)}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[var(--sp-surface-container)] overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${
                          isCompleted ? 'bg-emerald-500' : 'bg-[#2d5bff]'
                        }`}
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(progress, 100)}%` }}
                        transition={{ delay: 0.5 + i * 0.08, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.section>

        {/* ─── Investments Overview ─────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[var(--sp-on-surface)]">Investments Overview</h3>
            <button
              onClick={() => setScreen('investments')}
              className="text-xs font-semibold text-[#2d5bff] touch-feedback"
            >
              View All
            </button>
          </div>

          {investments.length === 0 ? (
            <div className="bg-[var(--sp-surface-container-lowest)] rounded-2xl standard-shadow p-6 flex flex-col items-center">
              <div className="w-14 h-14 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center mb-3">
                <span className="ms text-[var(--sp-outline)] !text-[24px]">show_chart</span>
              </div>
              <p className="text-sm font-medium text-[var(--sp-on-surface-variant)]">
                No investments yet
              </p>
              <p className="text-xs text-[var(--sp-outline)] mt-1 text-center">
                Start investing in Gold, Mutual Funds, and more
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {investments.map((inv, i) => {
                const isPositive = inv.changePercent >= 0;

                return (
                  <motion.div
                    key={inv.id}
                    className="bg-[var(--sp-surface-container-lowest)] rounded-2xl p-4 standard-shadow"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 + i * 0.08, duration: 0.35 }}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                          inv.type === 'gold'
                            ? 'bg-amber-100 dark:bg-amber-900/30'
                            : 'bg-blue-100 dark:bg-blue-900/30'
                        }`}
                      >
                        <span
                          className={`ms !text-[18px] ${
                            inv.type === 'gold'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-blue-600 dark:text-blue-400'
                          }`}
                        >
                          {inv.type === 'gold' ? 'diamond' : 'monitoring'}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isPositive
                            ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                            : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
                        }`}
                      >
                        {isPositive ? '+' : ''}
                        {inv.changePercent.toFixed(2)}%
                      </span>
                    </div>

                    <p className="text-xs font-semibold text-[var(--sp-on-surface)] truncate mb-0.5">
                      {inv.name}
                    </p>
                    <p className="text-[10px] text-[var(--sp-on-surface-variant)] mb-2">
                      {inv.symbol}
                    </p>

                    <MiniBarChart changePercent={inv.changePercent} />

                    <div className="mt-2 pt-2 border-t border-[var(--sp-outline-variant)]/30">
                      <p className="text-sm font-bold text-[var(--sp-on-surface)]">
                        {isBalanceHidden ? '••••' : formatCurrency(inv.amount, 'IDR')}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.section>

        {/* ─── Marketing Tip Card ───────────────────────────────── */}
        <motion.div
          className="bg-gradient-to-r from-[#2d5bff]/5 to-[#7c4ce6]/5 rounded-2xl p-5 border border-[#2d5bff]/10"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2d5bff]/10 flex items-center justify-center shrink-0 mt-0.5">
              <span className="ms text-[#2d5bff] !text-[20px]">lightbulb</span>
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-[var(--sp-on-surface)] mb-1">
                Smart Saving Tip
              </p>
              <p className="text-xs text-[var(--sp-on-surface-variant)] leading-relaxed">
                Automate your savings with SigmaPay Auto-Save. Set a percentage of every incoming
                transfer to go directly to your savings goals. Start with just 5% and watch your
                savings grow effortlessly!
              </p>
              <button
                onClick={() => setScreen('ai-chat')}
                className="mt-3 text-xs font-semibold text-[#2d5bff] flex items-center gap-1 touch-feedback"
              >
                Learn more
                <span className="ms !text-[14px]">arrow_forward</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </main>
  );
}