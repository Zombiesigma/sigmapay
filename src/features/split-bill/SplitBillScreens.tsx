'use client';

import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';
import {
  createSplitBill,
  createTransaction,
  searchUsers,
  formatCurrency,
  generateRefId,
} from '@/services/firebase';
import type { UserProfile, SplitBill, SplitParticipant, Transaction } from '@/types';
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

// ─── Category Helpers ────────────────────────────────────────────────

const CATEGORY_META: Record<string, { icon: string; color: string; bgColor: string; darkBgColor: string }> = {
  food: { icon: 'restaurant', color: 'text-orange-600', bgColor: 'bg-orange-100', darkBgColor: 'dark:bg-orange-900/40' },
  transport: { icon: 'directions_car', color: 'text-sky-600', bgColor: 'bg-sky-100', darkBgColor: 'dark:bg-sky-900/40' },
  shopping: { icon: 'shopping_bag', color: 'text-pink-600', bgColor: 'bg-pink-100', darkBgColor: 'dark:bg-pink-900/40' },
  entertainment: { icon: 'movie', color: 'text-purple-600', bgColor: 'bg-purple-100', darkBgColor: 'dark:bg-purple-900/40' },
  bills: { icon: 'receipt_long', color: 'text-red-600', bgColor: 'bg-red-100', darkBgColor: 'dark:bg-red-900/40' },
  health: { icon: 'local_hospital', color: 'text-emerald-600', bgColor: 'bg-emerald-100', darkBgColor: 'dark:bg-emerald-900/40' },
  education: { icon: 'school', color: 'text-blue-600', bgColor: 'bg-blue-100', darkBgColor: 'dark:bg-blue-900/40' },
  salary: { icon: 'account_balance', color: 'text-teal-600', bgColor: 'bg-teal-100', darkBgColor: 'dark:bg-teal-900/40' },
  freelance: { icon: 'work', color: 'text-violet-600', bgColor: 'bg-violet-100', darkBgColor: 'dark:bg-violet-900/40' },
  investment: { icon: 'trending_up', color: 'text-emerald-600', bgColor: 'bg-emerald-100', darkBgColor: 'dark:bg-emerald-900/40' },
  transfer: { icon: 'swap_horiz', color: 'text-cyan-600', bgColor: 'bg-cyan-100', darkBgColor: 'dark:bg-cyan-900/40' },
  topup: { icon: 'add_circle', color: 'text-green-600', bgColor: 'bg-green-100', darkBgColor: 'dark:bg-green-900/40' },
  reward: { icon: 'card_giftcard', color: 'text-amber-600', bgColor: 'bg-amber-100', darkBgColor: 'dark:bg-amber-900/40' },
  other: { icon: 'more_horiz', color: 'text-gray-600', bgColor: 'bg-gray-100', darkBgColor: 'dark:bg-gray-800' },
};

function getCategoryMeta(category: string) {
  return CATEGORY_META[category] || CATEGORY_META.other;
}

function isExpenseType(type: Transaction['type']): boolean {
  return ['transfer_out', 'payment', 'withdraw', 'qris', 'split_bill'].includes(type);
}

// ─── Recharts Color Palette ──────────────────────────────────────────

const CHART_COLORS = ['#0040df', '#632ecd', '#006c4f', '#e8a317', '#ba1a1a', '#0891b2', '#db2777', '#65a30d', '#a16207', '#4f46e5'];

const PIE_COLORS = ['#0040df', '#632ecd', '#006c4f', '#e8a317', '#ba1a1a', '#0891b2', '#db2777', '#65a30d'];

// ============================================================
// 1. SplitSelectFriendsScreen
// ============================================================

export function SplitSelectFriendsScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [selectedFriends, setSelectedFriends] = useState<UserProfile[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const goBack = useAppStore((s) => s.goBack);
  const setScreen = useAppStore((s) => s.setScreen);
  const currentUser = useAppStore((s) => s.currentUser);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);

    if (!query.trim()) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }

    setIsSearching(true);
    searchTimerRef.current = setTimeout(async () => {
      try {
        const results = await searchUsers(query.trim());
        // Exclude current user
        const filtered = results.filter((u) => u.uid !== currentUser?.uid);
        setSearchResults(filtered);
        setHasSearched(true);
      } catch {
        setSearchResults([]);
        setHasSearched(true);
      } finally {
        setIsSearching(false);
      }
    }, 400);
  }, [currentUser?.uid]);

  const toggleFriend = useCallback((friend: UserProfile) => {
    setSelectedFriends((prev) => {
      const exists = prev.find((f) => f.uid === friend.uid);
      if (exists) return prev.filter((f) => f.uid !== friend.uid);
      return [...prev, friend];
    });
  }, []);

  const isSelected = useCallback(
    (uid: string) => selectedFriends.some((f) => f.uid === uid),
    [selectedFriends],
  );

  const handleContinue = () => {
    if (selectedFriends.length === 0) return;
    setScreen('split-configure', { friends: selectedFriends });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full bg-[var(--sp-surface)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <button
          onClick={goBack}
          className="touch-feedback w-10 h-10 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center"
          aria-label="Go back"
        >
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
        <span className="font-semibold text-base text-[var(--sp-on-surface)]">Split Bill</span>
        <button
          onClick={() => setScreen('split-requests')}
          className="touch-feedback w-10 h-10 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center"
          aria-label="Split bill history"
        >
          <span className="ms text-[var(--sp-on-surface)]">history</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="px-5 pt-4 pb-2">
        <div className="relative">
          <span className="ms absolute left-3 top-1/2 -translate-y-1/2 text-[var(--sp-on-surface-variant)] text-xl">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[var(--sp-surface-container-low)] border border-[var(--sp-outline-variant)] text-[var(--sp-on-surface)] placeholder:text-[var(--sp-on-surface-variant)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--sp-primary)]/30 focus:border-[var(--sp-primary)]/50 transition-all"
          />
          {isSearching && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <div className="w-5 h-5 border-2 border-[var(--sp-primary)] border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>
      </div>

      {/* Search Results */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-5 pb-4">
        {hasSearched && searchResults.length === 0 && !isSearching && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20"
          >
            <div className="w-20 h-20 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center mb-4">
              <span className="ms text-[var(--sp-on-surface-variant)] text-4xl">person_off</span>
            </div>
            <p className="text-sm font-medium text-[var(--sp-on-surface)]">No users found</p>
            <p className="text-xs text-[var(--sp-on-surface-variant)] mt-1">Try a different name or email</p>
          </motion.div>
        )}

        {!hasSearched && !searchQuery.trim() && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20"
          >
            <div className="w-20 h-20 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center mb-4">
              <span className="ms text-[var(--sp-on-surface-variant)] text-4xl">group_add</span>
            </div>
            <p className="text-sm font-medium text-[var(--sp-on-surface)]">Search for friends</p>
            <p className="text-xs text-[var(--sp-on-surface-variant)] mt-1 text-center max-w-[240px]">
              Enter a name or email to find people to split the bill with
            </p>
          </motion.div>
        )}

        <AnimatePresence mode="popLayout">
          {searchResults.map((user, index) => (
            <motion.button
              key={user.uid}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ delay: index * 0.04, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => toggleFriend(user)}
              className={`touch-feedback w-full flex items-center gap-3 p-3 rounded-2xl mb-2 transition-colors ${
                isSelected(user.uid)
                  ? 'bg-[var(--sp-primary-container)]/10 border border-[var(--sp-primary)]/20'
                  : 'bg-[var(--sp-surface-container-low)] border border-transparent hover:bg-[var(--sp-surface-container)]'
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 text-sm font-semibold ${
                  isSelected(user.uid)
                    ? 'bg-[var(--sp-primary)] text-white'
                    : 'bg-[var(--sp-surface-container-high)] text-[var(--sp-on-surface)]'
                }`}
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  user.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2)
                )}
              </div>

              {/* Name & Email */}
              <div className="flex-1 text-left min-w-0">
                <p className="text-sm font-medium text-[var(--sp-on-surface)] truncate">{user.fullName}</p>
                <p className="text-xs text-[var(--sp-on-surface-variant)] truncate">{user.email}</p>
              </div>

              {/* Checkbox */}
              <div
                className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all ${
                  isSelected(user.uid)
                    ? 'bg-[var(--sp-primary)] border-[var(--sp-primary)]'
                    : 'border-[var(--sp-outline-variant)]'
                }`}
              >
                {isSelected(user.uid) && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="ms-filled text-white text-base"
                    style={{ fontSize: 16 }}
                  >
                    check
                  </motion.span>
                )}
              </div>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      {/* Selected Count Badge & Continue Button */}
      <AnimatePresence>
        {selectedFriends.length > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="px-5 pb-6 pt-3"
          >
            {/* Selected count pill */}
            <div className="flex items-center justify-center mb-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--sp-primary-container)]/10">
                <span className="ms-filled text-[var(--sp-primary)]" style={{ fontSize: 16 }}>
                  group
                </span>
                <span className="text-xs font-semibold text-[var(--sp-primary)]">
                  {selectedFriends.length} friend{selectedFriends.length > 1 ? 's' : ''} selected
                </span>
              </div>
            </div>

            {/* Continue Button */}
            <button
              onClick={handleContinue}
              className="touch-feedback w-full py-3.5 rounded-2xl bg-[var(--sp-primary)] text-[var(--sp-on-primary)] font-semibold text-sm standard-shadow active:opacity-90 transition-opacity"
            >
              Continue
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ============================================================
// 2. SplitConfigureScreen
// ============================================================

interface FriendAmount {
  uid: string;
  name: string;
  email: string;
  avatarUrl: string;
  amount: string;
}

export function SplitConfigureScreen() {
  const goBack = useAppStore((s) => s.goBack);
  const setScreen = useAppStore((s) => s.setScreen);
  const navigationData = useAppStore((s) => s.navigationData);
  const currentUser = useAppStore((s) => s.currentUser);
  const wallets = useAppStore((s) => s.wallets);

  const friends = (navigationData?.friends as UserProfile[]) || [];

  const [title, setTitle] = useState('Friday Dinner at The Bistro');
  const [totalAmount, setTotalAmount] = useState('');
  const [isEquallySplit, setIsEquallySplit] = useState(true);
  const [friendAmounts, setFriendAmounts] = useState<FriendAmount[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize friend amounts
  useEffect(() => {
    setFriendAmounts(
      friends.map((f) => ({
        uid: f.uid,
        name: f.fullName,
        email: f.email,
        avatarUrl: f.avatarUrl || '',
        amount: '0',
      })),
    );
  }, [friends]);

  const total = parseFloat(totalAmount) || 0;
  const totalParticipants = friendAmounts.length + 1; // friends + "You"

  // Equal split per person
  const equalShare = totalParticipants > 0 ? total / totalParticipants : 0;
  const yourShare = isEquallySplit ? equalShare : parseFloat(friendAmounts[0]?.amount || '0') || 0;

  // Total distributed (friends' amounts + your share)
  const friendsTotalDistributed = friendAmounts.reduce((sum, f) => sum + (parseFloat(f.amount) || 0), 0);
  const totalDistributed = isEquallySplit ? equalShare * totalParticipants : friendsTotalDistributed + yourShare;
  const remaining = total - totalDistributed;

  // For custom split: auto-balance remainder on "You"
  const effectiveYourShare = isEquallySplit ? equalShare : Math.max(0, total - friendsTotalDistributed);

  // Handle equal split toggle
  const handleToggleSplit = useCallback(() => {
    if (isEquallySplit) {
      // Switching to custom — keep current equal amounts
      setIsEquallySplit(false);
    } else {
      // Switching to equal
      setIsEquallySplit(true);
    }
  }, [isEquallySplit]);

  // Update individual friend amount (custom mode)
  const handleAmountChange = useCallback((uid: string, value: string) => {
    const cleaned = value.replace(/[^0-9.]/g, '');
    setFriendAmounts((prev) => prev.map((f) => (f.uid === uid ? { ...f, amount: cleaned } : f)));
  }, []);

  const handleSubmit = async () => {
    if (!title.trim() || total <= 0 || friends.length === 0) return;

    setIsSubmitting(true);
    try {
      const participants: SplitParticipant[] = [
        {
          userId: currentUser?.uid || '',
          name: 'You',
          email: currentUser?.email || '',
          avatarUrl: currentUser?.avatarUrl || '',
          amount: isEquallySplit ? equalShare : effectiveYourShare,
          status: 'paid',
          paidAt: new Date().toISOString(),
        },
        ...friendAmounts.map((f) => ({
          userId: f.uid,
          name: f.name,
          email: f.email,
          avatarUrl: f.avatarUrl,
          amount: isEquallySplit ? equalShare : parseFloat(f.amount) || 0,
          status: 'pending' as const,
        })),
      ];

      const defaultWallet = wallets.find((w) => w.isDefault) || wallets[0];

      await createSplitBill({
        createdBy: currentUser?.uid || '',
        title: title.trim(),
        totalAmount: total,
        currency: defaultWallet?.currency || 'IDR',
        splitType: isEquallySplit ? 'equal' : 'custom',
        participants,
        status: 'active',
      });

      setScreen('split-requests');
    } catch {
      // Handle error silently for now
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full bg-[var(--sp-surface)]"
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-2">
        <button
          onClick={goBack}
          className="touch-feedback w-10 h-10 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center shrink-0"
          aria-label="Go back"
        >
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
        <span className="font-semibold text-base text-[var(--sp-on-surface)]">Split Bill</span>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-5 pb-32">
        <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="space-y-5 pt-3">
          {/* Glass Card - Amount & Title */}
          <motion.div variants={fadeInUp} custom={0} className="glass-card rounded-3xl p-5 standard-shadow">
            {/* Total Amount */}
            <label className="text-xs font-medium text-[var(--sp-on-surface-variant)] uppercase tracking-wider mb-2 block">
              Total Amount
            </label>
            <div className="relative mb-5">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-[var(--sp-primary)]">
                $
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={totalAmount}
                onChange={(e) => {
                  const v = e.target.value.replace(/[^0-9.]/g, '');
                  setTotalAmount(v);
                }}
                placeholder="0.00"
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[var(--sp-surface-container-low)] border border-[var(--sp-outline-variant)] text-[var(--sp-on-surface)] text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-[var(--sp-primary)]/30 focus:border-[var(--sp-primary)]/50 transition-all"
              />
            </div>

            {/* Title */}
            <label className="text-xs font-medium text-[var(--sp-on-surface-variant)] uppercase tracking-wider mb-2 block">
              Bill Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Friday Dinner at The Bistro"
              className="w-full px-4 py-3 rounded-2xl bg-[var(--sp-surface-container-low)] border border-[var(--sp-outline-variant)] text-[var(--sp-on-surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--sp-primary)]/30 focus:border-[var(--sp-primary)]/50 transition-all"
            />
          </motion.div>

          {/* Split Type Toggle */}
          <motion.div variants={fadeInUp} custom={1} className="flex items-center justify-between">
            <span className="text-sm font-medium text-[var(--sp-on-surface)]">Split Equally</span>
            <button
              onClick={handleToggleSplit}
              className={`touch-feedback relative w-14 h-8 rounded-full transition-colors duration-300 ${
                isEquallySplit ? 'bg-[var(--sp-primary)]' : 'bg-[var(--sp-outline-variant)]'
              }`}
              role="switch"
              aria-checked={isEquallySplit}
              aria-label="Toggle split type"
            >
              <motion.div
                className="absolute top-1 w-6 h-6 rounded-full bg-white shadow-md"
                animate={{ left: isEquallySplit ? 30 : 4 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              />
            </button>
          </motion.div>
          <motion.div variants={fadeInUp} custom={1}>
            <span className="text-xs text-[var(--sp-on-surface-variant)]">
              {isEquallySplit ? 'Everyone pays the same amount' : 'Custom amounts for each person'}
            </span>
          </motion.div>

          {/* You (creator) */}
          <motion.div variants={fadeInUp} custom={2} className="glass-card rounded-2xl p-4 standard-shadow">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[var(--sp-primary)] flex items-center justify-center shrink-0">
                <span className="ms-filled text-white" style={{ fontSize: 18 }}>
                  person
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[var(--sp-on-surface)]">You</p>
                <p className="text-xs text-[var(--sp-on-surface-variant)]">{currentUser?.email}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-[var(--sp-primary)]">
                  ${isEquallySplit ? equalShare.toFixed(2) : effectiveYourShare.toFixed(2)}
                </p>
                <span className="text-[10px] font-medium text-[var(--sp-on-surface-variant)] uppercase">Organizer</span>
              </div>
            </div>
          </motion.div>

          {/* Friends List */}
          <AnimatePresence>
            {friendAmounts.map((friend, index) => (
              <motion.div
                key={friend.uid}
                variants={fadeInUp}
                custom={index + 3}
                initial="hidden"
                animate="visible"
                className="glass-card rounded-2xl p-4 standard-shadow"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[var(--sp-surface-container-high)] flex items-center justify-center shrink-0 overflow-hidden">
                    {friend.avatarUrl ? (
                      <img
                        src={friend.avatarUrl}
                        alt={friend.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-xs font-semibold text-[var(--sp-on-surface)]">
                        {friend.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .toUpperCase()
                          .slice(0, 2)}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[var(--sp-on-surface)] truncate">{friend.name}</p>
                    <p className="text-xs text-[var(--sp-on-surface-variant)] truncate">{friend.email}</p>
                  </div>
                  {isEquallySplit ? (
                    <div className="text-right">
                      <p className="text-sm font-semibold text-[var(--sp-on-surface)]">
                        ${equalShare.toFixed(2)}
                      </p>
                    </div>
                  ) : (
                    <div className="relative w-24">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--sp-on-surface-variant)]">
                        $
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={friend.amount}
                        onChange={(e) => handleAmountChange(friend.uid, e.target.value)}
                        placeholder="0.00"
                        className="w-full pl-6 pr-2 py-1.5 rounded-xl bg-[var(--sp-surface-container-low)] border border-[var(--sp-outline-variant)] text-[var(--sp-on-surface)] text-sm font-semibold text-right focus:outline-none focus:ring-2 focus:ring-[var(--sp-primary)]/30 transition-all"
                      />
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Fixed Bottom - Summary & Send Button */}
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.4 }}
        className="absolute bottom-0 left-0 right-0 glass rounded-t-3xl border-t border-[var(--sp-outline-variant)] px-5 pb-6 pt-4"
      >
        {/* Summary Bar */}
        <div className="flex items-center justify-between mb-4 text-xs">
          <div>
            <span className="text-[var(--sp-on-surface-variant)]">Distributed </span>
            <span className="font-semibold text-[var(--sp-on-surface)]">
              ${totalDistributed.toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-[var(--sp-on-surface-variant)]">Remaining </span>
            <span
              className={`font-semibold ${
                Math.abs(remaining) < 0.01
                  ? 'text-[var(--sp-secondary)]'
                  : 'text-[var(--sp-error)]'
              }`}
            >
              ${Math.abs(remaining).toFixed(2)}
            </span>
          </div>
        </div>

        {/* Send Requests Button */}
        <button
          onClick={handleSubmit}
          disabled={isSubmitting || total <= 0 || !title.trim()}
          className="touch-feedback w-full py-3.5 rounded-2xl bg-[var(--sp-primary)] text-[var(--sp-on-primary)] font-semibold text-sm standard-shadow disabled:opacity-40 disabled:cursor-not-allowed active:opacity-90 transition-opacity flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Sending...</span>
            </>
          ) : (
            <>
              <span className="ms" style={{ fontSize: 18 }}>send</span>
              <span>Send Requests</span>
            </>
          )}
        </button>
      </motion.div>
    </motion.div>
  );
}

// ============================================================
// 3. SplitRequestsScreen
// ============================================================

export function SplitRequestsScreen() {
  const goBack = useAppStore((s) => s.goBack);
  const setScreen = useAppStore((s) => s.setScreen);
  const splitBills = useAppStore((s) => s.splitBills);
  const currentUser = useAppStore((s) => s.currentUser);
  const [activeTab, setActiveTab] = useState<'sent' | 'received'>('sent');

  // Sent bills: created by current user
  const sentBills = useMemo(
    () => splitBills.filter((b) => b.createdBy === currentUser?.uid),
    [splitBills, currentUser?.uid],
  );

  // Received bills: current user is a participant (not creator)
  const receivedBills = useMemo(
    () =>
      splitBills.filter(
        (b) =>
          b.createdBy !== currentUser?.uid &&
          b.participants.some((p) => p.userId === currentUser?.uid),
      ),
    [splitBills, currentUser?.uid],
  );

  const activeBills = activeTab === 'sent' ? sentBills : receivedBills;

  function getStatusBadge(status: SplitBill['status']) {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-[10px] font-semibold uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Active
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-[10px] font-semibold uppercase">
            <span className="ms-filled" style={{ fontSize: 12 }}>check_circle</span>
            Completed
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 text-[10px] font-semibold uppercase">
            <span className="ms" style={{ fontSize: 12 }}>cancel</span>
            Cancelled
          </span>
        );
    }
  }

  function getProgressInfo(bill: SplitBill) {
    const paid = bill.participants.filter((p) => p.status === 'paid').length;
    const total = bill.participants.length;
    return { paid, total };
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full bg-[var(--sp-surface)]"
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-2">
        <button
          onClick={goBack}
          className="touch-feedback w-10 h-10 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center shrink-0"
          aria-label="Go back"
        >
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
        <span className="font-semibold text-base text-[var(--sp-on-surface)]">Split Requests</span>
      </div>

      {/* Tabs */}
      <div className="px-5 pt-3 pb-2">
        <div className="flex rounded-2xl bg-[var(--sp-surface-container)] p-1">
          {(['sent', 'received'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`touch-feedback flex-1 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 ${
                activeTab === tab
                  ? 'bg-[var(--sp-surface-container-lowest)] text-[var(--sp-primary)] shadow-sm'
                  : 'text-[var(--sp-on-surface-variant)]'
              }`}
            >
              {tab === 'sent' ? 'Sent' : 'Received'}
              {(tab === 'sent' ? sentBills : receivedBills).length > 0 && (
                <span className="ml-1.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--sp-primary)] text-white text-[10px] font-bold">
                  {(tab === 'sent' ? sentBills : receivedBills).length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Bills List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-5 pb-6">
        {activeBills.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20"
          >
            <div className="w-20 h-20 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center mb-4">
              <span className="ms text-[var(--sp-on-surface-variant)] text-4xl">call_split</span>
            </div>
            <p className="text-sm font-medium text-[var(--sp-on-surface)]">
              No {activeTab} requests
            </p>
            <p className="text-xs text-[var(--sp-on-surface-variant)] mt-1 text-center max-w-[240px]">
              {activeTab === 'sent'
                ? 'You haven\'t sent any split requests yet'
                : 'No one has sent you a split request'}
            </p>
            {activeTab === 'sent' && (
              <button
                onClick={() => setScreen('split-select-friends')}
                className="touch-feedback mt-5 px-5 py-2.5 rounded-2xl bg-[var(--sp-primary)] text-[var(--sp-on-primary)] text-sm font-semibold"
              >
                Create Split Bill
              </button>
            )}
          </motion.div>
        ) : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="space-y-3 pt-2"
          >
            <AnimatePresence mode="popLayout">
              {activeBills.map((bill, index) => {
                const progress = getProgressInfo(bill);
                return (
                  <motion.button
                    key={bill.id}
                    variants={fadeInUp}
                    custom={index}
                    initial="hidden"
                    animate="visible"
                    exit={{ opacity: 0, x: -40 }}
                    layout
                    onClick={() => {}}
                    className="touch-feedback w-full text-left glass-card rounded-2xl p-4 standard-shadow"
                  >
                    {/* Top row: title + status */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[var(--sp-primary)]/10 flex items-center justify-center shrink-0">
                          <span className="ms-filled text-[var(--sp-primary)]" style={{ fontSize: 20 }}>
                            receipt_long
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--sp-on-surface)] truncate">
                            {bill.title}
                          </p>
                          <p className="text-xs text-[var(--sp-on-surface-variant)]">
                            {bill.participants.length} participant{bill.participants.length > 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                      {getStatusBadge(bill.status)}
                    </div>

                    {/* Amount */}
                    <p className="text-lg font-bold text-[var(--sp-on-surface)] mb-3">
                      {formatCurrency(bill.totalAmount, bill.currency)}
                    </p>

                    {/* Progress bar */}
                    {bill.status === 'active' && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-[var(--sp-on-surface-variant)]">
                            {progress.paid} of {progress.total} paid
                          </span>
                          <span className="font-semibold text-[var(--sp-primary)]">
                            {progress.total > 0 ? Math.round((progress.paid / progress.total) * 100) : 0}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[var(--sp-surface-container-high)]">
                          <motion.div
                            className="h-full rounded-full bg-[var(--sp-primary)]"
                            initial={{ width: 0 }}
                            animate={{
                              width: `${progress.total > 0 ? (progress.paid / progress.total) * 100 : 0}%`,
                            }}
                            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: index * 0.1 }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Date */}
                    <p className="text-[10px] text-[var(--sp-on-surface-variant)] mt-2">
                      {new Date(bill.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

// ============================================================
// 4. AnalyticsScreen
// ============================================================

type Period = 'week' | 'month' | 'year';

export function AnalyticsScreen() {
  const transactions = useAppStore((s) => s.transactions);
  const goBack = useAppStore((s) => s.goBack);
  const [period, setPeriod] = useState<Period>('month');

  // Filter transactions by period
  const filteredTransactions = useMemo(() => {
    const now = new Date();
    return transactions.filter((t) => {
      const d = new Date(t.createdAt);
      switch (period) {
        case 'week': {
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          return d >= weekAgo;
        }
        case 'month': {
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        }
        case 'year': {
          return d.getFullYear() === now.getFullYear();
        }
      }
    });
  }, [transactions, period]);

  // Previous period transactions for comparison
  const previousPeriodTransactions = useMemo(() => {
    const now = new Date();
    return transactions.filter((t) => {
      const d = new Date(t.createdAt);
      switch (period) {
        case 'week': {
          const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
          const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          return d >= twoWeeksAgo && d < oneWeekAgo;
        }
        case 'month': {
          const prevMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
          const prevYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
          return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
        }
        case 'year': {
          return d.getFullYear() === now.getFullYear() - 1;
        }
      }
    });
  }, [transactions, period]);

  // Compute totals
  const totalIncome = useMemo(
    () => filteredTransactions.filter((t) => !isExpenseType(t.type)).reduce((s, t) => s + t.amount, 0),
    [filteredTransactions],
  );
  const totalExpense = useMemo(
    () => filteredTransactions.filter((t) => isExpenseType(t.type)).reduce((s, t) => s + t.amount, 0),
    [filteredTransactions],
  );
  const prevIncome = useMemo(
    () => previousPeriodTransactions.filter((t) => !isExpenseType(t.type)).reduce((s, t) => s + t.amount, 0),
    [previousPeriodTransactions],
  );
  const prevExpense = useMemo(
    () => previousPeriodTransactions.filter((t) => isExpenseType(t.type)).reduce((s, t) => s + t.amount, 0),
    [previousPeriodTransactions],
  );

  // Cashflow chart data
  const cashflowData = useMemo(() => {
    const map = new Map<string, { label: string; income: number; expense: number }>();

    filteredTransactions.forEach((t) => {
      const d = new Date(t.createdAt);
      let key: string;
      let label: string;

      switch (period) {
        case 'week': {
          key = d.toLocaleDateString('en-US', { weekday: 'short' });
          label = key;
          break;
        }
        case 'month': {
          key = `day-${d.getDate()}`;
          label = d.getDate().toString();
          break;
        }
        case 'year': {
          key = d.toLocaleDateString('en-US', { month: 'short' });
          label = key;
          break;
        }
      }

      if (!map.has(key)) map.set(key, { label, income: 0, expense: 0 });
      const entry = map.get(key)!;
      if (isExpenseType(t.type)) {
        entry.expense += t.amount;
      } else {
        entry.income += t.amount;
      }
    });

    return Array.from(map.values());
  }, [filteredTransactions, period]);

  // Expense breakdown by category
  const expenseBreakdown = useMemo(() => {
    const catMap = new Map<string, number>();
    filteredTransactions
      .filter((t) => isExpenseType(t.type))
      .forEach((t) => {
        catMap.set(t.category, (catMap.get(t.category) || 0) + t.amount);
      });
    return Array.from(catMap.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredTransactions]);

  // Income sources (by type)
  const incomeSources = useMemo(() => {
    const typeMap = new Map<string, number>();
    filteredTransactions
      .filter((t) => !isExpenseType(t.type))
      .forEach((t) => {
        typeMap.set(t.type, (typeMap.get(t.type) || 0) + t.amount);
      });
    return Array.from(typeMap.entries())
      .map(([type, amount]) => ({ type, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredTransactions]);

  // Spending category list with percentages
  const spendingCategories = useMemo(() => {
    const totalExp = expenseBreakdown.reduce((s, e) => s + e.amount, 0);
    return expenseBreakdown.map((item) => ({
      ...item,
      percentage: totalExp > 0 ? (item.amount / totalExp) * 100 : 0,
      meta: getCategoryMeta(item.category),
    }));
  }, [expenseBreakdown]);

  const periodLabels: Record<Period, string> = { week: 'Week', month: 'Month', year: 'Year' };

  const hasData = filteredTransactions.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full bg-[var(--sp-surface)]"
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-2">
        <button
          onClick={goBack}
          className="touch-feedback w-10 h-10 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center shrink-0"
          aria-label="Go back"
        >
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
        <span className="font-semibold text-base text-[var(--sp-on-surface)]">Analytics</span>
      </div>

      {/* Period Selector */}
      <div className="px-5 pt-3 pb-2">
        <div className="flex rounded-2xl bg-[var(--sp-surface-container)] p-1">
          {(['week', 'month', 'year'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`touch-feedback flex-1 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 ${
                period === p
                  ? 'bg-[var(--sp-surface-container-lowest)] text-[var(--sp-primary)] shadow-sm'
                  : 'text-[var(--sp-on-surface-variant)]'
              }`}
            >
              {periodLabels[p]}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-5 pb-8">
        {!hasData ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20"
          >
            <div className="w-20 h-20 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center mb-4">
              <span className="ms text-[var(--sp-on-surface-variant)] text-4xl">analytics</span>
            </div>
            <p className="text-sm font-medium text-[var(--sp-on-surface)]">No transactions yet</p>
            <p className="text-xs text-[var(--sp-on-surface-variant)] mt-1 text-center max-w-[240px]">
              Your analytics will appear here once you start making transactions
            </p>
          </motion.div>
        ) : (
          <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="space-y-5 pt-3">
            {/* ─── Monthly Comparison Cards ─── */}
            <motion.div variants={fadeInUp} custom={0} className="grid grid-cols-3 gap-3">
              <ComparisonCard
                label="Total In"
                current={totalIncome}
                previous={prevIncome}
                currency={filteredTransactions[0]?.currency || 'IDR'}
                positive
              />
              <ComparisonCard
                label="Total Out"
                current={totalExpense}
                previous={prevExpense}
                currency={filteredTransactions[0]?.currency || 'IDR'}
              />
              <ComparisonCard
                label="Net"
                current={totalIncome - totalExpense}
                previous={prevIncome - prevExpense}
                currency={filteredTransactions[0]?.currency || 'IDR'}
                positive
              />
            </motion.div>

            {/* ─── Cashflow Chart ─── */}
            {cashflowData.length > 0 && (
              <motion.div variants={fadeInUp} custom={1} className="glass-card rounded-3xl p-4 standard-shadow">
                <div className="flex items-center gap-2 mb-4">
                  <span className="ms text-[var(--sp-primary)]" style={{ fontSize: 20 }}>show_chart</span>
                  <h3 className="text-sm font-semibold text-[var(--sp-on-surface)]">Cashflow</h3>
                </div>
                <div className="w-full h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={cashflowData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#006c4f" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#006c4f" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#ba1a1a" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#ba1a1a" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--sp-outline-variant)" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: 'var(--sp-on-surface-variant)', fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: 'var(--sp-on-surface-variant)', fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v: number) => {
                          if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
                          if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K`;
                          return v.toString();
                        }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--sp-surface-container-lowest)',
                          border: '1px solid var(--sp-outline-variant)',
                          borderRadius: 12,
                          fontSize: 12,
                          boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                        }}
                        labelStyle={{ color: 'var(--sp-on-surface)', fontWeight: 600 }}
                        formatter={(value: number) => [formatCurrency(value), '']}
                      />
                      <Area
                        type="monotone"
                        dataKey="income"
                        name="Income"
                        stroke="#006c4f"
                        strokeWidth={2}
                        fill="url(#incomeGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="expense"
                        name="Expense"
                        stroke="#ba1a1a"
                        strokeWidth={2}
                        fill="url(#expenseGrad)"
                      />
                      <Legend
                        verticalAlign="top"
                        align="right"
                        iconType="circle"
                        iconSize={8}
                        wrapperStyle={{ fontSize: 11, color: 'var(--sp-on-surface-variant)' }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>
            )}

            {/* ─── Expense Breakdown (Pie/Donut) ─── */}
            {expenseBreakdown.length > 0 && (
              <motion.div variants={fadeInUp} custom={2} className="glass-card rounded-3xl p-4 standard-shadow">
                <div className="flex items-center gap-2 mb-4">
                  <span className="ms text-[var(--sp-tertiary)]" style={{ fontSize: 20 }}>donut_large</span>
                  <h3 className="text-sm font-semibold text-[var(--sp-on-surface)]">Expense Breakdown</h3>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-[140px] h-[140px] shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={expenseBreakdown}
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={65}
                          paddingAngle={3}
                          dataKey="amount"
                          nameKey="category"
                        >
                          {expenseBreakdown.map((_, idx) => (
                            <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'var(--sp-surface-container-lowest)',
                            border: '1px solid var(--sp-outline-variant)',
                            borderRadius: 12,
                            fontSize: 12,
                            boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                          }}
                          formatter={(value: number) => [formatCurrency(value), '']}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 space-y-2 max-h-[140px] overflow-y-auto no-scrollbar">
                    {expenseBreakdown.slice(0, 6).map((item, idx) => (
                      <div key={item.category} className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        />
                        <span className="text-xs text-[var(--sp-on-surface-variant)] capitalize flex-1 truncate">
                          {item.category}
                        </span>
                        <span className="text-xs font-semibold text-[var(--sp-on-surface)]">
                          {formatCurrency(item.amount, filteredTransactions[0]?.currency || 'IDR')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* ─── Income Sources (Bar Chart) ─── */}
            {incomeSources.length > 0 && (
              <motion.div variants={fadeInUp} custom={3} className="glass-card rounded-3xl p-4 standard-shadow">
                <div className="flex items-center gap-2 mb-4">
                  <span className="ms text-[var(--sp-secondary)]" style={{ fontSize: 20 }}>bar_chart</span>
                  <h3 className="text-sm font-semibold text-[var(--sp-on-surface)]">Income Sources</h3>
                </div>
                <div className="w-full h-[180px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={incomeSources} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--sp-outline-variant)" vertical={false} />
                      <XAxis
                        dataKey="type"
                        tick={{ fill: 'var(--sp-on-surface-variant)', fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v: string) => v.replace('_', ' ')}
                      />
                      <YAxis
                        tick={{ fill: 'var(--sp-on-surface-variant)', fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v: number) => {
                          if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
                          if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K`;
                          return v.toString();
                        }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--sp-surface-container-lowest)',
                          border: '1px solid var(--sp-outline-variant)',
                          borderRadius: 12,
                          fontSize: 12,
                          boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                        }}
                        formatter={(value: number) => [formatCurrency(value), '']}
                      />
                      <Bar dataKey="amount" name="Amount" radius={[6, 6, 0, 0]}>
                        {incomeSources.map((_, idx) => (
                          <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>
            )}

            {/* ─── Spending Categories List ─── */}
            {spendingCategories.length > 0 && (
              <motion.div variants={fadeInUp} custom={4} className="glass-card rounded-3xl p-4 standard-shadow">
                <div className="flex items-center gap-2 mb-4">
                  <span className="ms text-[var(--sp-primary)]" style={{ fontSize: 20 }}>category</span>
                  <h3 className="text-sm font-semibold text-[var(--sp-on-surface)]">Spending Categories</h3>
                </div>
                <div className="space-y-1 max-h-[320px] overflow-y-auto custom-scrollbar">
                  {spendingCategories.map((item, idx) => (
                    <motion.div
                      key={item.category}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05, duration: 0.3 }}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--sp-surface-container-low)] transition-colors"
                    >
                      {/* Icon */}
                      <div
                        className={`w-9 h-9 rounded-xl ${item.meta.bgColor} ${item.meta.darkBgColor} flex items-center justify-center shrink-0`}
                      >
                        <span className={`${item.meta.color}`} style={{ fontSize: 18, fontFamily: "'Material Symbols Outlined'" }}>
                          {item.meta.icon}
                        </span>
                      </div>

                      {/* Name + Progress */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-[var(--sp-on-surface)] capitalize truncate">
                            {item.category}
                          </span>
                          <span className="text-xs font-semibold text-[var(--sp-on-surface)] shrink-0 ml-2">
                            {formatCurrency(item.amount, filteredTransactions[0]?.currency || 'IDR')}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-[var(--sp-surface-container-high)]">
                            <motion.div
                              className="h-full rounded-full"
                              style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                              initial={{ width: 0 }}
                              animate={{ width: `${item.percentage}%` }}
                              transition={{ duration: 0.6, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                            />
                          </div>
                          <span className="text-[10px] font-semibold text-[var(--sp-on-surface-variant)] shrink-0 w-9 text-right">
                            {item.percentage.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

// ─── Comparison Card Sub-Component ───────────────────────────────────

function ComparisonCard({
  label,
  current,
  previous,
  currency,
  positive = false,
}: {
  label: string;
  current: number;
  previous: number;
  currency: string;
  positive?: boolean;
}) {
  const diff = previous > 0 ? ((current - previous) / previous) * 100 : 0;
  const isPositive = diff >= 0;

  return (
    <div className="glass-card rounded-2xl p-3 standard-shadow flex flex-col gap-1.5">
      <span className="text-[10px] font-medium text-[var(--sp-on-surface-variant)] uppercase tracking-wider">
        {label}
      </span>
      <span className="text-sm font-bold text-[var(--sp-on-surface)] leading-tight truncate">
        {formatCurrency(current, currency)}
      </span>
      {previous > 0 && (
        <div className="flex items-center gap-0.5">
          <span
            className={`ms-filled ${positive ? (isPositive ? 'text-[var(--sp-secondary)]' : 'text-[var(--sp-error)]') : (isPositive ? 'text-[var(--sp-error)]' : 'text-[var(--sp-secondary)]')}`}
            style={{ fontSize: 14 }}
          >
            {isPositive ? 'trending_up' : 'trending_down'}
          </span>
          <span
            className={`text-[10px] font-semibold ${
              positive
                ? isPositive
                  ? 'text-[var(--sp-secondary)]'
                  : 'text-[var(--sp-error)]'
                : isPositive
                  ? 'text-[var(--sp-error)]'
                  : 'text-[var(--sp-secondary)]'
            }`}
          >
            {Math.abs(diff).toFixed(1)}%
          </span>
        </div>
      )}
    </div>
  );
}