'use client';

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';
import {
  createSplitBill,
  createTransaction,
  searchUsers,
  formatCurrency,
  generateRefId,
} from '@/services/firebase';
import type { UserProfile, SplitBill as SplitBillType, SplitParticipant, Transaction } from '@/types';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';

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

const PIE_COLORS = ['#2563eb', '#059669', '#7c3aed', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4', '#f97316'];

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

function formatIdrInput(value: string): string {
  const raw = value.replace(/\D/g, '');
  if (!raw) return '';
  return new Intl.NumberFormat('id-ID').format(Number(raw));
}

function parseIdrInput(value: string): number {
  const raw = value.replace(/\D/g, '');
  return Number(raw) || 0;
}

function getCategoryColor(index: number): string {
  return PIE_COLORS[index % PIE_COLORS.length];
}

// Custom Recharts tooltip styles
function ChartTooltipStyle() {
  return {
    contentStyle: {
      backgroundColor: 'var(--sp-surface-container-lowest, #ffffff)',
      border: '1px solid var(--sp-outline-variant, #e2e8f0)',
      borderRadius: '12px',
      fontSize: '13px',
      color: 'var(--sp-on-surface, #1e293b)',
      boxShadow: 'var(--sp-shadow-2, 0 4px 12px rgba(0,0,0,0.08))',
    },
    itemStyle: { color: 'var(--sp-on-surface, #1e293b)' },
    labelStyle: { color: 'var(--sp-on-surface, #1e293b)', fontWeight: 600 },
  };
}

// ═══════════════════════════════════════════════════════════════════════
// 1. SplitSelectFriendsScreen
// ═══════════════════════════════════════════════════════════════════════

export function SplitSelectFriendsScreen() {
  const { goBack, setScreen, currentUser } = useAppStore();
  const [query, setQuery] = useState('');
  const [selectedFriends, setSelectedFriends] = useState<UserProfile[]>([]);
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const doSearch = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    setError(null);
    try {
      const results = await searchUsers(q.trim());
      const filtered = results.filter(
        (u) => u.uid !== currentUser?.uid && !selectedFriends.some((s) => s.uid === u.uid)
      );
      setSearchResults(filtered);
    } catch {
      setError('Failed to search users. Please try again.');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, [currentUser?.uid, selectedFriends]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(query), 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, doSearch]);

  const toggleFriend = useCallback(
    (user: UserProfile) => {
      setSelectedFriends((prev) =>
        prev.some((f) => f.uid === user.uid)
          ? prev.filter((f) => f.uid !== user.uid)
          : [...prev, user]
      );
    },
    []
  );

  const removeFriend = useCallback((uid: string) => {
    setSelectedFriends((prev) => prev.filter((f) => f.uid !== uid));
  }, []);

  const handleContinue = () => {
    setScreen('split-configure', { selectedFriends });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen"
      style={{ background: 'var(--sp-background, #f8fafc)' }}
    >
      {/* Header */}
      <div className="glass-strong sticky top-0 z-20 px-4 py-3 flex items-center gap-3">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={goBack}
          className="w-10 h-10 rounded-full flex items-center justify-center touch-feedback"
          style={{ background: 'var(--sp-surface-container-high, #f1f5f9)' }}
        >
          <span className="ms ms-filled" style={{ color: 'var(--sp-on-surface, #1e293b)' }}>
            arrow_back
          </span>
        </motion.button>
        <h1
          className="text-lg font-semibold"
          style={{ color: 'var(--sp-on-surface, #1e293b)' }}
        >
          Split Bill
        </h1>
      </div>

      <div className="px-4 pt-4 pb-32 max-w-lg mx-auto space-y-4">
        {/* Search bar */}
        <motion.div custom={0} variants={fadeInUp} initial="hidden" animate="visible">
          <div className="relative">
            <span
              className="ms absolute left-3 top-1/2 -translate-y-1/2 text-xl"
              style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
            >
              search
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or email..."
              className="input-premium w-full pl-11 pr-4 py-3.5 rounded-2xl text-sm outline-none"
              style={{ background: 'var(--sp-surface-container-lowest, #fff)' }}
            />
            {isSearching && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </div>
        </motion.div>

        {/* Selected friends chips */}
        <AnimatePresence mode="popLayout">
          {selectedFriends.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-2"
            >
              <p
                className="text-xs font-medium uppercase tracking-wider"
                style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
              >
                Selected ({selectedFriends.length})
              </p>
              <div className="flex flex-wrap gap-2">
                <AnimatePresence mode="popLayout">
                  {selectedFriends.map((friend) => (
                    <motion.div
                      key={friend.uid}
                      layout
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full shadow-medium"
                      style={{
                        background: 'var(--sp-primary, #2563eb)',
                        color: '#fff',
                      }}
                    >
                      <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold">
                        {friend.fullName.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm font-medium max-w-[120px] truncate">
                        {friend.fullName}
                      </span>
                      <button
                        onClick={() => removeFriend(friend.uid)}
                        className="ml-0.5 touch-feedback"
                      >
                        <span className="ms text-base">close</span>
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error state */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="card-premium rounded-2xl p-4 flex items-center gap-3"
            >
              <span className="ms text-amber-500 text-xl">warning</span>
              <p className="text-sm" style={{ color: 'var(--sp-on-surface, #1e293b)' }}>
                {error}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search results */}
        {!isSearching && query.trim().length >= 2 && searchResults.length === 0 && !error && (
          <motion.div
            custom={1}
            variants={fadeInUp}
            initial="hidden"
            animate="visible"
            className="flex flex-col items-center justify-center py-16 text-center"
          >
            <span
              className="ms text-5xl mb-3"
              style={{ color: 'var(--sp-on-surface-variant, #94a3b8)' }}
            >
              person_search
            </span>
            <p
              className="text-base font-medium"
              style={{ color: 'var(--sp-on-surface, #475569)' }}
            >
              No users found
            </p>
            <p
              className="text-sm mt-1"
              style={{ color: 'var(--sp-on-surface-variant, #94a3b8)' }}
            >
              Try a different name or email address
            </p>
          </motion.div>
        )}

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-3"
        >
          {searchResults.map((user, i) => (
            <motion.div
              key={user.uid}
              custom={i}
              variants={fadeInUp}
              onClick={() => toggleFriend(user)}
              className="card-premium rounded-2xl p-4 flex items-center gap-3 cursor-pointer hover-lift touch-feedback"
              style={{
                borderColor: selectedFriends.some((f) => f.uid === user.uid)
                  ? 'var(--sp-primary, #2563eb)'
                  : undefined,
              }}
            >
              {/* Avatar */}
              <div
                className="w-11 h-11 rounded-full flex items-center justify-center text-base font-bold shrink-0"
                style={{
                  background: selectedFriends.some((f) => f.uid === user.uid)
                    ? 'var(--sp-primary, #2563eb)'
                    : 'var(--sp-surface-container-high, #f1f5f9)',
                  color: selectedFriends.some((f) => f.uid === user.uid)
                    ? '#fff'
                    : 'var(--sp-on-surface, #1e293b)',
                }}
              >
                {user.fullName.charAt(0).toUpperCase()}
              </div>

              <div className="flex-1 min-w-0">
                <p
                  className="text-sm font-semibold truncate"
                  style={{ color: 'var(--sp-on-surface, #1e293b)' }}
                >
                  {user.fullName}
                </p>
                <p
                  className="text-xs truncate mt-0.5"
                  style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
                >
                  {user.email}
                </p>
              </div>

              {selectedFriends.some((f) => f.uid === user.uid) ? (
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center"
                  style={{ background: 'var(--sp-primary, #2563eb)' }}
                >
                  <span className="ms text-white text-lg">check</span>
                </div>
              ) : (
                <div
                  className="w-7 h-7 rounded-full border-2"
                  style={{ borderColor: 'var(--sp-outline, #cbd5e1)' }}
                />
              )}
            </motion.div>
          ))}
        </motion.div>

        {/* Empty / initial state */}
        {query.trim().length < 2 && (
          <motion.div
            custom={1}
            variants={fadeInUp}
            initial="hidden"
            animate="visible"
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div
              className="w-20 h-20 rounded-3xl flex items-center justify-center mb-4 shadow-medium"
              style={{ background: 'var(--sp-surface-container-high, #f1f5f9)' }}
            >
              <span className="ms text-4xl" style={{ color: 'var(--sp-primary, #2563eb)' }}>
                group_add
              </span>
            </div>
            <p
              className="text-base font-semibold"
              style={{ color: 'var(--sp-on-surface, #1e293b)' }}
            >
              Add friends to split with
            </p>
            <p
              className="text-sm mt-1 max-w-[260px]"
              style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
            >
              Search for people by their name or email address to add them to your split bill
            </p>
          </motion.div>
        )}
      </div>

      {/* Bottom button */}
      <div className="fixed bottom-0 left-0 right-0 p-4 pb-8 max-w-lg mx-auto" style={{ background: 'linear-gradient(to top, var(--sp-background, #f8fafc) 70%, transparent)' }}>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleContinue}
          disabled={selectedFriends.length === 0}
          className="btn-primary w-full py-4 rounded-2xl text-base font-semibold shadow-premium disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2"
        >
          Continue
          <span className="ms text-lg">arrow_forward</span>
        </motion.button>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 2. SplitConfigureScreen
// ═══════════════════════════════════════════════════════════════════════

type SplitType = 'equal' | 'custom' | 'percentage';

export function SplitConfigureScreen() {
  const { goBack, setScreen, navigationData, wallets, currentUser } = useAppStore();
  const selectedFriends = (navigationData?.selectedFriends as UserProfile[]) || [];

  const [title, setTitle] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
  const [percentages, setPercentages] = useState<Record<string, string>>({});
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalAmount = parseIdrInput(amountStr);
  const defaultWallet = wallets.find((w) => w.isDefault) || wallets[0];

  const splitTabs: { key: SplitType; label: string; icon: string }[] = [
    { key: 'equal', label: 'Equal', icon: 'equalizer' },
    { key: 'custom', label: 'Custom', icon: 'edit' },
    { key: 'percentage', label: 'Percentage', icon: 'percent' },
  ];

  // Equal split amounts
  const equalPerPerson = useMemo(() => {
    if (totalAmount <= 0 || selectedFriends.length === 0) return 0;
    return Math.floor(totalAmount / (selectedFriends.length + 1));
  }, [totalAmount, selectedFriends.length]);

  // Custom amounts sum
  const customSum = useMemo(() => {
    return Object.values(customAmounts).reduce((sum, v) => sum + parseIdrInput(v), 0);
  }, [customAmounts]);

  // Percentage sum
  const percentageSum = useMemo(() => {
    return Object.values(percentages).reduce((sum, v) => sum + (Number(v) || 0), 0);
  }, [percentages]);

  // Compute each participant's final share
  const shares = useMemo(() => {
    const result: { friend: UserProfile; amount: number; label: string }[] = [];
    selectedFriends.forEach((friend) => {
      if (splitType === 'equal') {
        result.push({ friend, amount: equalPerPerson, label: formatCurrency(equalPerPerson) });
      } else if (splitType === 'custom') {
        const amt = parseIdrInput(customAmounts[friend.uid] || '0');
        result.push({ friend, amount: amt, label: formatCurrency(amt) });
      } else {
        const pct = Number(percentages[friend.uid] || '0');
        const amt = Math.round((pct / 100) * totalAmount);
        result.push({ friend, amount: amt, label: `${pct}% = ${formatCurrency(amt)}` });
      }
    });
    return result;
  }, [selectedFriends, splitType, equalPerPerson, customAmounts, percentages, totalAmount]);

  const creatorShare = useMemo(() => {
    if (splitType === 'equal') return totalAmount - equalPerPerson * selectedFriends.length;
    if (splitType === 'custom') return Math.max(0, totalAmount - customSum);
    return Math.max(0, totalAmount - shares.reduce((s, r) => s + r.amount, 0));
  }, [totalAmount, splitType, equalPerPerson, selectedFriends.length, customSum, shares]);

  const canCreate = useMemo(() => {
    if (!title.trim() || totalAmount <= 0 || selectedFriends.length === 0) return false;
    if (splitType === 'custom') return customSum <= totalAmount;
    if (splitType === 'percentage') return Math.abs(percentageSum - 100) < 0.01;
    return true;
  }, [title, totalAmount, selectedFriends, splitType, customSum, percentageSum]);

  const handleCreate = async () => {
    if (!canCreate || !currentUser || !defaultWallet) return;
    setIsCreating(true);
    setError(null);

    try {
      const participants: SplitParticipant[] = shares.map((s) => ({
        userId: s.friend.uid,
        name: s.friend.fullName,
        email: s.friend.email,
        avatarUrl: s.friend.avatarUrl,
        amount: s.amount,
        status: 'pending',
      }));

      const bill = await createSplitBill({
        createdBy: currentUser.uid,
        title: title.trim(),
        totalAmount,
        currency: 'IDR',
        splitType,
        participants,
        status: 'active',
      });

      // Create a transaction record for the split bill
      await createTransaction({
        userId: currentUser.uid,
        type: 'split_bill',
        amount: creatorShare,
        currency: 'IDR',
        description: `Split: ${title.trim()}`,
        category: 'split_bill',
        walletId: defaultWallet.id,
        walletType: defaultWallet.type,
        status: 'completed',
        referenceId: generateRefId(),
      });

      setScreen('split-requests');
    } catch {
      setError('Failed to create split bill. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  // No friends? go back
  useEffect(() => {
    if (selectedFriends.length === 0) {
      goBack();
    }
  }, [selectedFriends.length, goBack]);

  if (selectedFriends.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen"
      style={{ background: 'var(--sp-background, #f8fafc)' }}
    >
      {/* Header */}
      <div className="glass-strong sticky top-0 z-20 px-4 py-3 flex items-center gap-3">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={goBack}
          className="w-10 h-10 rounded-full flex items-center justify-center touch-feedback"
          style={{ background: 'var(--sp-surface-container-high, #f1f5f9)' }}
        >
          <span className="ms ms-filled" style={{ color: 'var(--sp-on-surface, #1e293b)' }}>
            arrow_back
          </span>
        </motion.button>
        <h1
          className="text-lg font-semibold"
          style={{ color: 'var(--sp-on-surface, #1e293b)' }}
        >
          Configure Split
        </h1>
      </div>

      <div className="px-4 pt-4 pb-32 max-w-lg mx-auto space-y-5">
        {/* Title input */}
        <motion.div custom={0} variants={fadeInUp} initial="hidden" animate="visible">
          <label
            className="block text-xs font-medium uppercase tracking-wider mb-2"
            style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
          >
            Bill Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Dinner at Sushi Tei"
            className="input-premium w-full px-4 py-3.5 rounded-2xl text-sm outline-none"
            style={{ background: 'var(--sp-surface-container-lowest, #fff)' }}
          />
        </motion.div>

        {/* Amount input */}
        <motion.div custom={1} variants={fadeInUp} initial="hidden" animate="visible">
          <label
            className="block text-xs font-medium uppercase tracking-wider mb-2"
            style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
          >
            Total Amount
          </label>
          <div
            className="card-premium rounded-2xl p-4 flex items-center gap-3"
          >
            <span
              className="text-xl font-bold"
              style={{ color: 'var(--sp-primary, #2563eb)' }}
            >
              Rp
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={amountStr}
              onChange={(e) => setAmountStr(formatIdrInput(e.target.value))}
              placeholder="0"
              className="flex-1 bg-transparent text-2xl font-bold outline-none"
              style={{ color: 'var(--sp-on-surface, #1e293b)' }}
            />
          </div>
        </motion.div>

        {/* Split type tabs */}
        <motion.div custom={2} variants={fadeInUp} initial="hidden" animate="visible">
          <label
            className="block text-xs font-medium uppercase tracking-wider mb-2"
            style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
          >
            Split Type
          </label>
          <div
            className="card-premium rounded-2xl p-1.5 flex"
          >
            {splitTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setSplitType(tab.key)}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition-all touch-feedback"
                style={{
                  background:
                    splitType === tab.key
                      ? 'var(--sp-primary, #2563eb)'
                      : 'transparent',
                  color:
                    splitType === tab.key
                      ? '#fff'
                      : 'var(--sp-on-surface-variant, #64748b)',
                }}
              >
                <span className="ms text-lg">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Equal split info */}
        {splitType === 'equal' && totalAmount > 0 && (
          <motion.div
            custom={3}
            variants={scaleIn}
            initial="hidden"
            animate="visible"
            className="card-premium rounded-2xl p-4 text-center"
          >
            <p
              className="text-xs uppercase tracking-wider mb-1"
              style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
            >
              Each person pays
            </p>
            <p
              className="text-3xl font-bold"
              style={{ color: 'var(--sp-primary, #2563eb)' }}
            >
              {formatCurrency(equalPerPerson)}
            </p>
            <p
              className="text-xs mt-2"
              style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
            >
              Split among {selectedFriends.length + 1} people (including you)
            </p>
          </motion.div>
        )}

        {/* Custom amount inputs */}
        {splitType === 'custom' && (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="space-y-3"
          >
            {selectedFriends.map((friend, i) => (
              <motion.div
                key={friend.uid}
                custom={i}
                variants={fadeInUp}
                className="card-premium rounded-2xl p-4 flex items-center gap-3"
              >
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                  style={{ background: 'var(--sp-surface-container-high, #f1f5f9)', color: 'var(--sp-on-surface, #1e293b)' }}
                >
                  {friend.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: 'var(--sp-on-surface, #1e293b)' }}>
                    {friend.fullName}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-sm font-medium" style={{ color: 'var(--sp-primary, #2563eb)' }}>Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={customAmounts[friend.uid] || ''}
                    onChange={(e) =>
                      setCustomAmounts((prev) => ({
                        ...prev,
                        [friend.uid]: formatIdrInput(e.target.value),
                      }))
                    }
                    placeholder="0"
                    className="w-28 text-right bg-transparent text-sm font-semibold outline-none"
                    style={{ color: 'var(--sp-on-surface, #1e293b)' }}
                  />
                </div>
              </motion.div>
            ))}
            {customSum > totalAmount && totalAmount > 0 && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs text-red-500 text-center flex items-center justify-center gap-1"
              >
                <span className="ms text-base">error</span>
                Total exceeds bill amount by {formatCurrency(customSum - totalAmount)}
              </motion.p>
            )}
          </motion.div>
        )}

        {/* Percentage inputs */}
        {splitType === 'percentage' && (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="space-y-3"
          >
            {selectedFriends.map((friend, i) => (
              <motion.div
                key={friend.uid}
                custom={i}
                variants={fadeInUp}
                className="card-premium rounded-2xl p-4 flex items-center gap-3"
              >
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                  style={{ background: 'var(--sp-surface-container-high, #f1f5f9)', color: 'var(--sp-on-surface, #1e293b)' }}
                >
                  {friend.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: 'var(--sp-on-surface, #1e293b)' }}>
                    {friend.fullName}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}>
                    {formatCurrency(Math.round(((Number(percentages[friend.uid]) || 0) / 100) * totalAmount))}
                  </p>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="100"
                    value={percentages[friend.uid] || ''}
                    onChange={(e) =>
                      setPercentages((prev) => ({
                        ...prev,
                        [friend.uid]: e.target.value,
                      }))
                    }
                    placeholder="0"
                    className="w-16 text-right bg-transparent text-sm font-semibold outline-none"
                    style={{ color: 'var(--sp-on-surface, #1e293b)' }}
                  />
                  <span className="text-sm font-medium" style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}>%</span>
                </div>
              </motion.div>
            ))}
            {/* Percentage bar */}
            {totalAmount > 0 && (
              <motion.div
                custom={selectedFriends.length}
                variants={fadeInUp}
                initial="hidden"
                animate="visible"
                className="card-premium rounded-2xl p-4"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium" style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}>
                    Total Allocation
                  </span>
                  <span
                    className="text-sm font-bold"
                    style={{
                      color: Math.abs(percentageSum - 100) < 0.01
                        ? 'var(--sp-primary, #2563eb)'
                        : '#ef4444',
                    }}
                  >
                    {percentageSum}% / 100%
                  </span>
                </div>
                <div
                  className="w-full h-2.5 rounded-full overflow-hidden"
                  style={{ background: 'var(--sp-surface-container-high, #f1f5f9)' }}
                >
                  <motion.div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(percentageSum, 100)}%`,
                      background: Math.abs(percentageSum - 100) < 0.01
                        ? 'var(--sp-primary, #2563eb)'
                        : '#ef4444',
                    }}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(percentageSum, 100)}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
                {Math.abs(percentageSum - 100) >= 0.01 && percentageSum > 0 && (
                  <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
                    <span className="ms text-sm">info</span>
                    Percentages must total exactly 100%. Your share: {Math.max(0, 100 - percentageSum)}%
                  </p>
                )}
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Summary */}
        {totalAmount > 0 && (
          <motion.div
            custom={4}
            variants={fadeInUp}
            initial="hidden"
            animate="visible"
            className="card-premium rounded-2xl p-4 space-y-3"
          >
            <h3
              className="text-sm font-semibold"
              style={{ color: 'var(--sp-on-surface, #1e293b)' }}
            >
              Summary
            </h3>
            {shares.map((s) => (
              <div
                key={s.friend.uid}
                className="flex items-center justify-between py-1"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                    style={{ background: 'var(--sp-surface-container-high, #f1f5f9)', color: 'var(--sp-on-surface, #1e293b)' }}
                  >
                    {s.friend.fullName.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm" style={{ color: 'var(--sp-on-surface, #1e293b)' }}>
                    {s.friend.fullName}
                  </span>
                </div>
                <span className="text-sm font-semibold" style={{ color: 'var(--sp-on-surface, #1e293b)' }}>
                  {s.label}
                </span>
              </div>
            ))}
            <div
              className="border-t pt-2 flex items-center justify-between"
              style={{ borderColor: 'var(--sp-outline-variant, #e2e8f0)' }}
            >
              <span className="text-sm font-medium" style={{ color: 'var(--sp-on-surface, #1e293b)' }}>
                You (creator)
              </span>
              <span className="text-sm font-bold" style={{ color: 'var(--sp-primary, #2563eb)' }}>
                {formatCurrency(creatorShare)}
              </span>
            </div>
            <div
              className="border-t pt-2 flex items-center justify-between"
              style={{ borderColor: 'var(--sp-outline-variant, #e2e8f0)' }}
            >
              <span className="text-sm font-semibold" style={{ color: 'var(--sp-on-surface, #1e293b)' }}>
                Total
              </span>
              <span className="text-base font-bold" style={{ color: 'var(--sp-on-surface, #1e293b)' }}>
                {formatCurrency(totalAmount)}
              </span>
            </div>
          </motion.div>
        )}

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="card-premium rounded-2xl p-4 flex items-center gap-3"
            >
              <span className="ms text-amber-500 text-xl">warning</span>
              <p className="text-sm" style={{ color: 'var(--sp-on-surface, #1e293b)' }}>{error}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom button */}
      <div className="fixed bottom-0 left-0 right-0 p-4 pb-8 max-w-lg mx-auto" style={{ background: 'linear-gradient(to top, var(--sp-background, #f8fafc) 70%, transparent)' }}>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleCreate}
          disabled={!canCreate || isCreating}
          className="btn-primary w-full py-4 rounded-2xl text-base font-semibold shadow-premium disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2"
        >
          {isCreating ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <span className="ms text-lg">check_circle</span>
              Create Split Bill
            </>
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 3. SplitRequestsScreen
// ═══════════════════════════════════════════════════════════════════════

type RequestTab = 'active' | 'completed' | 'cancelled';

export function SplitRequestsScreen() {
  const { splitBills, setScreen } = useAppStore();
  const [activeTab, setActiveTab] = useState<RequestTab>('active');

  const tabs: { key: RequestTab; label: string; icon: string }[] = [
    { key: 'active', label: 'Active', icon: 'schedule' },
    { key: 'completed', label: 'Completed', icon: 'check_circle' },
    { key: 'cancelled', label: 'Cancelled', icon: 'cancel' },
  ];

  const filteredBills = useMemo(
    () => splitBills.filter((b) => b.status === activeTab),
    [splitBills, activeTab]
  );

  const tabCounts = useMemo(() => ({
    active: splitBills.filter((b) => b.status === 'active').length,
    completed: splitBills.filter((b) => b.status === 'completed').length,
    cancelled: splitBills.filter((b) => b.status === 'cancelled').length,
  }), [splitBills]);

  const getStatusBadge = (status: SplitBillType['status']) => {
    switch (status) {
      case 'active':
        return { bg: '#dbeafe', color: '#2563eb', label: 'Active' };
      case 'completed':
        return { bg: '#d1fae5', color: '#059669', label: 'Completed' };
      case 'cancelled':
        return { bg: '#fee2e2', color: '#ef4444', label: 'Cancelled' };
    }
  };

  const getProgress = (bill: SplitBillType) => {
    const total = bill.participants.length;
    const paid = bill.participants.filter((p) => p.status === 'paid').length;
    return { paid, total, percent: total > 0 ? (paid / total) * 100 : 0 };
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen pb-24"
      style={{ background: 'var(--sp-background, #f8fafc)' }}
    >
      {/* Header */}
      <div className="glass-strong sticky top-0 z-20 px-4 py-3 flex items-center justify-between">
        <h1
          className="text-xl font-bold"
          style={{ color: 'var(--sp-on-surface, #1e293b)' }}
        >
          Split Bills
        </h1>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setScreen('split-select-friends')}
          className="w-10 h-10 rounded-full flex items-center justify-center touch-feedback"
          style={{ background: 'var(--sp-primary, #2563eb)' }}
        >
          <span className="ms text-white text-xl">add</span>
        </motion.button>
      </div>

      <div className="px-4 pt-4 max-w-lg mx-auto space-y-4">
        {/* Tabs */}
        <motion.div
          custom={0}
          variants={fadeInUp}
          initial="hidden"
          animate="visible"
          className="card-premium rounded-2xl p-1.5 flex"
        >
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition-all touch-feedback relative"
              style={{
                background:
                  activeTab === tab.key
                    ? 'var(--sp-primary, #2563eb)'
                    : 'transparent',
                color:
                  activeTab === tab.key
                    ? '#fff'
                    : 'var(--sp-on-surface-variant, #64748b)',
              }}
            >
              <span className="ms text-lg">{tab.icon}</span>
              {tab.label}
              {tabCounts[tab.key] > 0 && (
                <span
                  className="text-xs rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1"
                  style={{
                    background:
                      activeTab === tab.key
                        ? 'rgba(255,255,255,0.25)'
                        : 'var(--sp-surface-container-high, #f1f5f9)',
                    color:
                      activeTab === tab.key
                        ? '#fff'
                        : 'var(--sp-on-surface-variant, #64748b)',
                  }}
                >
                  {tabCounts[tab.key]}
                </span>
              )}
            </button>
          ))}
        </motion.div>

        {/* Bill list */}
        <AnimatePresence mode="wait">
          {filteredBills.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center py-20 text-center"
            >
              <div
                className="w-20 h-20 rounded-3xl flex items-center justify-center mb-4 shadow-medium"
                style={{ background: 'var(--sp-surface-container-high, #f1f5f9)' }}
              >
                <span
                  className="ms text-4xl"
                  style={{ color: 'var(--sp-on-surface-variant, #94a3b8)' }}
                >
                  {activeTab === 'active' ? 'receipt_long' : activeTab === 'completed' ? 'task_alt' : 'block'}
                </span>
              </div>
              <p
                className="text-base font-semibold"
                style={{ color: 'var(--sp-on-surface, #1e293b)' }}
              >
                No {activeTab} split bills
              </p>
              <p
                className="text-sm mt-1 max-w-[260px]"
                style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
              >
                {activeTab === 'active'
                  ? 'Create a new split bill to get started'
                  : `Your ${activeTab} split bills will appear here`}
              </p>
              {activeTab === 'active' && (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setScreen('split-select-friends')}
                  className="btn-secondary mt-5 px-6 py-2.5 rounded-xl text-sm font-semibold"
                >
                  Create Split Bill
                </motion.button>
              )}
            </motion.div>
          ) : (
            <motion.div
              key={activeTab}
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              exit="hidden"
              className="space-y-3"
            >
              {filteredBills.map((bill, i) => {
                const progress = getProgress(bill);
                const badge = getStatusBadge(bill.status);
                return (
                  <motion.div
                    key={bill.id}
                    custom={i}
                    variants={fadeInUp}
                    onClick={() =>
                      setScreen('split-requests', { selectedBill: bill })
                    }
                    className="card-premium rounded-2xl p-4 cursor-pointer hover-lift touch-feedback"
                  >
                    {/* Top row */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0">
                        <p
                          className="text-sm font-semibold truncate"
                          style={{ color: 'var(--sp-on-surface, #1e293b)' }}
                        >
                          {bill.title}
                        </p>
                        <p
                          className="text-xs mt-0.5"
                          style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
                        >
                          {relativeTime(bill.createdAt)} &middot; {bill.participants.length} {bill.participants.length === 1 ? 'person' : 'people'}
                        </p>
                      </div>
                      <span
                        className="text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ml-2"
                        style={{ background: badge.bg, color: badge.color }}
                      >
                        {badge.label}
                      </span>
                    </div>

                    {/* Amount */}
                    <p
                      className="text-lg font-bold mb-3"
                      style={{ color: 'var(--sp-primary, #2563eb)' }}
                    >
                      {formatCurrency(bill.totalAmount, bill.currency)}
                    </p>

                    {/* Progress bar (only for active bills) */}
                    {bill.status === 'active' && (
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs" style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}>
                            {progress.paid}/{progress.total} paid
                          </span>
                          <span className="text-xs font-semibold" style={{ color: 'var(--sp-primary, #2563eb)' }}>
                            {Math.round(progress.percent)}%
                          </span>
                        </div>
                        <div
                          className="w-full h-2 rounded-full overflow-hidden"
                          style={{ background: 'var(--sp-surface-container-high, #f1f5f9)' }}
                        >
                          <motion.div
                            className="h-full rounded-full"
                            style={{ background: 'var(--sp-primary, #2563eb)' }}
                            initial={{ width: 0 }}
                            animate={{ width: `${progress.percent}%` }}
                            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Split type badge */}
                    <div className="flex items-center gap-2 mt-3">
                      <span
                        className="text-xs px-2 py-0.5 rounded-md"
                        style={{
                          background: 'var(--sp-surface-container-high, #f1f5f9)',
                          color: 'var(--sp-on-surface-variant, #64748b)',
                        }}
                      >
                        {bill.splitType.charAt(0).toUpperCase() + bill.splitType.slice(1)} split
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 4. AnalyticsScreen
// ═══════════════════════════════════════════════════════════════════════

// Chart tooltip components (must be outside render to avoid static-components rule)
function BarTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (active && payload && payload.length) {
    return (
      <div
        className="rounded-xl px-3 py-2 shadow-medium text-sm"
        style={{
          background: 'var(--sp-surface-container-lowest, #fff)',
          border: '1px solid var(--sp-outline-variant, #e2e8f0)',
        }}
      >
        <p className="font-semibold" style={{ color: 'var(--sp-on-surface, #1e293b)' }}>{label}</p>
        <p style={{ color: 'var(--sp-primary, #2563eb)' }}>
          {formatCurrency(payload[0].value)}
        </p>
      </div>
    );
  }
  return null;
}

function PieTooltip({ active, payload }: { active?: boolean; payload?: Array<{ name: string; value: number; payload: { fill: string } }> }) {
  if (active && payload && payload.length) {
    const d = payload[0];
    return (
      <div
        className="rounded-xl px-3 py-2 shadow-medium text-sm"
        style={{
          background: 'var(--sp-surface-container-lowest, #fff)',
          border: '1px solid var(--sp-outline-variant, #e2e8f0)',
        }}
      >
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ background: d.payload.fill }} />
          <span className="font-semibold" style={{ color: 'var(--sp-on-surface, #1e293b)' }}>{d.name}</span>
        </div>
        <p className="ml-5" style={{ color: 'var(--sp-primary, #2563eb)' }}>
          {formatCurrency(d.value)}
        </p>
      </div>
    );
  }
  return null;
}

export function AnalyticsScreen() {
  const { transactions } = useAppStore();
  const [chartType, setChartType] = useState<'bar' | 'pie'>('bar');

  // Only consider outgoing/completed transactions for spending
  const spendingTxns = useMemo(
    () =>
      transactions.filter(
        (t) =>
          t.status === 'completed' &&
          (t.type === 'payment' || t.type === 'transfer_out' || t.type === 'qris' || t.type === 'split_bill' || t.type === 'withdraw')
      ),
    [transactions]
  );

  // Total spending
  const totalSpending = useMemo(
    () => spendingTxns.reduce((sum, t) => sum + t.amount, 0),
    [spendingTxns]
  );

  // Average daily spending (based on date range of transactions)
  const avgDailySpending = useMemo(() => {
    if (spendingTxns.length === 0) return 0;
    const dates = spendingTxns.map((t) => new Date(t.createdAt).getTime());
    const minDate = Math.min(...dates);
    const maxDate = Math.max(...dates);
    const daySpan = Math.max(1, Math.ceil((maxDate - minDate) / 86400000));
    return totalSpending / daySpan;
  }, [spendingTxns, totalSpending]);

  // Monthly spending data (last 6 months)
  const monthlyData = useMemo(() => {
    const now = new Date();
    const months: { month: string; amount: number }[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = d.getMonth();
      const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });

      const monthTotal = spendingTxns
        .filter((t) => {
          const td = new Date(t.createdAt);
          return td.getFullYear() === year && td.getMonth() === month;
        })
        .reduce((sum, t) => sum + t.amount, 0);

      months.push({ month: label, amount: monthTotal });
    }
    return months;
  }, [spendingTxns]);

  // Category spending data
  const categoryData = useMemo(() => {
    const catMap: Record<string, number> = {};
    spendingTxns.forEach((t) => {
      const cat = t.category || 'other';
      catMap[cat] = (catMap[cat] || 0) + t.amount;
    });

    return Object.entries(catMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [spendingTxns]);

  // Top category
  const topCategory = useMemo(() => {
    if (categoryData.length === 0) return { name: '-', amount: 0 };
    return categoryData[0];
  }, [categoryData]);

  // Custom label renderer for pie chart
  const renderPieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }: {
    cx: number; cy: number; midAngle: number; innerRadius: number; outerRadius: number; percent: number; name: string;
  }) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 1.6;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    if (percent < 0.05) return null;
    return (
      <text x={x} y={y} textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" fontSize={11} fontWeight={600}
        fill="var(--sp-on-surface, #64748b)"
      >
        {name} ({(percent * 100).toFixed(0)}%)
      </text>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen pb-24"
      style={{ background: 'var(--sp-background, #f8fafc)' }}
    >
      {/* Header */}
      <div className="glass-strong sticky top-0 z-20 px-4 py-3">
        <h1
          className="text-xl font-bold"
          style={{ color: 'var(--sp-on-surface, #1e293b)' }}
        >
          Analytics
        </h1>
        <p
          className="text-xs mt-0.5"
          style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
        >
          Your spending insights
        </p>
      </div>

      {transactions.length === 0 ? (
        /* Empty state */
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-24 text-center px-6"
        >
          <div
            className="w-20 h-20 rounded-3xl flex items-center justify-center mb-4 shadow-medium"
            style={{ background: 'var(--sp-surface-container-high, #f1f5f9)' }}
          >
            <span className="ms text-4xl" style={{ color: 'var(--sp-on-surface-variant, #94a3b8)' }}>
              analytics
            </span>
          </div>
          <p
            className="text-base font-semibold"
            style={{ color: 'var(--sp-on-surface, #1e293b)' }}
          >
            No transaction data yet
          </p>
          <p
            className="text-sm mt-1 max-w-[280px]"
            style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
          >
            Start making transactions to see your spending analytics and insights here
          </p>
        </motion.div>
      ) : (
        <div className="px-4 pt-4 max-w-lg mx-auto space-y-5">
          {/* Summary cards */}
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-3 gap-3"
          >
            <motion.div custom={0} variants={fadeInUp} className="card-premium rounded-2xl p-3 text-center">
              <span
                className="ms text-xl"
                style={{ color: 'var(--sp-primary, #2563eb)' }}
              >
                payments
              </span>
              <p
                className="text-xs mt-1.5 font-medium"
                style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
              >
                Total Spending
              </p>
              <p
                className="text-sm font-bold mt-0.5 truncate"
                style={{ color: 'var(--sp-on-surface, #1e293b)' }}
              >
                {totalSpending >= 1000000
                  ? `${(totalSpending / 1000000).toFixed(1)}M`
                  : formatCurrency(totalSpending)}
              </p>
            </motion.div>

            <motion.div custom={1} variants={fadeInUp} className="card-premium rounded-2xl p-3 text-center">
              <span
                className="ms text-xl"
                style={{ color: '#059669' }}
              >
                today
              </span>
              <p
                className="text-xs mt-1.5 font-medium"
                style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
              >
                Avg. Daily
              </p>
              <p
                className="text-sm font-bold mt-0.5 truncate"
                style={{ color: 'var(--sp-on-surface, #1e293b)' }}
              >
                {formatCurrency(Math.round(avgDailySpending))}
              </p>
            </motion.div>

            <motion.div custom={2} variants={fadeInUp} className="card-premium rounded-2xl p-3 text-center">
              <span
                className="ms text-xl"
                style={{ color: '#f59e0b' }}
              >
                trophy
              </span>
              <p
                className="text-xs mt-1.5 font-medium"
                style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
              >
                Top Category
              </p>
              <p
                className="text-sm font-bold mt-0.5 truncate capitalize"
                style={{ color: 'var(--sp-on-surface, #1e293b)' }}
              >
                {topCategory.name}
              </p>
            </motion.div>
          </motion.div>

          {/* Chart type toggle */}
          <motion.div
            custom={3}
            variants={fadeInUp}
            initial="hidden"
            animate="visible"
            className="card-premium rounded-2xl p-1.5 flex"
          >
            <button
              onClick={() => setChartType('bar')}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition-all touch-feedback"
              style={{
                background: chartType === 'bar' ? 'var(--sp-primary, #2563eb)' : 'transparent',
                color: chartType === 'bar' ? '#fff' : 'var(--sp-on-surface-variant, #64748b)',
              }}
            >
              <span className="ms text-lg">bar_chart</span>
              Monthly
            </button>
            <button
              onClick={() => setChartType('pie')}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition-all touch-feedback"
              style={{
                background: chartType === 'pie' ? 'var(--sp-primary, #2563eb)' : 'transparent',
                color: chartType === 'pie' ? '#fff' : 'var(--sp-on-surface-variant, #64748b)',
              }}
            >
              <span className="ms text-lg">donut_large</span>
              By Category
            </button>
          </motion.div>

          {/* Chart area */}
          <AnimatePresence mode="wait">
            {chartType === 'bar' ? (
              <motion.div
                key="bar"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="card-premium rounded-2xl p-4"
              >
                <h3
                  className="text-sm font-semibold mb-4"
                  style={{ color: 'var(--sp-on-surface, #1e293b)' }}
                >
                  Monthly Spending (Last 6 Months)
                </h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={monthlyData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--sp-outline-variant, #e2e8f0)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: 'var(--sp-on-surface-variant, #64748b)' }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: 'var(--sp-on-surface-variant, #64748b)' }}
                      tickFormatter={(v: number) =>
                        v >= 1000000
                          ? `${(v / 1000000).toFixed(0)}M`
                          : v >= 1000
                          ? `${(v / 1000).toFixed(0)}K`
                          : String(v)
                      }
                    />
                    <Tooltip content={<BarTooltip />} />
                    <Bar
                      dataKey="amount"
                      fill="var(--sp-primary, #2563eb)"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={40}
                    />
                  </BarChart>
                </ResponsiveContainer>

                {monthlyData.every((m) => m.amount === 0) && (
                  <div className="text-center py-4">
                    <span className="ms text-3xl" style={{ color: 'var(--sp-on-surface-variant, #94a3b8)' }}>
                      bar_chart
                    </span>
                    <p className="text-xs mt-2" style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}>
                      No spending data for the last 6 months
                    </p>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="pie"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="card-premium rounded-2xl p-4"
              >
                <h3
                  className="text-sm font-semibold mb-4"
                  style={{ color: 'var(--sp-on-surface, #1e293b)' }}
                >
                  Spending by Category
                </h3>

                {categoryData.length === 0 ? (
                  <div className="text-center py-8">
                    <span className="ms text-3xl" style={{ color: 'var(--sp-on-surface-variant, #94a3b8)' }}>
                      donut_large
                    </span>
                    <p className="text-xs mt-2" style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}>
                      No category spending data available
                    </p>
                  </div>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie
                          data={categoryData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={85}
                          paddingAngle={3}
                          dataKey="value"
                          label={categoryData.length <= 6 ? renderPieLabel : false}
                          labelLine={false}
                        >
                          {categoryData.map((_, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={getCategoryColor(index)}
                              stroke="none"
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<PieTooltip />} />
                        <Legend
                          verticalAlign="bottom"
                          iconType="circle"
                          iconSize={8}
                          wrapperStyle={{ fontSize: '11px', color: 'var(--sp-on-surface, #1e293b)' }}
                          formatter={(value: string) => (
                            <span style={{ color: 'var(--sp-on-surface, #475569)' }} className="capitalize">
                              {value}
                            </span>
                          )}
                        />
                      </PieChart>
                    </ResponsiveContainer>

                    {/* Category breakdown list */}
                    <div className="mt-4 space-y-2.5">
                      {categoryData.map((cat, i) => {
                        const pct = totalSpending > 0 ? (cat.value / totalSpending) * 100 : 0;
                        return (
                          <div key={cat.name} className="flex items-center gap-3">
                            <div
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ background: getCategoryColor(i) }}
                            />
                            <span
                              className="text-xs capitalize flex-1 truncate"
                              style={{ color: 'var(--sp-on-surface, #1e293b)' }}
                            >
                              {cat.name}
                            </span>
                            <span
                              className="text-xs font-semibold"
                              style={{ color: 'var(--sp-on-surface, #1e293b)' }}
                            >
                              {formatCurrency(cat.value)}
                            </span>
                            <span
                              className="text-xs w-10 text-right"
                              style={{ color: 'var(--sp-on-surface-variant, #64748b)' }}
                            >
                              {pct.toFixed(1)}%
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}