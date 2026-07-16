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

// ============================================================
// 1. QrisScannerScreen
// ============================================================

export function QrisScannerScreen() {
  const [flashOn, setFlashOn] = useState(false);
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative flex flex-col h-full bg-black"
    >
      {/* Header */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-4 pb-2">
        <button
          onClick={goBack}
          className="touch-feedback w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"
          aria-label="Go back"
        >
          <span className="ms text-white">arrow_back</span>
        </button>
        <span className="text-white font-semibold text-base tracking-wide">Scan QRIS</span>
        <button
          onClick={goBack}
          className="touch-feedback w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"
          aria-label="Close scanner"
        >
          <span className="ms text-white">close</span>
        </button>
      </div>

      {/* Camera placeholder */}
      <div className="flex-1 relative flex items-center justify-center bg-black/90">
        {/* Simulated camera grain effect */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[length:4px_4px]" />

        {/* Viewfinder container */}
        <div className="relative" style={{ width: 280, height: 280 }}>
          {/* Corner brackets */}
          {/* Top-left */}
          <div className="absolute top-0 left-0 w-8 h-8 border-t-[3px] border-l-[3px] border-white rounded-tl-lg" />
          {/* Top-right */}
          <div className="absolute top-0 right-0 w-8 h-8 border-t-[3px] border-r-[3px] border-white rounded-tr-lg" />
          {/* Bottom-left */}
          <div className="absolute bottom-0 left-0 w-8 h-8 border-b-[3px] border-l-[3px] border-white rounded-bl-lg" />
          {/* Bottom-right */}
          <div className="absolute bottom-0 right-0 w-8 h-8 border-b-[3px] border-r-[3px] border-white rounded-br-lg" />

          {/* Scanning line */}
          <div className="absolute left-2 right-2 h-[2px] scanning-line">
            <div className="w-full h-full qris-gradient rounded-full shadow-[0_0_12px_rgba(0,64,223,0.6)]" />
          </div>

          {/* Subtle crosshair in center */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 opacity-20">
            <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-white" />
            <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-white" />
          </div>
        </div>

        {/* Corner dim overlays */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Top bar */}
          <div className="absolute top-0 left-0 right-0 h-[calc(50%-140px-16px)] bg-gradient-to-b from-black/70 to-transparent" />
          {/* Bottom bar */}
          <div className="absolute bottom-0 left-0 right-0 h-[calc(50%-140px-16px)] bg-gradient-to-t from-black/70 to-transparent" />
          {/* Left bar */}
          <div className="absolute top-[calc(50%-140px)] left-0 bottom-[calc(50%-140px)] w-[calc(50%-140px)] bg-black/50" />
          {/* Right bar */}
          <div className="absolute top-[calc(50%-140px)] right-0 bottom-[calc(50%-140px)] w-[calc(50%-140px)] bg-black/50" />
        </div>
      </div>

      {/* Bottom controls */}
      <div className="relative z-10 px-6 pb-4 pt-6 space-y-4">
        {/* Control buttons */}
        <div className="flex items-center justify-center gap-8">
          <button
            onClick={() => setFlashOn(!flashOn)}
            className="touch-feedback flex flex-col items-center gap-1.5"
            aria-label="Toggle flashlight"
          >
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors ${
              flashOn ? 'bg-yellow-400/20' : 'bg-white/10'
            }`}>
              <span className={`ms ${flashOn ? 'text-yellow-400 ms-filled' : 'text-white'}`}>
                {flashOn ? 'flashlight_on' : 'flashlight_off'}
              </span>
            </div>
            <span className="text-white/60 text-xs font-medium">Flash</span>
          </button>

          <button
            className="touch-feedback flex flex-col items-center gap-1.5"
            aria-label="Upload QR image"
          >
            <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center">
              <span className="ms text-white">photo_library</span>
            </div>
            <span className="text-white/60 text-xs font-medium">Upload</span>
          </button>

          <button
            onClick={() => setScreen('payments')}
            className="touch-feedback flex flex-col items-center gap-1.5"
            aria-label="My QR code"
          >
            <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center">
              <span className="ms text-white">qr_code_2</span>
            </div>
            <span className="text-white/60 text-xs font-medium">My QR</span>
          </button>
        </div>

        {/* Bottom hint glass card */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="rounded-2xl p-4 glass-card bg-white/10 backdrop-blur-xl border border-white/15"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl qris-gradient flex items-center justify-center shrink-0">
              <span className="ms-filled text-white text-[20px]">bolt</span>
            </div>
            <div>
              <p className="text-white font-semibold text-sm">Fast &amp; Secure</p>
              <p className="text-white/50 text-xs mt-0.5">Scan any QRIS code to pay instantly</p>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ============================================================
// 2. PaymentConfirmationScreen
// ============================================================

export function PaymentConfirmationScreen() {
  const { goBack, setScreen, navigationData, wallets, currentUser } = useAppStore();
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null);

  const merchantData = navigationData as {
    merchantName?: string;
    merchantLocation?: string;
    transactionId?: string;
    type?: string;
  } | undefined;

  const defaultWallet = useMemo(() => {
    if (selectedWalletId) return wallets.find((w) => w.id === selectedWalletId);
    return wallets.find((w) => w.isDefault) || wallets[0] || null;
  }, [wallets, selectedWalletId]);

  const activeWalletId = selectedWalletId || defaultWallet?.id || '';

  const numericAmount = parseFloat(amount) || 0;
  const fee = numericAmount > 0 ? 0 : 0;
  const total = numericAmount + fee;

  const handlePayNow = useCallback(async () => {
    if (numericAmount <= 0 || !currentUser || !defaultWallet) return;

    setIsLoading(true);
    try {
      const txn = await createTransaction({
        userId: currentUser.uid,
        type: 'qris',
        amount: numericAmount,
        currency: defaultWallet.currency,
        description: `Payment to ${merchantData?.merchantName || 'Merchant'}`,
        merchantName: merchantData?.merchantName || 'Merchant',
        category: 'payment',
        walletId: defaultWallet.id,
        walletType: defaultWallet.type,
        status: 'completed',
        referenceId: generateRefId(),
      });

      setScreen('payment-success', {
        transaction: txn,
        remainingBalance: defaultWallet.balance - numericAmount,
      });
    } catch {
      setIsLoading(false);
    }
  }, [numericAmount, currentUser, defaultWallet, merchantData, setScreen]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col h-full bg-[var(--sp-surface)]"
    >
      {/* Header */}
      <header className="flex items-center gap-3 px-4 pt-4 pb-2">
        <button
          onClick={goBack}
          className="touch-feedback w-10 h-10 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center"
          aria-label="Go back"
        >
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
        <span className="font-bold text-lg text-[var(--sp-on-surface)] tracking-tight">SigmaPay</span>
      </header>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-28">
        {/* Merchant info */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col items-center pt-6 pb-8"
        >
          <div className="w-16 h-16 rounded-2xl bg-[var(--sp-surface-container)] flex items-center justify-center mb-4 standard-shadow">
            <span className="ms-filled text-[var(--sp-primary)] text-[32px]">storefront</span>
          </div>
          <h2 className="font-bold text-xl text-[var(--sp-on-surface)]">
            {merchantData?.merchantName || 'Merchant Store'}
          </h2>
          <div className="flex items-center gap-1.5 mt-1.5 text-[var(--sp-on-surface-variant)]">
            <span className="ms text-sm">location_on</span>
            <span className="text-sm">
              {merchantData?.merchantLocation || 'Jakarta, Indonesia'}
            </span>
          </div>
          <span className="text-xs text-[var(--sp-outline)] mt-1.5 font-mono">
            ID: {merchantData?.transactionId || generateRefId()}
          </span>
        </motion.div>

        {/* Amount entry */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-[var(--sp-surface-container-lowest)] rounded-2xl p-5 standard-shadow mb-4"
        >
          <label className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-3 block">
            Enter Amount
          </label>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-[var(--sp-on-surface)]">
              {defaultWallet?.currency === 'IDR' ? 'Rp' : '$'}
            </span>
            <input
              type="number"
              inputMode="decimal"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="flex-1 text-3xl font-bold text-[var(--sp-on-surface)] bg-transparent outline-none placeholder:text-[var(--sp-outline-variant)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>

          {/* Fee + QRIS Verified */}
          <div className="flex items-center justify-between mt-4 pt-3 border-t border-[var(--sp-outline-variant)]">
            <span className="text-sm text-[var(--sp-on-surface-variant)]">Transaction Fee</span>
            <span className="text-sm font-semibold text-[var(--sp-secondary)]">Free</span>
          </div>
          <div className="flex items-center justify-center mt-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200">
              <span className="ms-filled text-emerald-600 text-sm">verified</span>
              <span className="text-xs font-semibold text-emerald-700">QRIS Verified</span>
            </div>
          </div>
        </motion.div>

        {/* Payment method selector */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card rounded-2xl p-4 standard-shadow mb-4"
        >
          <label className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-3 block">
            Payment Method
          </label>
          <div className="space-y-2">
            {wallets.map((wallet) => (
              <button
                key={wallet.id}
                onClick={() => setSelectedWalletId(wallet.id)}
                className={`touch-feedback w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
                  activeWalletId === wallet.id
                    ? 'bg-[var(--sp-primary)]/10 border-2 border-[var(--sp-primary)]'
                    : 'bg-[var(--sp-surface-container-low)] border-2 border-transparent'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  activeWalletId === wallet.id
                    ? 'qris-gradient'
                    : 'bg-[var(--sp-surface-container)]'
                }`}>
                  <span className={`ms-filled text-lg ${
                    activeWalletId === wallet.id ? 'text-white' : 'text-[var(--sp-on-surface-variant)]'
                  }`}>
                    {wallet.type === 'idr' ? 'account_balance_wallet' : 
                     wallet.type === 'usd' ? 'currency_exchange' : 'savings'}
                  </span>
                </div>
                <div className="flex-1 text-left">
                  <p className="font-semibold text-sm text-[var(--sp-on-surface)]">{wallet.name}</p>
                  <p className="text-xs text-[var(--sp-on-surface-variant)]">{wallet.currency}</p>
                </div>
                <span className="font-bold text-sm text-[var(--sp-on-surface)]">
                  {formatCurrency(wallet.balance, wallet.currency)}
                </span>
              </button>
            ))}
          </div>
        </motion.div>

        {/* Security badge */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex items-center justify-center gap-2 py-2"
        >
          <span className="ms text-[var(--sp-outline)] text-lg">lock</span>
          <span className="text-xs text-[var(--sp-outline)]">
            Secured by 256-bit SSL encryption
          </span>
        </motion.div>
      </div>

      {/* Fixed bottom button */}
      <div className="fixed bottom-0 left-0 right-0 p-4 pb-6 bg-gradient-to-t from-[var(--sp-surface)] via-[var(--sp-surface)] to-transparent">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handlePayNow}
          disabled={numericAmount <= 0 || isLoading}
          className="touch-feedback w-full qris-gradient rounded-2xl py-4 px-6 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <span className="text-white font-bold text-base">Pay Now</span>
              <span className="ms-filled text-white">arrow_forward</span>
            </>
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}

// ============================================================
// 3. PaymentSuccessScreen
// ============================================================

export function PaymentSuccessScreen() {
  const { navigationData, setScreen, currentUser } = useAppStore();

  const data = navigationData as {
    transaction?: Transaction;
    remainingBalance?: number;
  } | undefined;

  const txn = data?.transaction;
  const remainingBalance = data?.remainingBalance ?? 0;

  const formattedDate = txn
    ? new Date(txn.createdAt).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    : '-';
  const formattedTime = txn
    ? new Date(txn.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    : '-';

  const handleShareReceipt = () => {
    if (navigator.share && txn) {
      navigator.share({
        title: 'SigmaPay Receipt',
        text: `Payment of ${formatCurrency(txn.amount, txn.currency)} to ${txn.merchantName || 'Merchant'} was successful. Ref: ${txn.referenceId}`,
      }).catch(() => {});
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full bg-[var(--sp-surface)]"
    >
      {/* Confetti canvas overlay */}
      <div className="confetti-canvas" />

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-6">
        {/* Success checkmark */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
          className="flex flex-col items-center pt-12 pb-6"
        >
          <div className="relative w-24 h-24">
            {/* Background circle */}
            <div className="absolute inset-0 rounded-full bg-emerald-100" />
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 150 }}
              className="absolute inset-0 rounded-full bg-emerald-500 flex items-center justify-center"
            >
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                <motion.path
                  d="M12 24L20 32L36 16"
                  stroke="white"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-draw"
                />
              </svg>
            </motion.div>
          </div>
        </motion.div>

        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-center mb-6"
        >
          <h1 className="font-bold text-2xl text-[var(--sp-on-surface)]">Payment Successful</h1>
          <p className="text-sm text-[var(--sp-on-surface-variant)] mt-1">
            Your transaction has been processed
          </p>
        </motion.div>

        {/* Amount card - glassmorphism */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card rounded-2xl p-5 mb-3 premium-shadow text-center"
        >
          <p className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-2">
            Total Paid
          </p>
          <p className="text-3xl font-extrabold text-[var(--sp-primary)]">
            {txn ? formatCurrency(txn.amount, txn.currency) : '-'}
          </p>
          <div className="flex items-center justify-center gap-1.5 mt-2">
            <span className="ms-filled text-emerald-600 text-sm">verified</span>
            <span className="text-xs font-medium text-emerald-600">QRIS Verified</span>
          </div>
        </motion.div>

        {/* Receipt tear */}
        <div className="receipt-tear" />

        {/* Receipt details */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-[var(--sp-surface-container-lowest)] rounded-2xl p-5 standard-shadow mt-3 mb-6"
        >
          <h3 className="font-bold text-sm text-[var(--sp-on-surface)] mb-4 flex items-center gap-2">
            <span className="ms text-[var(--sp-primary)]">receipt_long</span>
            Receipt Details
          </h3>

          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--sp-on-surface-variant)]">Merchant</span>
              <span className="text-sm font-semibold text-[var(--sp-on-surface)]">
                {txn?.merchantName || 'Merchant'}
              </span>
            </div>
            <div className="h-[1px] bg-[var(--sp-outline-variant)]" />
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--sp-on-surface-variant)]">Date</span>
              <span className="text-sm font-medium text-[var(--sp-on-surface)]">{formattedDate}</span>
            </div>
            <div className="h-[1px] bg-[var(--sp-outline-variant)]" />
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--sp-on-surface-variant)]">Time</span>
              <span className="text-sm font-medium text-[var(--sp-on-surface)]">{formattedTime}</span>
            </div>
            <div className="h-[1px] bg-[var(--sp-outline-variant)]" />
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--sp-on-surface-variant)]">Transaction ID</span>
              <span className="text-sm font-mono font-semibold text-[var(--sp-on-surface)]">
                {txn?.referenceId || '-'}
              </span>
            </div>
            <div className="h-[1px] bg-[var(--sp-outline-variant)]" />
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--sp-on-surface-variant)]">Remaining Balance</span>
              <span className="text-sm font-bold text-[var(--sp-primary)]">
                {txn ? formatCurrency(remainingBalance, txn.currency) : '-'}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="space-y-3"
        >
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleShareReceipt}
            className="touch-feedback w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-[var(--sp-surface-container)] standard-shadow"
          >
            <span className="ms text-[var(--sp-primary)]">share</span>
            <span className="font-semibold text-sm text-[var(--sp-primary)]">Share Receipt</span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setScreen('dashboard')}
            className="touch-feedback w-full qris-gradient flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl premium-shadow"
          >
            <span className="ms-filled text-white">home</span>
            <span className="font-semibold text-sm text-white">Back to Home</span>
          </motion.button>
        </motion.div>

        {/* Security badge */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="flex items-center justify-center gap-2 py-4 mt-2"
        >
          <span className="ms text-[var(--sp-outline)] text-base">lock</span>
          <span className="text-xs text-[var(--sp-outline)]">
            End-to-end encrypted transaction
          </span>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ============================================================
// 4. TopupScreen
// ============================================================

const QUICK_AMOUNTS = [50000, 100000, 200000, 500000, 1000000];

export function TopupScreen() {
  const { goBack, wallets, currentUser, setScreen } = useAppStore();
  const [selectedWalletId, setSelectedWalletId] = useState<string>('');
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'bank' | 'card' | 'ewallet'>('bank');
  const [isLoading, setIsLoading] = useState(false);

  const selectedWallet = wallets.find((w) => w.id === selectedWalletId) || null;
  const activeAmount = selectedAmount ?? (parseFloat(customAmount) || 0);

  const handleTopup = useCallback(async () => {
    if (activeAmount <= 0 || !currentUser || !selectedWallet) return;

    setIsLoading(true);
    try {
      await createTransaction({
        userId: currentUser.uid,
        type: 'topup',
        amount: activeAmount,
        currency: selectedWallet.currency,
        description: `Top up ${selectedWallet.name}`,
        category: 'topup',
        walletId: selectedWallet.id,
        walletType: selectedWallet.type,
        status: 'completed',
        referenceId: generateRefId(),
      });

      setScreen('payment-success', {
        transaction: {
          id: '',
          userId: currentUser.uid,
          type: 'topup',
          amount: activeAmount,
          currency: selectedWallet.currency,
          description: `Top up ${selectedWallet.name}`,
          category: 'topup',
          walletId: selectedWallet.id,
          walletType: selectedWallet.type,
          status: 'completed',
          referenceId: generateRefId(),
          createdAt: new Date().toISOString(),
        },
        remainingBalance: selectedWallet.balance + activeAmount,
      });
    } catch {
      setIsLoading(false);
    }
  }, [activeAmount, currentUser, selectedWallet, setScreen]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col h-full bg-[var(--sp-surface)]"
    >
      {/* Header */}
      <header className="flex items-center gap-3 px-4 pt-4 pb-3">
        <button
          onClick={goBack}
          className="touch-feedback w-10 h-10 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center"
          aria-label="Go back"
        >
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
        <h1 className="font-bold text-lg text-[var(--sp-on-surface)]">Top Up</h1>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-28">
        {/* Select wallet */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-5"
        >
          <label className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-2.5 block">
            Select Wallet
          </label>
          <div className="space-y-2">
            {wallets.map((wallet) => (
              <button
                key={wallet.id}
                onClick={() => {
                  setSelectedWalletId(wallet.id);
                  setSelectedAmount(null);
                  setCustomAmount('');
                }}
                className={`touch-feedback w-full flex items-center gap-3 p-3.5 rounded-xl transition-all ${
                  selectedWalletId === wallet.id
                    ? 'bg-[var(--sp-primary)]/10 border-2 border-[var(--sp-primary)]'
                    : 'bg-[var(--sp-surface-container-lowest)] border-2 border-transparent standard-shadow'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  selectedWalletId === wallet.id
                    ? 'qris-gradient'
                    : 'bg-[var(--sp-surface-container)]'
                }`}>
                  <span className={`ms-filled text-lg ${
                    selectedWalletId === wallet.id ? 'text-white' : 'text-[var(--sp-on-surface-variant)]'
                  }`}>
                    {wallet.type === 'idr' ? 'account_balance_wallet' : 
                     wallet.type === 'usd' ? 'currency_exchange' :
                     wallet.type === 'savings' ? 'savings' : 'account_balance'}
                  </span>
                </div>
                <div className="flex-1 text-left">
                  <p className="font-semibold text-sm text-[var(--sp-on-surface)]">{wallet.name}</p>
                  <p className="text-xs text-[var(--sp-on-surface-variant)]">{wallet.currency} Wallet</p>
                </div>
                <span className="text-sm font-medium text-[var(--sp-on-surface-variant)]">
                  {formatCurrency(wallet.balance, wallet.currency)}
                </span>
              </button>
            ))}
          </div>
        </motion.div>

        {/* Quick amount buttons */}
        {selectedWallet && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-5"
          >
            <label className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-2.5 block">
              Quick Amount
            </label>
            <div className="grid grid-cols-3 gap-2">
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  onClick={() => {
                    setSelectedAmount(amt);
                    setCustomAmount('');
                  }}
                  className={`touch-feedback py-3 px-3 rounded-xl text-sm font-semibold transition-all ${
                    selectedAmount === amt
                      ? 'qris-gradient text-white premium-shadow'
                      : 'bg-[var(--sp-surface-container-lowest)] text-[var(--sp-on-surface)] standard-shadow border border-[var(--sp-outline-variant)]'
                  }`}
                >
                  {amt >= 1000000
                    ? `${amt / 1000000}M`
                    : `${amt / 1000}k`}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Custom amount */}
        {selectedWallet && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mb-5"
          >
            <label className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-2.5 block">
              Custom Amount
            </label>
            <div className="bg-[var(--sp-surface-container-lowest)] rounded-xl p-4 standard-shadow">
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold text-[var(--sp-on-surface-variant)]">Rp</span>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="Enter amount"
                  value={customAmount}
                  onChange={(e) => {
                    setCustomAmount(e.target.value);
                    setSelectedAmount(null);
                  }}
                  className="flex-1 text-xl font-bold text-[var(--sp-on-surface)] bg-transparent outline-none placeholder:text-[var(--sp-outline-variant)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>
            </div>
          </motion.div>
        )}

        {/* Payment method */}
        {selectedWallet && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <label className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-2.5 block">
              Payment Method
            </label>
            <div className="space-y-2">
              {([
                { key: 'bank' as const, icon: 'account_balance', label: 'Bank Transfer', desc: 'Virtual Account' },
                { key: 'card' as const, icon: 'credit_card', label: 'Debit / Credit Card', desc: 'Visa, Mastercard' },
                { key: 'ewallet' as const, icon: 'wallet', label: 'E-Wallet', desc: 'GoPay, OVO, Dana' },
              ]).map((method) => (
                <button
                  key={method.key}
                  onClick={() => setPaymentMethod(method.key)}
                  className={`touch-feedback w-full flex items-center gap-3 p-3.5 rounded-xl transition-all ${
                    paymentMethod === method.key
                      ? 'bg-[var(--sp-primary)]/10 border-2 border-[var(--sp-primary)]'
                      : 'bg-[var(--sp-surface-container-lowest)] border-2 border-transparent standard-shadow'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    paymentMethod === method.key
                      ? 'qris-gradient'
                      : 'bg-[var(--sp-surface-container)]'
                  }`}>
                    <span className={`ms text-lg ${
                      paymentMethod === method.key ? 'text-white' : 'text-[var(--sp-on-surface-variant)]'
                    }`}>
                      {method.icon}
                    </span>
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-sm text-[var(--sp-on-surface)]">{method.label}</p>
                    <p className="text-xs text-[var(--sp-on-surface-variant)]">{method.desc}</p>
                  </div>
                  <div className="ml-auto">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                      paymentMethod === method.key
                        ? 'border-[var(--sp-primary)] bg-[var(--sp-primary)]'
                        : 'border-[var(--sp-outline-variant)]'
                    }`}>
                      {paymentMethod === method.key && (
                        <span className="ms text-white text-xs">check</span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* Fixed bottom button */}
      {selectedWallet && (
        <div className="fixed bottom-0 left-0 right-0 p-4 pb-6 bg-gradient-to-t from-[var(--sp-surface)] via-[var(--sp-surface)] to-transparent">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleTopup}
            disabled={activeAmount <= 0 || isLoading}
            className="touch-feedback w-full qris-gradient rounded-2xl py-4 px-6 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span className="ms-filled text-white">add</span>
                <span className="text-white font-bold text-base">
                  Top Up {activeAmount > 0 ? formatCurrency(activeAmount, selectedWallet.currency) : 'Now'}
                </span>
              </>
            )}
          </motion.button>
        </div>
      )}
    </motion.div>
  );
}

// ============================================================
// 5. WithdrawScreen
// ============================================================

export function WithdrawScreen() {
  const { goBack, wallets, currentUser, setScreen } = useAppStore();
  const [selectedWalletId, setSelectedWalletId] = useState<string>('');
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const selectedWallet = wallets.find((w) => w.id === selectedWalletId) || null;
  const numericAmount = parseFloat(amount) || 0;
  const hasBankAccount = true; // Simulated

  const handleWithdraw = useCallback(async () => {
    if (numericAmount <= 0 || !currentUser || !selectedWallet) return;
    if (numericAmount > selectedWallet.balance) return;

    setIsLoading(true);
    try {
      const txn = await createTransaction({
        userId: currentUser.uid,
        type: 'withdraw',
        amount: numericAmount,
        currency: selectedWallet.currency,
        description: 'Withdrawal to bank account',
        category: 'withdraw',
        walletId: selectedWallet.id,
        walletType: selectedWallet.type,
        status: 'completed',
        referenceId: generateRefId(),
      });

      setScreen('payment-success', {
        transaction: txn,
        remainingBalance: selectedWallet.balance - numericAmount,
      });
    } catch {
      setIsLoading(false);
    }
  }, [numericAmount, currentUser, selectedWallet, setScreen]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col h-full bg-[var(--sp-surface)]"
    >
      {/* Header */}
      <header className="flex items-center gap-3 px-4 pt-4 pb-3">
        <button
          onClick={goBack}
          className="touch-feedback w-10 h-10 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center"
          aria-label="Go back"
        >
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
        <h1 className="font-bold text-lg text-[var(--sp-on-surface)]">Withdraw</h1>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-28">
        {/* Select source wallet */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-5"
        >
          <label className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-2.5 block">
            Source Wallet
          </label>
          <div className="space-y-2">
            {wallets.map((wallet) => (
              <button
                key={wallet.id}
                onClick={() => {
                  setSelectedWalletId(wallet.id);
                  setAmount('');
                }}
                className={`touch-feedback w-full flex items-center gap-3 p-3.5 rounded-xl transition-all ${
                  selectedWalletId === wallet.id
                    ? 'bg-[var(--sp-primary)]/10 border-2 border-[var(--sp-primary)]'
                    : 'bg-[var(--sp-surface-container-lowest)] border-2 border-transparent standard-shadow'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  selectedWalletId === wallet.id
                    ? 'qris-gradient'
                    : 'bg-[var(--sp-surface-container)]'
                }`}>
                  <span className={`ms-filled text-lg ${
                    selectedWalletId === wallet.id ? 'text-white' : 'text-[var(--sp-on-surface-variant)]'
                  }`}>
                    {wallet.type === 'idr' ? 'account_balance_wallet' : 
                     wallet.type === 'usd' ? 'currency_exchange' : 'savings'}
                  </span>
                </div>
                <div className="flex-1 text-left">
                  <p className="font-semibold text-sm text-[var(--sp-on-surface)]">{wallet.name}</p>
                  <p className="text-xs text-[var(--sp-on-surface-variant)]">{wallet.currency} Wallet</p>
                </div>
                <span className="text-sm font-bold text-[var(--sp-on-surface)]">
                  {formatCurrency(wallet.balance, wallet.currency)}
                </span>
              </button>
            ))}
          </div>
        </motion.div>

        {/* Bank account */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-5"
        >
          <label className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-2.5 block">
            Bank Account
          </label>
          {hasBankAccount ? (
            <div className="bg-[var(--sp-surface-container-lowest)] rounded-xl p-4 standard-shadow">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                  <span className="ms text-blue-600 text-2xl">account_balance</span>
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm text-[var(--sp-on-surface)]">BCA - ****4521</p>
                  <p className="text-xs text-[var(--sp-on-surface-variant)] mt-0.5">John Doe</p>
                </div>
                <button className="touch-feedback text-xs font-semibold text-[var(--sp-primary)] px-3 py-1.5 rounded-lg bg-[var(--sp-primary)]/10">
                  Change
                </button>
              </div>
            </div>
          ) : (
            <button className="touch-feedback w-full bg-[var(--sp-surface-container-lowest)] rounded-xl p-4 standard-shadow flex items-center justify-center gap-2">
              <span className="ms text-[var(--sp-primary)]">add</span>
              <span className="font-semibold text-sm text-[var(--sp-primary)]">Add Bank Account</span>
            </button>
          )}
        </motion.div>

        {/* Amount input */}
        {selectedWallet && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mb-5"
          >
            <label className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-2.5 block">
              Amount
            </label>
            <div className="bg-[var(--sp-surface-container-lowest)] rounded-xl p-4 standard-shadow">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl font-bold text-[var(--sp-on-surface-variant)]">
                  {selectedWallet.currency === 'IDR' ? 'Rp' : '$'}
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="flex-1 text-2xl font-bold text-[var(--sp-on-surface)] bg-transparent outline-none placeholder:text-[var(--sp-outline-variant)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--sp-outline-variant)]">
                <span className="text-xs text-[var(--sp-on-surface-variant)]">Available Balance</span>
                <span className="text-sm font-bold text-[var(--sp-primary)]">
                  {formatCurrency(selectedWallet.balance, selectedWallet.currency)}
                </span>
              </div>
              {numericAmount > selectedWallet.balance && (
                <p className="text-xs text-[var(--sp-error)] mt-2 font-medium">
                  Amount exceeds available balance
                </p>
              )}
            </div>
            {/* Quick buttons */}
            <div className="flex gap-2 mt-3">
              {[25, 50, 75, 100].map((pct) => (
                <button
                  key={pct}
                  onClick={() => setAmount(String(Math.floor(selectedWallet.balance * pct / 100)))}
                  className="touch-feedback flex-1 py-2 rounded-lg bg-[var(--sp-surface-container)] text-xs font-semibold text-[var(--sp-on-surface-variant)]"
                >
                  {pct}%
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* Fixed bottom button */}
      {selectedWallet && (
        <div className="fixed bottom-0 left-0 right-0 p-4 pb-6 bg-gradient-to-t from-[var(--sp-surface)] via-[var(--sp-surface)] to-transparent">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleWithdraw}
            disabled={numericAmount <= 0 || numericAmount > selectedWallet.balance || isLoading}
            className="touch-feedback w-full qris-gradient rounded-2xl py-4 px-6 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span className="ms-filled text-white">arrow_upward</span>
                <span className="text-white font-bold text-base">
                  Withdraw {numericAmount > 0 ? formatCurrency(numericAmount, selectedWallet.currency) : 'Now'}
                </span>
              </>
            )}
          </motion.button>
        </div>
      )}
    </motion.div>
  );
}

// ============================================================
// 6. TransferScreen
// ============================================================

export function TransferScreen() {
  const { goBack, wallets, currentUser, setScreen } = useAppStore();
  const [step, setStep] = useState<'select' | 'amount'>('select');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState<UserProfile | null>(null);
  const [selectedWalletId, setSelectedWalletId] = useState<string>('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const selectedWallet = wallets.find((w) => w.id === selectedWalletId) || null;
  const numericAmount = parseFloat(amount) || 0;

  // Mock recent contacts
  const recentContacts: UserProfile[] = useMemo(() => {
    if (searchQuery.length > 0) return searchResults;
    return [
      { uid: '1', email: 'alice@mail.com', phone: '081234', fullName: 'Alice Johnson', avatarUrl: '', kycStatus: 'verified', isVerified: true, createdAt: '', updatedAt: '' },
      { uid: '2', email: 'bob@mail.com', phone: '082345', fullName: 'Bob Smith', avatarUrl: '', kycStatus: 'verified', isVerified: true, createdAt: '', updatedAt: '' },
      { uid: '3', email: 'carol@mail.com', phone: '083456', fullName: 'Carol Davis', avatarUrl: '', kycStatus: 'verified', isVerified: true, createdAt: '', updatedAt: '' },
    ];
  }, [searchQuery, searchResults]);

  const handleSearch = useCallback(async (query: string) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const results = await searchUsers(query);
      setSearchResults(results);
    } catch {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleSelectRecipient = (user: UserProfile) => {
    setSelectedRecipient(user);
    setStep('amount');
  };

  const handleSend = useCallback(async () => {
    if (numericAmount <= 0 || !currentUser || !selectedWallet || !selectedRecipient) return;

    setIsLoading(true);
    try {
      const txn = await createTransaction({
        userId: currentUser.uid,
        type: 'transfer_out',
        amount: numericAmount,
        currency: selectedWallet.currency,
        description: note || `Transfer to ${selectedRecipient.fullName}`,
        recipientId: selectedRecipient.uid,
        recipientName: selectedRecipient.fullName,
        category: 'transfer',
        walletId: selectedWallet.id,
        walletType: selectedWallet.type,
        status: 'completed',
        referenceId: generateRefId(),
      });

      setScreen('payment-success', {
        transaction: {
          ...txn,
          merchantName: selectedRecipient.fullName,
        },
        remainingBalance: selectedWallet.balance - numericAmount,
      });
    } catch {
      setIsLoading(false);
    }
  }, [numericAmount, currentUser, selectedWallet, selectedRecipient, note, setScreen]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col h-full bg-[var(--sp-surface)]"
    >
      {/* Header */}
      <header className="flex items-center gap-3 px-4 pt-4 pb-3">
        {step === 'amount' ? (
          <button
            onClick={() => setStep('select')}
            className="touch-feedback w-10 h-10 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center"
            aria-label="Back to select"
          >
            <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
          </button>
        ) : (
          <button
            onClick={goBack}
            className="touch-feedback w-10 h-10 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center"
            aria-label="Go back"
          >
            <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
          </button>
        )}
        <h1 className="font-bold text-lg text-[var(--sp-on-surface)]">Transfer</h1>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-28">
        <AnimatePresence mode="wait">
          {step === 'select' ? (
            <motion.div
              key="select-step"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              {/* Search input */}
              <div className="relative mb-5">
                <span className="ms absolute left-3 top-1/2 -translate-y-1/2 text-[var(--sp-on-surface-variant)]">search</span>
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-[var(--sp-surface-container-lowest)] border border-[var(--sp-outline-variant)] text-sm text-[var(--sp-on-surface)] placeholder:text-[var(--sp-outline)] outline-none focus:border-[var(--sp-primary)] transition-colors"
                />
                {isSearching && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <div className="w-4 h-4 border-2 border-[var(--sp-primary)]/30 border-t-[var(--sp-primary)] rounded-full animate-spin" />
                  </div>
                )}
              </div>

              {/* Recent contacts / Results */}
              <div>
                <h3 className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-3">
                  {searchQuery.length > 0 ? 'Search Results' : 'Recent Contacts'}
                </h3>
                {recentContacts.length === 0 ? (
                  <div className="flex flex-col items-center py-12">
                    <span className="ms text-4xl text-[var(--sp-outline-variant)] mb-3">person_search</span>
                    <p className="text-sm text-[var(--sp-on-surface-variant)] text-center">
                      {searchQuery.length > 0 ? 'No users found' : 'No recent contacts'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {recentContacts.map((user) => (
                      <motion.button
                        key={user.uid}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleSelectRecipient(user)}
                        className="touch-feedback w-full flex items-center gap-3 p-3 rounded-xl bg-[var(--sp-surface-container-lowest)] standard-shadow"
                      >
                        <div className="w-11 h-11 rounded-full bg-[var(--sp-surface-container-high)] flex items-center justify-center shrink-0">
                          {user.avatarUrl ? (
                            <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full rounded-full object-cover" />
                          ) : (
                            <span className="ms text-[var(--sp-primary)]">person</span>
                          )}
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <p className="font-semibold text-sm text-[var(--sp-on-surface)] truncate">{user.fullName}</p>
                          <p className="text-xs text-[var(--sp-on-surface-variant)] truncate">{user.email}</p>
                        </div>
                        <span className="ms text-[var(--sp-outline)]">arrow_forward_ios</span>
                      </motion.button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="amount-step"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              {/* Selected recipient */}
              {selectedRecipient && (
                <div className="flex items-center gap-3 mb-6 p-4 bg-[var(--sp-surface-container-lowest)] rounded-xl standard-shadow">
                  <div className="w-12 h-12 rounded-full bg-[var(--sp-surface-container-high)] flex items-center justify-center shrink-0">
                    {selectedRecipient.avatarUrl ? (
                      <img src={selectedRecipient.avatarUrl} alt={selectedRecipient.fullName} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      <span className="ms text-[var(--sp-primary)] text-[28px]">person</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-base text-[var(--sp-on-surface)] truncate">{selectedRecipient.fullName}</p>
                    <p className="text-xs text-[var(--sp-on-surface-variant)] truncate">{selectedRecipient.email}</p>
                  </div>
                  {selectedRecipient.isVerified && (
                    <span className="ms-filled text-blue-500">verified</span>
                  )}
                </div>
              )}

              {/* Select wallet */}
              <div className="mb-5">
                <label className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-2.5 block">
                  From Wallet
                </label>
                <div className="space-y-2">
                  {wallets.map((wallet) => (
                    <button
                      key={wallet.id}
                      onClick={() => setSelectedWalletId(wallet.id)}
                      className={`touch-feedback w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
                        selectedWalletId === wallet.id
                          ? 'bg-[var(--sp-primary)]/10 border-2 border-[var(--sp-primary)]'
                          : 'bg-[var(--sp-surface-container-lowest)] border-2 border-transparent standard-shadow'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        selectedWalletId === wallet.id
                          ? 'qris-gradient'
                          : 'bg-[var(--sp-surface-container)]'
                      }`}>
                        <span className={`ms-filled text-lg ${
                          selectedWalletId === wallet.id ? 'text-white' : 'text-[var(--sp-on-surface-variant)]'
                        }`}>
                          {wallet.type === 'idr' ? 'account_balance_wallet' : 'savings'}
                        </span>
                      </div>
                      <div className="flex-1 text-left">
                        <p className="font-semibold text-sm text-[var(--sp-on-surface)]">{wallet.name}</p>
                        <p className="text-xs text-[var(--sp-on-surface-variant)]">{wallet.currency}</p>
                      </div>
                      <span className="text-sm font-bold text-[var(--sp-on-surface)]">
                        {formatCurrency(wallet.balance, wallet.currency)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Amount */}
              {selectedWallet && (
                <div className="mb-5">
                  <label className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-2.5 block">
                    Amount
                  </label>
                  <div className="bg-[var(--sp-surface-container-lowest)] rounded-xl p-5 standard-shadow text-center">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <span className="text-2xl font-bold text-[var(--sp-on-surface-variant)]">
                        {selectedWallet.currency === 'IDR' ? 'Rp' : '$'}
                      </span>
                      <input
                        type="number"
                        inputMode="decimal"
                        placeholder="0"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="flex-1 max-w-[200px] text-3xl font-bold text-[var(--sp-on-surface)] bg-transparent outline-none text-center placeholder:text-[var(--sp-outline-variant)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>
                    <p className="text-xs text-[var(--sp-on-surface-variant)]">
                      Balance: {formatCurrency(selectedWallet.balance, selectedWallet.currency)}
                    </p>
                    {numericAmount > selectedWallet.balance && (
                      <p className="text-xs text-[var(--sp-error)] mt-1 font-medium">
                        Insufficient balance
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Note */}
              {selectedWallet && (
                <div className="mb-5">
                  <label className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-2.5 block">
                    Note (optional)
                  </label>
                  <textarea
                    placeholder="Add a message..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={2}
                    className="w-full px-4 py-3 rounded-xl bg-[var(--sp-surface-container-lowest)] border border-[var(--sp-outline-variant)] text-sm text-[var(--sp-on-surface)] placeholder:text-[var(--sp-outline)] outline-none focus:border-[var(--sp-primary)] transition-colors resize-none"
                  />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Fixed bottom button */}
      {step === 'amount' && selectedWallet && (
        <div className="fixed bottom-0 left-0 right-0 p-4 pb-6 bg-gradient-to-t from-[var(--sp-surface)] via-[var(--sp-surface)] to-transparent">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleSend}
            disabled={numericAmount <= 0 || numericAmount > selectedWallet.balance || isLoading}
            className="touch-feedback w-full qris-gradient rounded-2xl py-4 px-6 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span className="ms-filled text-white">send</span>
                <span className="text-white font-bold text-base">Send Money</span>
              </>
            )}
          </motion.button>
        </div>
      )}
    </motion.div>
  );
}

// ============================================================
// 7. HistoryScreen
// ============================================================

type HistoryFilter = 'all' | 'income' | 'expense' | 'transfer';

function getTransactionIcon(type: string): string {
  switch (type) {
    case 'topup': return 'add_circle';
    case 'transfer_in': return 'arrow_downward';
    case 'transfer_out': return 'arrow_upward';
    case 'payment': case 'qris': return 'storefront';
    case 'withdraw': return 'account_balance';
    case 'split_bill': return 'group';
    case 'invest': return 'trending_up';
    case 'reward': return 'redeem';
    default: return 'receipt';
  }
}

function getTransactionColor(type: string): string {
  switch (type) {
    case 'topup': case 'transfer_in': case 'reward': return 'text-emerald-600';
    case 'transfer_out': case 'payment': case 'qris': case 'withdraw': return 'text-red-500';
    default: return 'text-[var(--sp-primary)]';
  }
}

function isCredit(type: string): boolean {
  return ['transfer_in', 'topup', 'reward'].includes(type);
}

function groupTransactionsByDate(transactions: Transaction[]): { label: string; items: Transaction[] }[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const weekAgo = new Date(today.getTime() - 7 * 86400000);
  const monthAgo = new Date(today.getTime() - 30 * 86400000);

  const groups: Record<string, Transaction[]> = {
    'Today': [],
    'Yesterday': [],
    'This Week': [],
    'This Month': [],
    'Earlier': [],
  };

  for (const txn of transactions) {
    const date = new Date(txn.createdAt);
    if (date >= today) {
      groups['Today'].push(txn);
    } else if (date >= yesterday) {
      groups['Yesterday'].push(txn);
    } else if (date >= weekAgo) {
      groups['This Week'].push(txn);
    } else if (date >= monthAgo) {
      groups['This Month'].push(txn);
    } else {
      groups['Earlier'].push(txn);
    }
  }

  return Object.entries(groups)
    .filter(([, items]) => items.length > 0)
    .map(([label, items]) => ({ label, items }));
}

export function HistoryScreen() {
  const { transactions, goBack, setScreen } = useAppStore();
  const [activeFilter, setActiveFilter] = useState<HistoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);

  const filteredTransactions = useMemo(() => {
    let result = transactions;

    if (activeFilter === 'income') {
      result = result.filter((t) => isCredit(t.type));
    } else if (activeFilter === 'expense') {
      result = result.filter((t) => !isCredit(t.type) && !['transfer_in', 'transfer_out'].includes(t.type));
    } else if (activeFilter === 'transfer') {
      result = result.filter((t) => ['transfer_in', 'transfer_out'].includes(t.type));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.description.toLowerCase().includes(q) ||
          t.merchantName?.toLowerCase().includes(q) ||
          t.recipientName?.toLowerCase().includes(q) ||
          t.referenceId.toLowerCase().includes(q)
      );
    }

    return result;
  }, [transactions, activeFilter, searchQuery]);

  const grouped = useMemo(() => groupTransactionsByDate(filteredTransactions), [filteredTransactions]);

  const filters: { key: HistoryFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'income', label: 'Income' },
    { key: 'expense', label: 'Expense' },
    { key: 'transfer', label: 'Transfer' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col h-full bg-[var(--sp-surface)]"
    >
      {/* Header */}
      <header className="px-4 pt-4 pb-2">
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={goBack}
            className="touch-feedback w-10 h-10 rounded-full bg-[var(--sp-surface-container)] flex items-center justify-center"
            aria-label="Go back"
          >
            <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
          </button>
          <h1 className="font-bold text-lg text-[var(--sp-on-surface)]">Transaction History</h1>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <span className="ms absolute left-3 top-1/2 -translate-y-1/2 text-[var(--sp-on-surface-variant)]">search</span>
          <input
            type="text"
            placeholder="Search transactions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-[var(--sp-surface-container-lowest)] border border-[var(--sp-outline-variant)] text-sm text-[var(--sp-on-surface)] placeholder:text-[var(--sp-outline)] outline-none focus:border-[var(--sp-primary)] transition-colors"
          />
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setActiveFilter(f.key)}
              className={`touch-feedback px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                activeFilter === f.key
                  ? 'qris-gradient text-white premium-shadow'
                  : 'bg-[var(--sp-surface-container)] text-[var(--sp-on-surface-variant)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>

      {/* Transaction list */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-4">
        {grouped.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-20"
          >
            <span className="ms text-5xl text-[var(--sp-outline-variant)] mb-4">receipt_long</span>
            <p className="font-semibold text-base text-[var(--sp-on-surface-variant)] mb-1">
              No transactions found
            </p>
            <p className="text-sm text-[var(--sp-outline)] text-center max-w-[240px]">
              {searchQuery
                ? 'Try adjusting your search terms'
                : 'Your transaction history will appear here'}
            </p>
          </motion.div>
        ) : (
          <div className="space-y-5 mt-4">
            {grouped.map((group) => (
              <div key={group.label}>
                <h3 className="text-xs font-semibold text-[var(--sp-on-surface-variant)] tracking-widest uppercase mb-2.5">
                  {group.label}
                </h3>
                <div className="space-y-2">
                  {group.items.map((txn, idx) => (
                    <motion.button
                      key={txn.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelectedTxn(txn)}
                      className="touch-feedback w-full flex items-center gap-3 p-3.5 rounded-xl bg-[var(--sp-surface-container-lowest)] standard-shadow"
                    >
                      {/* Icon */}
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isCredit(txn.type) ? 'bg-emerald-50' : 'bg-red-50'
                      }`}>
                        <span className={`ms ${getTransactionColor(txn.type)}`}>
                          {getTransactionIcon(txn.type)}
                        </span>
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0 text-left">
                        <p className="font-semibold text-sm text-[var(--sp-on-surface)] truncate">
                          {txn.merchantName || txn.recipientName || txn.description}
                        </p>
                        <p className="text-xs text-[var(--sp-on-surface-variant)] mt-0.5">
                          {new Date(txn.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>

                      {/* Amount */}
                      <div className="text-right shrink-0">
                        <p className={`font-bold text-sm ${isCredit(txn.type) ? 'text-emerald-600' : 'text-red-500'}`}>
                          {isCredit(txn.type) ? '+' : '-'}{formatCurrency(txn.amount, txn.currency)}
                        </p>
                        <p className={`text-[10px] font-medium mt-0.5 ${
                          txn.status === 'completed' ? 'text-emerald-600' :
                          txn.status === 'pending' ? 'text-amber-600' : 'text-red-500'
                        }`}>
                          {txn.status.charAt(0).toUpperCase() + txn.status.slice(1)}
                        </p>
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transaction Detail Modal */}
      <AnimatePresence>
        {selectedTxn && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
            onClick={() => setSelectedTxn(null)}
          >
            <div className="absolute inset-0 bg-black/40" />
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              transition={{ type: 'spring', damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md mx-4 mb-0 sm:mb-0 bg-[var(--sp-surface-container-lowest)] rounded-t-3xl sm:rounded-3xl p-6 overflow-hidden"
            >
              {/* Drag handle */}
              <div className="w-10 h-1 rounded-full bg-[var(--sp-outline-variant)] mx-auto mb-5" />

              {/* Header */}
              <div className="flex items-center gap-3 mb-5">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  isCredit(selectedTxn.type) ? 'bg-emerald-50' : 'bg-red-50'
                }`}>
                  <span className={`ms text-2xl ${getTransactionColor(selectedTxn.type)}`}>
                    {getTransactionIcon(selectedTxn.type)}
                  </span>
                </div>
                <div>
                  <p className="font-bold text-base text-[var(--sp-on-surface)]">
                    {selectedTxn.merchantName || selectedTxn.recipientName || selectedTxn.description}
                  </p>
                  <p className="text-xs text-[var(--sp-on-surface-variant)] capitalize">
                    {selectedTxn.type.replace('_', ' ')}
                  </p>
                </div>
              </div>

              {/* Amount */}
              <div className="text-center py-4 mb-4 rounded-xl bg-[var(--sp-surface-container)]">
                <p className={`text-2xl font-extrabold ${isCredit(selectedTxn.type) ? 'text-emerald-600' : 'text-red-500'}`}>
                  {isCredit(selectedTxn.type) ? '+' : '-'}{formatCurrency(selectedTxn.amount, selectedTxn.currency)}
                </p>
              </div>

              {/* Details */}
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-[var(--sp-on-surface-variant)]">Status</span>
                  <span className={`text-sm font-semibold ${
                    selectedTxn.status === 'completed' ? 'text-emerald-600' :
                    selectedTxn.status === 'pending' ? 'text-amber-600' : 'text-red-500'
                  }`}>
                    {selectedTxn.status.charAt(0).toUpperCase() + selectedTxn.status.slice(1)}
                  </span>
                </div>
                <div className="h-[1px] bg-[var(--sp-outline-variant)]" />
                <div className="flex justify-between">
                  <span className="text-sm text-[var(--sp-on-surface-variant)]">Date</span>
                  <span className="text-sm font-medium text-[var(--sp-on-surface)]">
                    {new Date(selectedTxn.createdAt).toLocaleDateString('en-US', {
                      month: 'long', day: 'numeric', year: 'numeric'
                    })}
                  </span>
                </div>
                <div className="h-[1px] bg-[var(--sp-outline-variant)]" />
                <div className="flex justify-between">
                  <span className="text-sm text-[var(--sp-on-surface-variant)]">Time</span>
                  <span className="text-sm font-medium text-[var(--sp-on-surface)]">
                    {new Date(selectedTxn.createdAt).toLocaleTimeString('en-US', {
                      hour: '2-digit', minute: '2-digit'
                    })}
                  </span>
                </div>
                <div className="h-[1px] bg-[var(--sp-outline-variant)]" />
                <div className="flex justify-between">
                  <span className="text-sm text-[var(--sp-on-surface-variant)]">Reference ID</span>
                  <span className="text-sm font-mono font-semibold text-[var(--sp-on-surface)]">
                    {selectedTxn.referenceId}
                  </span>
                </div>
                <div className="h-[1px] bg-[var(--sp-outline-variant)]" />
                <div className="flex justify-between">
                  <span className="text-sm text-[var(--sp-on-surface-variant)]">Wallet</span>
                  <span className="text-sm font-medium text-[var(--sp-on-surface)] capitalize">
                    {selectedTxn.walletType}
                  </span>
                </div>
                <div className="h-[1px] bg-[var(--sp-outline-variant)]" />
                <div className="flex justify-between">
                  <span className="text-sm text-[var(--sp-on-surface-variant)]">Category</span>
                  <span className="text-sm font-medium text-[var(--sp-on-surface)] capitalize">
                    {selectedTxn.category}
                  </span>
                </div>
                {selectedTxn.description && (
                  <>
                    <div className="h-[1px] bg-[var(--sp-outline-variant)]" />
                    <div className="flex justify-between">
                      <span className="text-sm text-[var(--sp-on-surface-variant)]">Description</span>
                      <span className="text-sm font-medium text-[var(--sp-on-surface)] text-right max-w-[200px] truncate">
                        {selectedTxn.description}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Close button */}
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setSelectedTxn(null)}
                className="touch-feedback w-full mt-6 py-3.5 rounded-2xl bg-[var(--sp-surface-container)] font-semibold text-sm text-[var(--sp-primary)]"
              >
                Close
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}