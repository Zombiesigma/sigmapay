'use client';

import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';
import {
  createTransaction,
  updateWalletBalance,
  formatCurrency,
  generateRefId,
  searchUsers,
} from '@/services/firebase';
import type { Transaction, Wallet, UserProfile } from '@/types';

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

const topupAmounts = [50000, 100000, 200000, 500000, 1000000, 2000000];
const withdrawMethods = [
  { icon: 'account_balance', label: 'Bank Transfer', desc: '1-2 business days', fee: 0 },
  { icon: 'atm', label: 'ATM Withdrawal', desc: 'Instant', fee: 5000 },
];

// ═══════════════════════════════════════════════════════════════════════
// 1. QrisScannerScreen
// ═══════════════════════════════════════════════════════════════════════

export function QrisScannerScreen() {
  const [flashOn, setFlashOn] = useState(false);
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);

  const handleManualEntry = () => {
    setScreen('payment-confirmation', {
      transaction: {
        type: 'qris',
        amount: 0,
        currency: 'IDR',
        description: 'Manual QRIS Entry',
        category: 'qris',
        walletId: useAppStore.getState().wallets.find(w => w.isDefault)?.id || '',
        walletType: 'idr',
        status: 'pending',
        referenceId: generateRefId(),
        userId: useAppStore.getState().currentUser?.uid || '',
      }
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative flex flex-col h-[100dvh] bg-black"
    >
      {/* Header */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-4 pb-2 safe-area-top">
        <button onClick={goBack} className="touch-feedback w-10 h-10 rounded-full bg-white/10 flex items-center justify-center backdrop-blur-sm" aria-label="Go back">
          <span className="ms text-white">arrow_back</span>
        </button>
        <span className="text-white font-semibold text-base tracking-wide">Scan QRIS</span>
        <button onClick={() => setFlashOn(!flashOn)} className="touch-feedback w-10 h-10 rounded-full bg-white/10 flex items-center justify-center backdrop-blur-sm" aria-label="Toggle flash">
          <span className="ms text-white">{flashOn ? 'flash_off' : 'flash_on'}</span>
        </button>
      </div>

      {/* Scanner Area */}
      <div className="flex-1 flex items-center justify-center relative">
        {/* Corner brackets */}
        <div className="relative w-64 h-64">
          <div className="absolute top-0 left-0 w-10 h-10 border-t-3 border-l-3 border-[var(--sp-primary)] rounded-tl-2xl" style={{ borderWidth: '3px' }} />
          <div className="absolute top-0 right-0 w-10 h-10 border-t-3 border-r-3 border-[var(--sp-primary)] rounded-tr-2xl" style={{ borderWidth: '3px' }} />
          <div className="absolute bottom-0 left-0 w-10 h-10 border-b-3 border-l-3 border-[var(--sp-primary)] rounded-bl-2xl" style={{ borderWidth: '3px' }} />
          <div className="absolute bottom-0 right-0 w-10 h-10 border-b-3 border-r-3 border-[var(--sp-primary)] rounded-br-2xl" style={{ borderWidth: '3px' }} />

          {/* Scanning line */}
          <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-[var(--sp-primary)] to-transparent scanning-line" />
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="relative z-10 px-6 pb-10">
        <p className="text-white/60 text-sm text-center mb-6">
          Align the QR code within the frame to scan
        </p>
        <div className="flex justify-center">
          <button
            onClick={handleManualEntry}
            className="touch-feedback flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 px-6 py-3 rounded-2xl"
          >
            <span className="ms text-white">keyboard</span>
            <span className="text-white text-sm font-medium">Enter Manually</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 2. PaymentConfirmationScreen
// ═══════════════════════════════════════════════════════════════════════

export function PaymentConfirmationScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);
  const navigationData = useAppStore((s) => s.navigationData);
  const wallets = useAppStore((s) => s.wallets);
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const txn = navigationData?.transaction as Transaction | undefined;
  const isCredit = txn ? ['transfer_in', 'topup', 'reward'].includes(txn.type) : false;

  const handlePay = async () => {
    if (!txn) return;
    setLoading(true);
    setError('');
    try {
      await createTransaction({
        ...txn,
        status: 'completed',
      } as Transaction);
      setScreen('payment-success', { transaction: { ...txn, status: 'completed' as const } });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = useCallback((key: string) => {
    if (key === 'delete') { setPin((p) => p.slice(0, -1)); return; }
    if (pin.length >= 6) return;
    const newPin = pin + key;
    setPin(newPin);
    if (newPin.length === 6) {
      setTimeout(handlePay, 300);
    }
  }, [pin, txn]);

  return (
    <motion.div className="flex min-h-dvh flex-col bg-[var(--sp-surface)]" variants={staggerContainer} initial="hidden" animate="visible">
      {/* Header */}
      <motion.header variants={fadeInUp} custom={0} className="flex items-center px-5 pt-5 pb-2">
        <button onClick={goBack} className="touch-feedback w-10 h-10 rounded-xl bg-[var(--sp-surface-container-low)] flex items-center justify-center" aria-label="Back">
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
        <h1 className="flex-1 text-center text-base font-semibold text-[var(--sp-on-surface)]">Confirm Payment</h1>
        <div className="w-10" />
      </motion.header>

      <div className="flex-1 flex flex-col px-6 pt-4">
        {txn ? (
          <>
            {/* Amount */}
            <motion.div variants={fadeInUp} custom={1} className="text-center py-6">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--sp-primary-container)] flex items-center justify-center mb-4">
                <span className="ms text-3xl text-[var(--sp-primary)]">{getTransactionIcon(txn.type).icon}</span>
              </div>
              <p className="text-[10px] font-bold text-[var(--sp-on-surface-muted)] uppercase tracking-widest">Amount</p>
              <h2 className="text-3xl font-extrabold text-[var(--sp-on-surface)] mt-1">
                {isCredit ? '+' : '-'}{formatCurrency(txn.amount, txn.currency)}
              </h2>
            </motion.div>

            {/* Details */}
            <motion.div variants={fadeInUp} custom={2} className="card-premium space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-[var(--sp-on-surface-muted)]">Description</span>
                <span className="text-sm font-semibold text-[var(--sp-on-surface)]">{txn.description}</span>
              </div>
              {txn.merchantName && (
                <div className="h-px bg-[var(--sp-outline-variant)]" />
              )}
              {txn.merchantName && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-[var(--sp-on-surface-muted)]">Merchant</span>
                  <span className="text-sm font-semibold text-[var(--sp-on-surface)]">{txn.merchantName}</span>
                </div>
              )}
              <div className="h-px bg-[var(--sp-outline-variant)]" />
              <div className="flex justify-between items-center">
                <span className="text-sm text-[var(--sp-on-surface-muted)]">Ref ID</span>
                <span className="text-xs font-mono font-semibold text-[var(--sp-on-surface-variant)]">{txn.referenceId}</span>
              </div>
            </motion.div>

            {/* PIN Entry */}
            <motion.div variants={fadeInUp} custom={3} className="mt-8">
              <p className="text-sm font-medium text-[var(--sp-on-surface)] text-center mb-4">Enter PIN to confirm</p>
              <div className="flex gap-3 justify-center mb-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className={`pin-dot ${i < pin.length ? 'active' : ''}`} />
                ))}
              </div>
            </motion.div>
          </>
        ) : (
          <motion.div variants={scaleIn} className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-[var(--sp-surface-container-low)] flex items-center justify-center mb-4">
              <span className="ms text-3xl text-[var(--sp-on-surface-muted)]">receipt_long</span>
            </div>
            <p className="text-base font-semibold text-[var(--sp-on-surface)]">No Payment Details</p>
            <p className="text-sm text-[var(--sp-on-surface-muted)] mt-1">Go back and initiate a payment first</p>
          </motion.div>
        )}
      </div>

      {txn && (
        <motion.div className="px-8 pb-8" variants={fadeInUp} custom={4} initial="hidden" animate="visible">
          <AnimatePresence>
            {error && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm text-[var(--sp-error)] text-center mb-3">{error}</motion.p>
            )}
          </AnimatePresence>
          <div className="grid grid-cols-3 gap-3 max-w-[300px] mx-auto">
            {['1','2','3','4','5','6','7','8','9','','0','delete'].map((key) => {
              if (key === '') return <div key="empty" />;
              return (
                <button key={key} onClick={() => handleKeyPress(key)} disabled={loading}
                  className={`touch-feedback-lg aspect-square rounded-2xl flex items-center justify-center transition-all ${
                    key === 'delete' ? 'bg-[var(--sp-surface-container-low)] text-[var(--sp-on-surface-variant)]' : 'bg-[var(--sp-surface-container-lowest)] text-[var(--sp-on-surface)] border border-[var(--sp-outline-variant)]'
                  } ${loading ? 'opacity-50' : ''}`}>
                  {key === 'delete' ? <span className="ms text-2xl">backspace</span> : <span className="text-2xl font-semibold">{key}</span>}
                </button>
              );
            })}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 3. PaymentSuccessScreen
// ═══════════════════════════════════════════════════════════════════════

export function PaymentSuccessScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const navigationData = useAppStore((s) => s.navigationData);
  const txn = navigationData?.transaction as Transaction | undefined;

  return (
    <motion.div className="flex min-h-dvh flex-col items-center bg-[var(--sp-surface)] px-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="flex-1 flex flex-col items-center justify-center" variants={staggerContainer} initial="hidden" animate="visible">
        {/* Success animation */}
        <motion.div variants={scaleIn} className="relative mb-8">
          <div className="w-24 h-24 rounded-full bg-[var(--sp-success-container)] flex items-center justify-center">
            <svg className="w-12 h-12 text-[var(--sp-success)]" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
              <motion.path
                d="M5 13l4 4L19 7"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
          </div>
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-[var(--sp-success)]/30"
            initial={{ scale: 1, opacity: 1 }}
            animate={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          />
        </motion.div>

        <motion.h1 variants={fadeInUp} custom={1} className="text-2xl font-bold text-[var(--sp-on-surface)]">Payment Successful!</motion.h1>
        <motion.p variants={fadeInUp} custom={2} className="text-[var(--sp-on-surface-variant)] text-sm mt-2 text-center">
          Your transaction has been processed successfully.
        </motion.p>

        {txn && (
          <motion.div variants={fadeInUp} custom={3} className="w-full max-w-sm mt-6 card-premium p-5 space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-[var(--sp-on-surface-muted)]">Amount</span>
              <span className="text-sm font-bold text-[var(--sp-on-surface)]">{formatCurrency(txn.amount, txn.currency)}</span>
            </div>
            <div className="h-px bg-[var(--sp-outline-variant)]" />
            <div className="flex justify-between">
              <span className="text-sm text-[var(--sp-on-surface-muted)]">Ref ID</span>
              <span className="text-xs font-mono text-[var(--sp-on-surface-variant)]">{txn.referenceId}</span>
            </div>
            <div className="h-px bg-[var(--sp-outline-variant)]" />
            <div className="flex justify-between">
              <span className="text-sm text-[var(--sp-on-surface-muted)]">Status</span>
              <span className="text-sm font-semibold text-[var(--sp-success)]">Completed</span>
            </div>
          </motion.div>
        )}
      </div>

      <motion.div variants={fadeInUp} custom={4} className="w-full max-w-sm pb-8 space-y-3" initial="hidden" animate="visible">
        <button onClick={() => setScreen('dashboard')} className="btn-primary w-full">Back to Home</button>
        <button onClick={() => setScreen('history')} className="btn-secondary w-full">View History</button>
      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 4. TopupScreen
// ═══════════════════════════════════════════════════════════════════════

export function TopupScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);
  const wallets = useAppStore((s) => s.wallets);
  const defaultWallet = wallets.find((w) => w.isDefault) || wallets[0];
  const [amount, setAmount] = useState('');
  const [selectedMethod, setSelectedMethod] = useState('va');
  const [loading, setLoading] = useState(false);

  const handleTopup = async () => {
    const numAmount = parseInt(amount.replace(/\D/g, ''), 10);
    if (!numAmount || numAmount < 1000) return;
    if (!defaultWallet) return;
    setLoading(true);
    try {
      await createTransaction({
        userId: useAppStore.getState().currentUser?.uid || '',
        type: 'topup',
        amount: numAmount,
        currency: 'IDR',
        description: 'Top Up via Virtual Account',
        category: 'topup',
        walletId: defaultWallet.id,
        walletType: defaultWallet.type,
        status: 'completed',
        referenceId: generateRefId(),
      });
      setScreen('payment-success', {
        transaction: {
          id: '', userId: '', type: 'topup', amount: numAmount, currency: 'IDR',
          description: 'Top Up', category: 'topup', walletId: defaultWallet.id,
          walletType: defaultWallet.type, status: 'completed', referenceId: generateRefId(),
          createdAt: new Date().toISOString(),
        }
      });
    } catch (e) {
      // error handled silently
    } finally {
      setLoading(false);
    }
  };

  const formattedAmount = amount ? new Intl.NumberFormat('id-ID').format(parseInt(amount.replace(/\D/g, ''), 10) || 0) : '';

  return (
    <motion.div className="flex min-h-dvh flex-col bg-[var(--sp-surface)]" variants={staggerContainer} initial="hidden" animate="visible">
      <motion.header variants={fadeInUp} custom={0} className="flex items-center px-5 pt-5 pb-2">
        <button onClick={goBack} className="touch-feedback w-10 h-10 rounded-xl bg-[var(--sp-surface-container-low)] flex items-center justify-center" aria-label="Back">
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
        <h1 className="flex-1 text-center text-base font-semibold text-[var(--sp-on-surface)]">Top Up</h1>
        <div className="w-10" />
      </motion.header>

      <div className="flex-1 flex flex-col px-6 pt-4 overflow-y-auto no-scrollbar">
        {/* Amount Input */}
        <motion.div variants={fadeInUp} custom={1} className="card-premium p-5 text-center mb-5">
          <p className="text-xs font-medium text-[var(--sp-on-surface-muted)] mb-2">Enter Amount</p>
          <div className="flex items-center justify-center gap-1">
            <span className="text-2xl font-bold text-[var(--sp-on-surface-muted)]">Rp</span>
            <input
              type="text"
              inputMode="numeric"
              value={formattedAmount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
              placeholder="0"
              className="text-4xl font-extrabold text-[var(--sp-on-surface)] bg-transparent text-center outline-none w-full max-w-[260px] placeholder:text-[var(--sp-surface-container-high)]"
            />
          </div>
        </motion.div>

        {/* Quick Amounts */}
        <motion.div variants={fadeInUp} custom={2} className="mb-5">
          <p className="text-xs font-bold text-[var(--sp-on-surface-variant)] uppercase tracking-wider mb-3">Quick Select</p>
          <div className="grid grid-cols-3 gap-2">
            {topupAmounts.map((amt) => (
              <button
                key={amt}
                onClick={() => setAmount(amt.toString())}
                className={`touch-feedback py-3 rounded-xl text-sm font-semibold transition-all ${
                  amount === amt.toString()
                    ? 'bg-[var(--sp-primary)] text-white shadow-premium'
                    : 'bg-[var(--sp-surface-container-low)] text-[var(--sp-on-surface)] border border-[var(--sp-outline-variant)]'
                }`}
              >
                {new Intl.NumberFormat('id-ID').format(amt)}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Payment Method */}
        <motion.div variants={fadeInUp} custom={3}>
          <p className="text-xs font-bold text-[var(--sp-on-surface-variant)] uppercase tracking-wider mb-3">Payment Method</p>
          <div className="space-y-2">
            {[
              { id: 'va', icon: 'account_balance', label: 'Virtual Account', desc: 'BCA, BNI, Mandiri, BRI' },
              { id: 'ewallet', icon: 'account_balance_wallet', label: 'E-Wallet', desc: 'GoPay, OVO, DANA, ShopeePay' },
              { id: 'minimarket', icon: 'store', label: 'Minimarket', desc: 'Alfamart, Indomaret' },
              { id: 'bank', icon: 'credit_card', label: 'Debit Card', desc: 'Visa, Mastercard' },
            ].map((method) => (
              <button
                key={method.id}
                onClick={() => setSelectedMethod(method.id)}
                className={`w-full card-premium p-4 flex items-center gap-3 transition-all ${
                  selectedMethod === method.id ? 'border-[var(--sp-primary)] bg-[var(--sp-primary-container)]/30' : ''
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  selectedMethod === method.id ? 'bg-[var(--sp-primary)]' : 'bg-[var(--sp-surface-container-low)]'
                }`}>
                  <span className={`ms text-xl ${selectedMethod === method.id ? 'text-white' : 'text-[var(--sp-on-surface-variant)]'}`}>{method.icon}</span>
                </div>
                <div className="flex-1 text-left">
                  <p className={`text-sm font-semibold ${selectedMethod === method.id ? 'text-[var(--sp-primary)]' : 'text-[var(--sp-on-surface)]'}`}>{method.label}</p>
                  <p className="text-xs text-[var(--sp-on-surface-muted)]">{method.desc}</p>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                  selectedMethod === method.id ? 'border-[var(--sp-primary)] bg-[var(--sp-primary)]' : 'border-[var(--sp-outline)]'
                }`}>
                  {selectedMethod === method.id && <div className="w-2 h-2 bg-white rounded-full" />}
                </div>
              </button>
            ))}
          </div>
        </motion.div>
      </div>

      <motion.div variants={fadeInUp} custom={4} className="px-5 pb-8 pt-4" initial="hidden" animate="visible">
        <button
          onClick={handleTopup}
          disabled={loading || !parseInt(amount.replace(/\D/g, ''), 10)}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : (
            <>
              <span className="ms text-xl ms-filled">add_circle</span>
              Top Up {amount ? `Rp ${formattedAmount}` : ''}
            </>
          )}
        </button>
      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 5. WithdrawScreen
// ═══════════════════════════════════════════════════════════════════════

export function WithdrawScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);
  const wallets = useAppStore((s) => s.wallets);
  const defaultWallet = wallets.find((w) => w.isDefault) || wallets[0];
  const [amount, setAmount] = useState('');
  const [selectedMethod, setSelectedMethod] = useState(0);
  const [loading, setLoading] = useState(false);

  const handleWithdraw = async () => {
    const numAmount = parseInt(amount.replace(/\D/g, ''), 10);
    if (!numAmount || numAmount < 10000 || !defaultWallet || numAmount > defaultWallet.balance) return;
    setLoading(true);
    try {
      await createTransaction({
        userId: useAppStore.getState().currentUser?.uid || '',
        type: 'withdraw',
        amount: numAmount,
        currency: 'IDR',
        description: `Withdraw via ${withdrawMethods[selectedMethod].label}`,
        category: 'withdraw',
        walletId: defaultWallet.id,
        walletType: defaultWallet.type,
        status: 'completed',
        referenceId: generateRefId(),
      });
      setScreen('payment-success', {
        transaction: {
          id: '', userId: '', type: 'withdraw', amount: numAmount, currency: 'IDR',
          description: 'Withdraw', category: 'withdraw', walletId: defaultWallet.id,
          walletType: defaultWallet.type, status: 'completed', referenceId: generateRefId(),
          createdAt: new Date().toISOString(),
        }
      });
    } catch (e) {
      // handled
    } finally {
      setLoading(false);
    }
  };

  const formattedAmount = amount ? new Intl.NumberFormat('id-ID').format(parseInt(amount.replace(/\D/g, ''), 10) || 0) : '';

  return (
    <motion.div className="flex min-h-dvh flex-col bg-[var(--sp-surface)]" variants={staggerContainer} initial="hidden" animate="visible">
      <motion.header variants={fadeInUp} custom={0} className="flex items-center px-5 pt-5 pb-2">
        <button onClick={goBack} className="touch-feedback w-10 h-10 rounded-xl bg-[var(--sp-surface-container-low)] flex items-center justify-center" aria-label="Back">
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
        <h1 className="flex-1 text-center text-base font-semibold text-[var(--sp-on-surface)]">Withdraw</h1>
        <div className="w-10" />
      </motion.header>

      <div className="flex-1 flex flex-col px-6 pt-4 overflow-y-auto no-scrollbar">
        {/* Balance */}
        <motion.div variants={fadeInUp} custom={1} className="card-premium p-4 flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[var(--sp-primary-container)] flex items-center justify-center">
            <span className="ms text-xl text-[var(--sp-primary)]">account_balance_wallet</span>
          </div>
          <div>
            <p className="text-xs text-[var(--sp-on-surface-muted)]">Available Balance</p>
            <p className="text-lg font-bold text-[var(--sp-on-surface)]">{formatCurrency(defaultWallet?.balance ?? 0, 'IDR')}</p>
          </div>
        </motion.div>

        {/* Amount */}
        <motion.div variants={fadeInUp} custom={2} className="card-premium p-5 text-center mb-5">
          <p className="text-xs font-medium text-[var(--sp-on-surface-muted)] mb-2">Withdraw Amount</p>
          <div className="flex items-center justify-center gap-1">
            <span className="text-2xl font-bold text-[var(--sp-on-surface-muted)]">Rp</span>
            <input
              type="text" inputMode="numeric" value={formattedAmount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
              placeholder="0"
              className="text-4xl font-extrabold text-[var(--sp-on-surface)] bg-transparent text-center outline-none w-full max-w-[260px] placeholder:text-[var(--sp-surface-container-high)]"
            />
          </div>
          {parseInt(amount) > (defaultWallet?.balance ?? 0) && (
            <p className="text-xs text-[var(--sp-error)] mt-2 font-medium">Insufficient balance</p>
          )}
        </motion.div>

        {/* Methods */}
        <motion.div variants={fadeInUp} custom={3}>
          <p className="text-xs font-bold text-[var(--sp-on-surface-variant)] uppercase tracking-wider mb-3">Withdrawal Method</p>
          <div className="space-y-2">
            {withdrawMethods.map((method, idx) => (
              <button key={method.label} onClick={() => setSelectedMethod(idx)}
                className={`w-full card-premium p-4 flex items-center gap-3 transition-all ${selectedMethod === idx ? 'border-[var(--sp-primary)] bg-[var(--sp-primary-container)]/30' : ''}`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${selectedMethod === idx ? 'bg-[var(--sp-primary)]' : 'bg-[var(--sp-surface-container-low)]'}`}>
                  <span className={`ms text-xl ${selectedMethod === idx ? 'text-white' : 'text-[var(--sp-on-surface-variant)]'}`}>{method.icon}</span>
                </div>
                <div className="flex-1 text-left">
                  <p className={`text-sm font-semibold ${selectedMethod === idx ? 'text-[var(--sp-primary)]' : 'text-[var(--sp-on-surface)]'}`}>{method.label}</p>
                  <p className="text-xs text-[var(--sp-on-surface-muted)]">{method.desc}</p>
                </div>
                {method.fee === 0 && <span className="text-xs font-bold text-[var(--sp-success)] bg-[var(--sp-success-container)] px-2 py-1 rounded-lg">FREE</span>}
              </button>
            ))}
          </div>
        </motion.div>
      </div>

      <motion.div variants={fadeInUp} custom={4} className="px-5 pb-8 pt-4" initial="hidden" animate="visible">
        <button onClick={handleWithdraw} disabled={loading || !parseInt(amount) || parseInt(amount) > (defaultWallet?.balance ?? 0)}
          className="btn-primary w-full flex items-center justify-center gap-2">
          {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : (
            <><span className="ms text-xl">currency_exchange</span>Withdraw {amount ? `Rp ${formattedAmount}` : ''}</>
          )}
        </button>
      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 6. TransferScreen
// ═══════════════════════════════════════════════════════════════════════

export function TransferScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);
  const wallets = useAppStore((s) => s.wallets);
  const defaultWallet = wallets.find((w) => w.isDefault) || wallets[0];
  const [step, setStep] = useState<'search' | 'amount'>('search');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserProfile[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const users = await searchUsers(query);
      setResults(users.filter((u) => u.uid !== useAppStore.getState().currentUser?.uid));
    } catch { setResults([]); }
    setSearching(false);
  };

  const handleSelectUser = (user: UserProfile) => {
    setSelectedUser(user);
    setStep('amount');
  };

  const handleTransfer = async () => {
    const numAmount = parseInt(amount.replace(/\D/g, ''), 10);
    if (!numAmount || !selectedUser || !defaultWallet) return;
    setLoading(true);
    try {
      await createTransaction({
        userId: useAppStore.getState().currentUser?.uid || '',
        type: 'transfer_out',
        amount: numAmount,
        currency: 'IDR',
        description: note || `Transfer to ${selectedUser.fullName}`,
        category: 'transfer',
        walletId: defaultWallet.id,
        walletType: defaultWallet.type,
        status: 'completed',
        referenceId: generateRefId(),
        recipientId: selectedUser.uid,
        recipientName: selectedUser.fullName,
      });
      setScreen('payment-success', {
        transaction: {
          id: '', userId: '', type: 'transfer_out', amount: numAmount, currency: 'IDR',
          description: note || 'Transfer', category: 'transfer', walletId: defaultWallet.id,
          walletType: defaultWallet.type, status: 'completed', referenceId: generateRefId(),
          recipientName: selectedUser.fullName, createdAt: new Date().toISOString(),
        }
      });
    } catch { /* handled */ }
    setLoading(false);
  };

  const formattedAmount = amount ? new Intl.NumberFormat('id-ID').format(parseInt(amount.replace(/\D/g, ''), 10) || 0) : '';

  return (
    <motion.div className="flex min-h-dvh flex-col bg-[var(--sp-surface)]" variants={staggerContainer} initial="hidden" animate="visible">
      <motion.header variants={fadeInUp} custom={0} className="flex items-center px-5 pt-5 pb-2">
        <button onClick={step === 'amount' ? () => setStep('search') : goBack} className="touch-feedback w-10 h-10 rounded-xl bg-[var(--sp-surface-container-low)] flex items-center justify-center" aria-label="Back">
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
        <h1 className="flex-1 text-center text-base font-semibold text-[var(--sp-on-surface)]">Transfer</h1>
        <div className="w-10" />
      </motion.header>

      <AnimatePresence mode="wait">
        {step === 'search' ? (
          <motion.div key="search" className="flex-1 flex flex-col px-6 pt-4" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
            {/* Search Bar */}
            <motion.div variants={fadeInUp} custom={1} className="relative mb-5">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 ms text-[var(--sp-on-surface-muted)]">search</span>
              <input
                type="text" value={query} onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Search by name or email..."
                className="input-premium pl-11 pr-24"
              />
              <button onClick={handleSearch} className="absolute right-2 top-1/2 -translate-y-1/2 bg-[var(--sp-primary)] text-white px-4 py-2 rounded-lg text-sm font-semibold touch-feedback">
                Search
              </button>
            </motion.div>

            {/* Results */}
            {searching ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-[var(--sp-primary)]/30 border-t-[var(--sp-primary)] rounded-full animate-spin" />
              </div>
            ) : results.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-bold text-[var(--sp-on-surface-variant)] uppercase tracking-wider mb-2">{results.length} users found</p>
                {results.map((user) => (
                  <button key={user.uid} onClick={() => handleSelectUser(user)}
                    className="w-full card-premium p-4 flex items-center gap-3 hover-lift">
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[var(--sp-primary)] to-[var(--sp-tertiary)] flex items-center justify-center text-white font-bold text-sm">
                      {user.fullName.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-sm font-semibold text-[var(--sp-on-surface)] truncate">{user.fullName}</p>
                      <p className="text-xs text-[var(--sp-on-surface-muted)] truncate">{user.email}</p>
                    </div>
                    <span className="ms text-[var(--sp-on-surface-muted)]">chevron_right</span>
                  </button>
                ))}
              </div>
            ) : query && !searching ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 rounded-full bg-[var(--sp-surface-container-low)] flex items-center justify-center mb-3">
                  <span className="ms text-3xl text-[var(--sp-on-surface-muted)]">person_search</span>
                </div>
                <p className="text-sm font-semibold text-[var(--sp-on-surface)]">No users found</p>
                <p className="text-xs text-[var(--sp-on-surface-muted)] mt-1">Try a different name or email</p>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 rounded-full bg-[var(--sp-surface-container-low)] flex items-center justify-center mb-3">
                  <span className="ms text-3xl text-[var(--sp-on-surface-muted)]">send</span>
                </div>
                <p className="text-sm font-semibold text-[var(--sp-on-surface)]">Send Money Instantly</p>
                <p className="text-xs text-[var(--sp-on-surface-muted)] mt-1 max-w-[240px]">Search for a SigmaPay user by name or email address</p>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div key="amount" className="flex-1 flex flex-col px-6 pt-4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            {/* Selected User */}
            <motion.div variants={fadeInUp} custom={1} className="card-premium p-4 flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[var(--sp-primary)] to-[var(--sp-tertiary)] flex items-center justify-center text-white font-bold">
                {selectedUser?.fullName.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-[var(--sp-on-surface)] truncate">{selectedUser?.fullName}</p>
                <p className="text-xs text-[var(--sp-on-surface-muted)] truncate">{selectedUser?.email}</p>
              </div>
              <button onClick={() => setStep('search')} className="text-xs text-[var(--sp-primary)] font-semibold">Change</button>
            </motion.div>

            {/* Amount */}
            <motion.div variants={fadeInUp} custom={2} className="card-premium p-5 text-center mb-5">
              <p className="text-xs font-medium text-[var(--sp-on-surface-muted)] mb-2">Transfer Amount</p>
              <div className="flex items-center justify-center gap-1">
                <span className="text-2xl font-bold text-[var(--sp-on-surface-muted)]">Rp</span>
                <input type="text" inputMode="numeric" value={formattedAmount}
                  onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                  placeholder="0"
                  className="text-4xl font-extrabold text-[var(--sp-on-surface)] bg-transparent text-center outline-none w-full max-w-[260px] placeholder:text-[var(--sp-surface-container-high)]" />
              </div>
              {parseInt(amount) > (defaultWallet?.balance ?? 0) && (
                <p className="text-xs text-[var(--sp-error)] mt-2 font-medium">Insufficient balance</p>
              )}
            </motion.div>

            {/* Note */}
            <motion.div variants={fadeInUp} custom={3} className="mb-5">
              <label className="block text-xs font-bold text-[var(--sp-on-surface-variant)] uppercase tracking-wider mb-2">Note (optional)</label>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="What's this for?" rows={3} className="input-premium resize-none" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {step === 'amount' && (
        <motion.div variants={fadeInUp} custom={4} className="px-5 pb-8 pt-4" initial="hidden" animate="visible">
          <button onClick={handleTransfer} disabled={loading || !parseInt(amount) || parseInt(amount) > (defaultWallet?.balance ?? 0)}
            className="btn-primary w-full flex items-center justify-center gap-2">
            {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : (
              <><span className="ms text-xl">send</span>Transfer {amount ? `Rp ${formattedAmount}` : ''}</>
            )}
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 7. HistoryScreen
// ═══════════════════════════════════════════════════════════════════════

export function HistoryScreen() {
  const { transactions, setScreen } = useAppStore();
  const [filter, setFilter] = useState<'all' | 'in' | 'out'>('all');
  const [searchQ, setSearchQ] = useState('');

  const filtered = useMemo(() => {
    let list = transactions;
    if (filter === 'in') list = list.filter((t) => ['transfer_in', 'topup', 'reward'].includes(t.type));
    if (filter === 'out') list = list.filter((t) => !['transfer_in', 'topup', 'reward'].includes(t.type));
    if (searchQ) list = list.filter((t) => t.description.toLowerCase().includes(searchQ.toLowerCase()) || (t.merchantName || '').toLowerCase().includes(searchQ.toLowerCase()));
    return list;
  }, [transactions, filter, searchQ]);

  // Group by date
  const grouped = useMemo(() => {
    const groups: { date: string; items: Transaction[] }[] = [];
    let currentDate = '';
    filtered.forEach((txn) => {
      const d = new Date(txn.createdAt).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
      if (d !== currentDate) {
        currentDate = d;
        groups.push({ date: d, items: [] });
      }
      groups[groups.length - 1].items.push(txn);
    });
    return groups;
  }, [filtered]);

  return (
    <motion.div className="min-h-dvh bg-[var(--sp-surface)] pb-24" variants={staggerContainer} initial="hidden" animate="visible">
      {/* Header */}
      <motion.header variants={fadeInUp} custom={0} className="sticky top-0 z-40 glass-strong px-5 py-4">
        <div className="max-w-lg mx-auto">
          <h1 className="text-xl font-bold text-[var(--sp-on-surface)] mb-3">Transaction History</h1>
          {/* Search */}
          <div className="relative mb-3">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 ms text-[var(--sp-on-surface-muted)] text-xl">search</span>
            <input type="text" value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder="Search transactions..."
              className="input-premium pl-10 py-2.5 text-sm rounded-xl" />
          </div>
          {/* Filter tabs */}
          <div className="flex gap-2">
            {(['all', 'in', 'out'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                  filter === f
                    ? 'bg-[var(--sp-primary)] text-white shadow-medium'
                    : 'bg-[var(--sp-surface-container-low)] text-[var(--sp-on-surface-variant)]'
                }`}>
                {f === 'all' ? 'All' : f === 'in' ? 'Income' : 'Expense'}
              </button>
            ))}
          </div>
        </div>
      </motion.header>

      <div className="px-5 max-w-lg mx-auto">
        {grouped.length === 0 ? (
          <motion.div variants={fadeInUp} custom={1} className="flex flex-col items-center text-center py-16">
            <div className="w-16 h-16 rounded-full bg-[var(--sp-surface-container-low)] flex items-center justify-center mb-3">
              <span className="ms text-3xl text-[var(--sp-on-surface-muted)]">receipt_long</span>
            </div>
            <p className="text-base font-semibold text-[var(--sp-on-surface)]">No Transactions</p>
            <p className="text-sm text-[var(--sp-on-surface-muted)] mt-1 max-w-[260px]">
              {searchQ ? 'No transactions match your search' : 'Your transaction history will appear here'}
            </p>
          </motion.div>
        ) : (
          <div className="space-y-5 mt-4">
            {grouped.map((group) => (
              <motion.div key={group.date} variants={fadeInUp} custom={1}>
                <p className="text-xs font-bold text-[var(--sp-on-surface-muted)] uppercase tracking-wider mb-2">{group.date}</p>
                <div className="space-y-1.5">
                  {group.items.map((txn) => {
                    const { icon, bg, color } = getTransactionIcon(txn.type);
                    const isCredit = ['transfer_in', 'topup', 'reward'].includes(txn.type);
                    return (
                      <motion.button key={txn.id} onClick={() => setScreen('payment-confirmation', { transaction: txn })}
                        className="w-full card-premium p-3.5 flex items-center gap-3 text-left hover-lift" whileTap={{ scale: 0.98 }}>
                        <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
                          <span className={`ms text-lg ${color}`}>{icon}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[var(--sp-on-surface)] truncate">{txn.merchantName || txn.description}</p>
                          <p className="text-[11px] text-[var(--sp-on-surface-muted)] mt-0.5">{txn.category} · {relativeTime(txn.createdAt)}</p>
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
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}