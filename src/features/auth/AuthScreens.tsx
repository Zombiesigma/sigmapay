'use client';

import { useState, useEffect, useRef, useCallback, type KeyboardEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useAppStore } from '@/store/useAppStore';
import { registerWithEmail, loginWithEmail, resetPassword } from '@/services/firebase';

// ============================================================
// Shared animation variants
// ============================================================

const pageVariants = {
  initial: { opacity: 0, x: 40 },
  animate: { opacity: 1, x: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, x: -40, transition: { duration: 0.25, ease: [0.4, 0, 1, 1] } },
};

const fadeUpVariants = {
  initial: { opacity: 0, y: 20 },
  animate: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] },
  }),
};

// ============================================================
// 1. SplashScreen
// ============================================================

export function SplashScreen() {
  const setScreen = useAppStore((s) => s.setScreen);

  useEffect(() => {
    const t = setTimeout(() => setScreen('onboarding-1'), 3500);
    return () => clearTimeout(t);
  }, [setScreen]);

  return (
    <motion.div
      className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[#0040df]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Subtle radial glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 50% 40%, rgba(125, 180, 255, 0.15) 0%, transparent 70%)',
        }}
      />

      {/* Sigma Logo SVG */}
      <div className="relative mb-6">
        <svg width="80" height="80" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            className="logo-draw"
            d="M25 15 L75 15 L50 50 L75 85 L25 85 L50 50 Z"
            stroke="white"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      </div>

      {/* Brand text */}
      <motion.h1
        className="text-[2rem] font-bold tracking-tight text-white"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.8, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      >
        SigmaPay
      </motion.h1>

      {/* Subtitle with pulse */}
      <motion.p
        className="mt-2 text-xs font-medium tracking-[0.25em] text-white/70"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.7, 0.5, 0.7] }}
        transition={{ delay: 2.3, duration: 2.5, ease: 'easeInOut' }}
      >
        SECURE FINANCIAL GATEWAY
      </motion.p>
    </motion.div>
  );
}

// ============================================================
// 2. Onboarding1
// ============================================================

export function Onboarding1() {
  const setScreen = useAppStore((s) => s.setScreen);

  return (
    <motion.div
      className="relative flex min-h-dvh flex-col bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Skip */}
      <div className="flex justify-end px-6 pt-6">
        <button
          onClick={() => setScreen('auth-entry')}
          className="touch-feedback text-sm font-semibold text-[var(--sp-on-surface-variant)]"
        >
          Skip
        </button>
      </div>

      {/* Illustration */}
      <div className="flex flex-1 items-center justify-center px-6 pt-4 pb-2">
        <div className="relative">
          {/* Glassmorphism wallet card */}
          <motion.div
            className="glass-card standard-shadow relative z-10 flex h-56 w-72 flex-col justify-between rounded-2xl p-6 sm:h-64 sm:w-80"
            initial={{ opacity: 0, scale: 0.85, rotateY: -15 }}
            animate={{ opacity: 1, scale: 1, rotateY: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[var(--sp-on-surface)]">Main Wallet</span>
              <span className="ms text-[var(--sp-primary)]" style={{ fontSize: 20 }}>credit_card</span>
            </div>
            <div>
              <p className="text-2xl font-bold text-[var(--sp-on-surface)]">Rp 12.450.000</p>
              <p className="mt-1 text-xs text-[var(--sp-on-surface-variant)]">Balance Available</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-1 flex-1 rounded-full bg-[var(--sp-surface-container)]">
                <div className="h-full w-3/4 rounded-full bg-[var(--sp-primary)]" />
              </div>
              <span className="text-[10px] font-medium text-[var(--sp-on-surface-variant)]">75%</span>
            </div>
          </motion.div>

          {/* Floating chart icon */}
          <motion.div
            className="glass absolute -right-4 -top-4 flex h-14 w-14 items-center justify-center rounded-2xl standard-shadow"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          >
            <span className="ms ms-filled text-[var(--sp-secondary-container)]" style={{ fontSize: 26 }}>
              show_chart
            </span>
          </motion.div>

          {/* Floating bitcoin icon */}
          <motion.div
            className="glass absolute -bottom-3 -left-3 flex h-12 w-12 items-center justify-center rounded-xl standard-shadow"
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
          >
            <span className="ms ms-filled text-[var(--sp-tertiary)]" style={{ fontSize: 22 }}>
              currency_bitcoin
            </span>
          </motion.div>
        </div>
      </div>

      {/* Text + CTA */}
      <div className="px-6 pb-10">
        <motion.h2
          className="text-center text-2xl font-bold leading-tight text-[var(--sp-on-surface)]"
          custom={0}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          Manage all your finances{' '}
          <span className="text-[var(--sp-primary)]">in one place</span>
        </motion.h2>
        <motion.p
          className="mx-auto mt-3 max-w-xs text-center text-sm text-[var(--sp-on-surface-variant)]"
          custom={1}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          Wallets, investments, bills, and analytics — everything you need to take control of your money.
        </motion.p>

        {/* Get Started button */}
        <motion.button
          custom={2}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
          onClick={() => setScreen('onboarding-2')}
          className="touch-feedback mt-8 w-full rounded-xl bg-[var(--sp-primary)] py-3.5 text-sm font-semibold text-white standard-shadow active:bg-[var(--sp-primary-container)]"
        >
          Get Started
        </motion.button>

        {/* Page dots */}
        <div className="mt-6 flex justify-center gap-2">
          <div className="h-2 w-6 rounded-full bg-[var(--sp-primary)]" />
          <div className="h-2 w-2 rounded-full bg-[var(--sp-outline-variant)]" />
        </div>
      </div>
    </motion.div>
  );
}

// ============================================================
// 3. Onboarding2
// ============================================================

export function Onboarding2() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);

  return (
    <motion.div
      className="relative flex min-h-dvh flex-col bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Back */}
      <div className="px-6 pt-6">
        <button
          onClick={goBack}
          className="touch-feedback flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sp-surface-container-low)] text-[var(--sp-on-surface)]"
        >
          <span className="ms" style={{ fontSize: 22 }}>arrow_back</span>
        </button>
      </div>

      {/* Orbit illustration */}
      <div className="flex flex-1 items-center justify-center px-6 py-6">
        <div className="relative flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
          {/* Outer orbit ring */}
          <motion.div
            className="absolute inset-0 rounded-full border border-[var(--sp-outline-variant)]"
            style={{ opacity: 0.4 }}
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          >
            <div className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-[var(--sp-tertiary-container)]" />
          </motion.div>

          {/* Middle orbit ring */}
          <motion.div
            className="absolute inset-8 rounded-full border border-[var(--sp-primary)]"
            style={{ opacity: 0.25 }}
            animate={{ rotate: -360 }}
            transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
          >
            <div className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-[var(--sp-primary)]" />
          </motion.div>

          {/* Inner orbit ring */}
          <motion.div
            className="absolute inset-16 rounded-full border border-[var(--sp-secondary-container)]"
            style={{ opacity: 0.3 }}
            animate={{ rotate: 360 }}
            transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
          >
            <div className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[var(--sp-secondary)]" />
          </motion.div>

          {/* Center glass circle with psychology icon */}
          <motion.div
            className="glass-card standard-shadow relative z-10 flex h-28 w-28 items-center justify-center rounded-full sm:h-32 sm:w-32"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="ms ms-filled text-[var(--sp-primary)]" style={{ fontSize: 44 }}>
              psychology
            </span>
          </motion.div>
        </div>
      </div>

      {/* Text + CTA */}
      <div className="px-6 pb-10">
        <motion.h2
          className="text-center text-2xl font-bold leading-tight text-[var(--sp-on-surface)]"
          custom={0}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          Secure and{' '}
          <span className="text-[var(--sp-tertiary)]">AI-Powered</span>
        </motion.h2>
        <motion.p
          className="mx-auto mt-3 max-w-xs text-center text-sm text-[var(--sp-on-surface-variant)]"
          custom={1}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          Biometric authentication, AI fraud detection, and end-to-end encryption keep your money safe.
        </motion.p>

        {/* Continue button */}
        <motion.button
          custom={2}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
          onClick={() => setScreen('auth-entry')}
          className="touch-feedback mt-8 w-full rounded-xl bg-[var(--sp-primary)] py-3.5 text-sm font-semibold text-white standard-shadow active:bg-[var(--sp-primary-container)]"
        >
          Continue
        </motion.button>

        {/* Page dots */}
        <div className="mt-6 flex justify-center gap-2">
          <div className="h-2 w-2 rounded-full bg-[var(--sp-outline-variant)]" />
          <div className="h-2 w-6 rounded-full bg-[var(--sp-primary)]" />
        </div>
      </div>
    </motion.div>
  );
}

// ============================================================
// 4. AuthEntry
// ============================================================

export function AuthEntry() {
  const setScreen = useAppStore((s) => s.setScreen);

  return (
    <motion.div
      className="flex min-h-dvh flex-col bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <div className="flex flex-1 flex-col justify-center px-6 py-12">
        {/* Icon */}
        <motion.div
          className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-[var(--sp-primary)]/10"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="ms ms-filled text-[var(--sp-primary)]" style={{ fontSize: 36 }}>
            account_balance_wallet
          </span>
        </motion.div>

        {/* Title */}
        <motion.h1
          className="text-center text-[1.75rem] font-bold text-[var(--sp-on-surface)]"
          custom={0}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          Welcome to{' '}
          <span className="text-[var(--sp-primary)]">SigmaPay</span>
        </motion.h1>
        <motion.p
          className="mt-2 text-center text-sm text-[var(--sp-on-surface-variant)]"
          custom={1}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          Your all-in-one financial companion
        </motion.p>

        {/* Buttons */}
        <div className="mt-10 space-y-3">
          {/* Sign In — glass card wrapper */}
          <motion.button
            custom={2}
            variants={fadeUpVariants}
            initial="initial"
            animate="animate"
            onClick={() => setScreen('login')}
            className="touch-feedback glass-card premium-shadow w-full rounded-xl py-3.5 text-sm font-semibold text-[var(--sp-primary)]"
          >
            Sign In
          </motion.button>

          {/* Create Account — outlined */}
          <motion.button
            custom={3}
            variants={fadeUpVariants}
            initial="initial"
            animate="animate"
            onClick={() => setScreen('register')}
            className="touch-feedback w-full rounded-xl border border-[var(--sp-outline-variant)] bg-transparent py-3.5 text-sm font-semibold text-[var(--sp-on-surface)] active:bg-[var(--sp-surface-container)]"
          >
            Create Account
          </motion.button>
        </div>

        {/* Divider */}
        <motion.div
          className="my-6 flex items-center gap-3"
          custom={4}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          <div className="h-px flex-1 bg-[var(--sp-outline-variant)]" />
          <span className="text-xs text-[var(--sp-on-surface-variant)]">or continue with</span>
          <div className="h-px flex-1 bg-[var(--sp-outline-variant)]" />
        </motion.div>

        {/* Social login grid */}
        <motion.div
          className="grid grid-cols-3 gap-3"
          custom={5}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          {/* Google */}
          <button
            onClick={() => toast.info('Google sign-in coming soon')}
            className="touch-feedback flex flex-col items-center gap-1.5 rounded-xl border border-[var(--sp-outline-variant)] bg-[var(--sp-surface-container-lowest)] py-4 text-[var(--sp-on-surface)] active:bg-[var(--sp-surface-container-low)]"
          >
            <span className="ms" style={{ fontSize: 22 }}>mail</span>
            <span className="text-[11px] font-medium">Google</span>
          </button>

          {/* Apple */}
          <button
            onClick={() => toast.info('Apple sign-in coming soon')}
            className="touch-feedback flex flex-col items-center gap-1.5 rounded-xl border border-[var(--sp-outline-variant)] bg-[var(--sp-surface-container-lowest)] py-4 text-[var(--sp-on-surface)] active:bg-[var(--sp-surface-container-low)]"
          >
            <span className="ms" style={{ fontSize: 22 }}>phone_iphone</span>
            <span className="text-[11px] font-medium">Apple</span>
          </button>

          {/* Fingerprint */}
          <button
            onClick={() => toast.info('Biometric login coming soon')}
            className="touch-feedback flex flex-col items-center gap-1.5 rounded-xl border border-[var(--sp-outline-variant)] bg-[var(--sp-surface-container-lowest)] py-4 text-[var(--sp-on-surface)] active:bg-[var(--sp-surface-container-low)]"
          >
            <span className="ms ms-filled" style={{ fontSize: 22 }}>fingerprint</span>
            <span className="text-[11px] font-medium">Biometric</span>
          </button>
        </motion.div>

        {/* Terms */}
        <motion.p
          className="mt-8 text-center text-xs text-[var(--sp-on-surface-variant)]"
          custom={6}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          By continuing, you agree to our{' '}
          <button
            onClick={() => setScreen('terms-of-service')}
            className="font-semibold text-[var(--sp-primary)] underline-offset-2 hover:underline"
          >
            Terms of Service
          </button>
        </motion.p>
      </div>
    </motion.div>
  );
}

// ============================================================
// 5. LoginScreen
// ============================================================

export function LoginScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);
  const [phone, setPhone] = useState('');

  const handleNext = () => {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length < 8) {
      toast.error('Please enter a valid phone number');
      return;
    }
    setScreen('otp-verify', { phone: `+62${cleaned}` });
  };

  return (
    <motion.div
      className="flex min-h-dvh flex-col bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Header */}
      <div className="px-6 pt-6">
        <button
          onClick={goBack}
          className="touch-feedback flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sp-surface-container-low)] text-[var(--sp-on-surface)]"
        >
          <span className="ms" style={{ fontSize: 22 }}>arrow_back</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col px-6 pt-8 pb-10">
        <motion.h1
          className="text-[1.75rem] font-bold text-[var(--sp-on-surface)]"
          custom={0}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          Welcome back
        </motion.h1>
        <motion.p
          className="mt-1 text-sm text-[var(--sp-on-surface-variant)]"
          custom={1}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          Sign in with your phone number
        </motion.p>

        {/* Phone input */}
        <motion.div
          className="mt-8"
          custom={2}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          <label className="mb-2 block text-xs font-semibold text-[var(--sp-on-surface-variant)]">
            Phone Number
          </label>
          <div className="flex items-center gap-3 rounded-xl border border-[var(--sp-outline-variant)] bg-[var(--sp-surface-container-lowest)] px-4 py-3.5 focus-within:border-[var(--sp-primary)] focus-within:ring-2 focus-within:ring-[var(--sp-primary)]/20 transition-all">
            <span className="text-sm font-semibold text-[var(--sp-on-surface)]">+62</span>
            <div className="h-5 w-px bg-[var(--sp-outline-variant)]" />
            <input
              type="tel"
              inputMode="numeric"
              placeholder="812 3456 7890"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              className="flex-1 bg-transparent text-sm text-[var(--sp-on-surface)] placeholder:text-[var(--sp-on-surface-variant)]/50 outline-none"
              maxLength={13}
              autoFocus
            />
          </div>
        </motion.div>

        {/* Next button */}
        <motion.button
          custom={3}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
          onClick={handleNext}
          className="touch-feedback mt-8 w-full rounded-xl bg-[var(--sp-primary)] py-3.5 text-sm font-semibold text-white standard-shadow active:bg-[var(--sp-primary-container)]"
        >
          Next
        </motion.button>

        {/* Terms */}
        <motion.p
          className="mt-6 text-center text-xs text-[var(--sp-on-surface-variant)]"
          custom={4}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          By continuing, you agree to our{' '}
          <button
            onClick={() => setScreen('terms-of-service')}
            className="font-semibold text-[var(--sp-primary)] underline-offset-2 hover:underline"
          >
            Terms of Service
          </button>{' '}
          and{' '}
          <button
            onClick={() => setScreen('privacy-policy')}
            className="font-semibold text-[var(--sp-primary)] underline-offset-2 hover:underline"
          >
            Privacy Policy
          </button>
        </motion.p>
      </div>
    </motion.div>
  );
}

// ============================================================
// 6. RegisterScreen
// ============================================================

export function RegisterScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email format';
    if (!form.phone.trim()) e.phone = 'Phone number is required';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 8) e.password = 'Min 8 characters';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await registerWithEmail(form.email, form.password, form.fullName, form.phone);
      toast.success('Account created! Please set your PIN.');
      setScreen('pin-entry');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed. Please try again.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const fields: { key: keyof typeof form; label: string; placeholder: string; type?: string; icon: string }[] = [
    { key: 'fullName', label: 'Full Name', placeholder: 'John Doe', icon: 'person' },
    { key: 'email', label: 'Email Address', placeholder: 'you@example.com', type: 'email', icon: 'mail' },
    { key: 'phone', label: 'Phone Number', placeholder: '+62 812 3456 7890', type: 'tel', icon: 'phone' },
    { key: 'password', label: 'Password', placeholder: 'Min 8 characters', type: 'password', icon: 'lock' },
    { key: 'confirmPassword', label: 'Confirm Password', placeholder: 'Re-enter password', type: 'password', icon: 'lock_reset' },
  ];

  return (
    <motion.div
      className="flex min-h-dvh flex-col bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Header */}
      <div className="px-6 pt-6">
        <button
          onClick={goBack}
          className="touch-feedback flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sp-surface-container-low)] text-[var(--sp-on-surface)]"
        >
          <span className="ms" style={{ fontSize: 22 }}>arrow_back</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col px-6 pt-6 pb-10 overflow-y-auto no-scrollbar">
        <motion.h1
          className="text-[1.75rem] font-bold text-[var(--sp-on-surface)]"
          custom={0}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          Create Account
        </motion.h1>
        <motion.p
          className="mt-1 text-sm text-[var(--sp-on-surface-variant)]"
          custom={1}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          Fill in your details to get started
        </motion.p>

        {/* Form fields */}
        <div className="mt-6 space-y-4">
          {fields.map((f, i) => (
            <motion.div
              key={f.key}
              custom={i + 2}
              variants={fadeUpVariants}
              initial="initial"
              animate="animate"
            >
              <label className="mb-1.5 block text-xs font-semibold text-[var(--sp-on-surface-variant)]">
                {f.label}
              </label>
              <div
                className={`flex items-center gap-3 rounded-xl border bg-[var(--sp-surface-container-lowest)] px-4 py-3 transition-all ${
                  errors[f.key]
                    ? 'border-[var(--sp-error)]'
                    : 'border-[var(--sp-outline-variant)] focus-within:border-[var(--sp-primary)] focus-within:ring-2 focus-within:ring-[var(--sp-primary)]/20'
                }`}
              >
                <span className="ms text-[var(--sp-on-surface-variant)]" style={{ fontSize: 20 }}>
                  {f.icon}
                </span>
                <input
                  type={f.type ?? 'text'}
                  placeholder={f.placeholder}
                  value={form[f.key]}
                  onChange={update(f.key)}
                  className="flex-1 bg-transparent text-sm text-[var(--sp-on-surface)] placeholder:text-[var(--sp-on-surface-variant)]/50 outline-none"
                  autoComplete={f.type === 'password' ? 'new-password' : undefined}
                />
              </div>
              {errors[f.key] && (
                <p className="mt-1 text-xs text-[var(--sp-error)]">{errors[f.key]}</p>
              )}
            </motion.div>
          ))}
        </div>

        {/* Create Account button */}
        <motion.button
          custom={7}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
          onClick={handleRegister}
          disabled={loading}
          className="touch-feedback mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--sp-primary)] py-3.5 text-sm font-semibold text-white standard-shadow active:bg-[var(--sp-primary-container)] disabled:opacity-60"
        >
          {loading && (
            <span className="ms animate-spin" style={{ fontSize: 18 }}>progress_activity</span>
          )}
          {loading ? 'Creating Account...' : 'Create Account'}
        </motion.button>

        {/* Login link */}
        <motion.p
          className="mt-5 text-center text-sm text-[var(--sp-on-surface-variant)]"
          custom={8}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          Already have an account?{' '}
          <button
            onClick={() => setScreen('login')}
            className="font-semibold text-[var(--sp-primary)] underline-offset-2 hover:underline"
          >
            Sign In
          </button>
        </motion.p>
      </div>
    </motion.div>
  );
}

// ============================================================
// 7. ForgotPasswordScreen
// ============================================================

export function ForgotPasswordScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSend = async () => {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Please enter a valid email address');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
      toast.success('Reset link sent to your email');
    } catch {
      toast.error('Failed to send reset link. Please check your email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      className="flex min-h-dvh flex-col bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Header */}
      <div className="px-6 pt-6">
        <button
          onClick={goBack}
          className="touch-feedback flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sp-surface-container-low)] text-[var(--sp-on-surface)]"
        >
          <span className="ms" style={{ fontSize: 22 }}>arrow_back</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-center px-6 pb-10">
        {/* Illustration */}
        <motion.div
          className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-[var(--sp-primary)]/10"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="ms ms-filled text-[var(--sp-primary)]" style={{ fontSize: 36 }}>
            {sent ? 'mark_email_read' : 'lock_open'}
          </span>
        </motion.div>

        <AnimatePresence mode="wait">
          {!sent ? (
            <motion.div
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.h1
                className="text-center text-[1.5rem] font-bold text-[var(--sp-on-surface)]"
                custom={0}
                variants={fadeUpVariants}
                initial="initial"
                animate="animate"
              >
                Forgot Password?
              </motion.h1>
              <motion.p
                className="mt-2 text-center text-sm text-[var(--sp-on-surface-variant)]"
                custom={1}
                variants={fadeUpVariants}
                initial="initial"
                animate="animate"
              >
                Enter your email and we&apos;ll send you a reset link
              </motion.p>

              {/* Email input */}
              <motion.div
                className="mt-8"
                custom={2}
                variants={fadeUpVariants}
                initial="initial"
                animate="animate"
              >
                <label className="mb-1.5 block text-xs font-semibold text-[var(--sp-on-surface-variant)]">
                  Email Address
                </label>
                <div className="flex items-center gap-3 rounded-xl border border-[var(--sp-outline-variant)] bg-[var(--sp-surface-container-lowest)] px-4 py-3.5 focus-within:border-[var(--sp-primary)] focus-within:ring-2 focus-within:ring-[var(--sp-primary)]/20 transition-all">
                  <span className="ms text-[var(--sp-on-surface-variant)]" style={{ fontSize: 20 }}>
                    mail
                  </span>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="flex-1 bg-transparent text-sm text-[var(--sp-on-surface)] placeholder:text-[var(--sp-on-surface-variant)]/50 outline-none"
                    autoFocus
                  />
                </div>
              </motion.div>

              {/* Send button */}
              <motion.button
                custom={3}
                variants={fadeUpVariants}
                initial="initial"
                animate="animate"
                onClick={handleSend}
                disabled={loading}
                className="touch-feedback mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--sp-primary)] py-3.5 text-sm font-semibold text-white standard-shadow active:bg-[var(--sp-primary-container)] disabled:opacity-60"
              >
                {loading && (
                  <span className="ms animate-spin" style={{ fontSize: 18 }}>progress_activity</span>
                )}
                {loading ? 'Sending...' : 'Send Reset Link'}
              </motion.button>
            </motion.div>
          ) : (
            <motion.div
              key="success"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center"
            >
              <h1 className="text-[1.5rem] font-bold text-[var(--sp-on-surface)]">Check Your Email</h1>
              <p className="mt-2 text-sm text-[var(--sp-on-surface-variant)]">
                We&apos;ve sent a password reset link to{' '}
                <span className="font-semibold text-[var(--sp-on-surface)]">{email}</span>
              </p>
              <button
                onClick={() => setScreen('login')}
                className="touch-feedback mt-8 w-full rounded-xl bg-[var(--sp-primary)] py-3.5 text-sm font-semibold text-white standard-shadow active:bg-[var(--sp-primary-container)]"
              >
                Back to Sign In
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// ============================================================
// 8. OtpVerifyScreen
// ============================================================

export function OtpVerifyScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);
  const navigationData = useAppStore((s) => s.navigationData);
  const phone = (navigationData?.phone as string) ?? '+62';

  const [otp, setOtp] = useState<string[]>(Array(6).fill(''));
  const [timer, setTimer] = useState(59);
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Countdown timer
  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  // Auto-focus first input
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const next = [...otp];
    next[index] = value;
    setOtp(next);

    // Auto-focus next
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!text) return;
    const next = [...otp];
    for (let i = 0; i < text.length; i++) next[i] = text[i];
    setOtp(next);
    inputRefs.current[Math.min(text.length, 5)]?.focus();
  };

  const otpValue = otp.join('');

  const handleVerify = async () => {
    if (otpValue.length < 6) {
      toast.error('Please enter the complete 6-digit code');
      return;
    }
    setLoading(true);
    // Simulate OTP verification
    await new Promise((r) => setTimeout(r, 1500));
    setLoading(false);
    toast.success('Phone verified successfully');
    setScreen('pin-entry');
  };

  const handleResend = () => {
    if (timer > 0) return;
    setTimer(59);
    toast.success('New OTP sent to your phone');
  };

  return (
    <motion.div
      className="flex min-h-dvh flex-col bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Header */}
      <div className="px-6 pt-6">
        <button
          onClick={goBack}
          className="touch-feedback flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sp-surface-container-low)] text-[var(--sp-on-surface)]"
        >
          <span className="ms" style={{ fontSize: 22 }}>arrow_back</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-center px-6 pb-10">
        {/* Illustration */}
        <motion.div
          className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-[var(--sp-primary)]/10"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="ms ms-filled text-[var(--sp-primary)]" style={{ fontSize: 36 }}>
            shield
          </span>
        </motion.div>

        <motion.h1
          className="text-center text-[1.5rem] font-bold text-[var(--sp-on-surface)]"
          custom={0}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          Verify Your Phone
        </motion.h1>
        <motion.p
          className="mt-2 text-center text-sm text-[var(--sp-on-surface-variant)]"
          custom={1}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          We sent a 6-digit code to{' '}
          <span className="font-semibold text-[var(--sp-on-surface)]">{phone}</span>
        </motion.p>

        {/* OTP inputs */}
        <motion.div
          className="mt-8 flex justify-center gap-3"
          custom={2}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
          onPaste={handlePaste}
        >
          {otp.map((digit, i) => (
            <input
              key={i}
              ref={(el) => { inputRefs.current[i] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className={`h-14 w-12 rounded-xl border-2 bg-[var(--sp-surface-container-lowest)] text-center text-lg font-bold text-[var(--sp-on-surface)] outline-none transition-all sm:h-16 sm:w-14 ${
                digit
                  ? 'border-[var(--sp-primary)] ring-2 ring-[var(--sp-primary)]/20'
                  : 'border-[var(--sp-outline-variant)]'
              }`}
            />
          ))}
        </motion.div>

        {/* Timer + Resend */}
        <motion.div
          className="mt-5 text-center"
          custom={3}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          {timer > 0 ? (
            <p className="text-sm text-[var(--sp-on-surface-variant)]">
              Resend code in{' '}
              <span className="font-semibold text-[var(--sp-primary)]">{timer}s</span>
            </p>
          ) : (
            <button
              onClick={handleResend}
              className="text-sm font-semibold text-[var(--sp-primary)] underline-offset-2 hover:underline"
            >
              Resend Code
            </button>
          )}
        </motion.div>

        {/* Verify button */}
        <motion.button
          custom={4}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
          onClick={handleVerify}
          disabled={loading}
          className="touch-feedback mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--sp-primary)] py-3.5 text-sm font-semibold text-white standard-shadow active:bg-[var(--sp-primary-container)] disabled:opacity-60"
        >
          {loading && (
            <span className="ms animate-spin" style={{ fontSize: 18 }}>progress_activity</span>
          )}
          {loading ? 'Verifying...' : 'Verify Code'}
        </motion.button>

        {/* Edit phone link */}
        <motion.button
          custom={5}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
          onClick={goBack}
          className="mt-4 text-center text-sm font-semibold text-[var(--sp-primary)] underline-offset-2 hover:underline"
        >
          Edit Phone Number
        </motion.button>
      </div>
    </motion.div>
  );
}

// ============================================================
// 9. PinEntryScreen
// ============================================================

export function PinEntryScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);
  const [pin, setPin] = useState<string[]>([]);

  const handleDigit = useCallback(
    (digit: string) => {
      if (pin.length >= 6) return;
      const next = [...pin, digit];
      setPin(next);

      if (next.length === 6) {
        // Small delay before navigating for visual feedback
        setTimeout(() => {
          toast.success('PIN set successfully');
          setScreen('biometric-setup');
        }, 300);
      }
    },
    [pin, setScreen]
  );

  const handleBackspace = useCallback(() => {
    setPin((prev) => prev.slice(0, -1));
  }, []);

  const padKeys: { label: string; action: string; icon?: string }[] = [
    { label: '1', action: '1' },
    { label: '2', action: '2' },
    { label: '3', action: '3' },
    { label: '4', action: '4' },
    { label: '5', action: '5' },
    { label: '6', action: '6' },
    { label: '7', action: '7' },
    { label: '8', action: '8' },
    { label: '9', action: '9' },
    { label: '', action: 'lock_reset', icon: 'lock_reset' },
    { label: '0', action: '0' },
    { label: '', action: 'backspace', icon: 'backspace' },
  ];

  return (
    <motion.div
      className="flex min-h-dvh flex-col bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Header */}
      <div className="px-6 pt-6">
        <button
          onClick={goBack}
          className="touch-feedback flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sp-surface-container-low)] text-[var(--sp-on-surface)]"
        >
          <span className="ms" style={{ fontSize: 22 }}>arrow_back</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col px-6 pt-10">
        <motion.div
          className="text-center"
          custom={0}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          <motion.div
            className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--sp-primary)]/10"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="ms ms-filled text-[var(--sp-primary)]" style={{ fontSize: 30 }}>
              pin
            </span>
          </motion.div>
          <h1 className="text-xl font-bold text-[var(--sp-on-surface)]">Create Your PIN</h1>
          <p className="mt-1 text-sm text-[var(--sp-on-surface-variant)]">
            Enter a 6-digit security PIN
          </p>
        </motion.div>

        {/* PIN dots */}
        <motion.div
          className="mt-10 flex justify-center gap-4"
          custom={1}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={`pin-dot ${i < pin.length ? 'active' : ''}`} />
          ))}
        </motion.div>

        {/* Number pad */}
        <motion.div
          className="mt-10 grid grid-cols-3 gap-3 sm:gap-4 mx-auto w-full max-w-xs"
          custom={2}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          {padKeys.map((key, i) => {
            if (key.action === 'backspace') {
              return (
                <button
                  key={i}
                  onClick={handleBackspace}
                  className="touch-feedback flex h-16 items-center justify-center rounded-2xl text-[var(--sp-on-surface-variant)] active:bg-[var(--sp-surface-container)] sm:h-18"
                >
                  <span className="ms ms-filled" style={{ fontSize: 28 }}>
                    {key.icon}
                  </span>
                </button>
              );
            }

            if (key.action === 'lock_reset') {
              return (
                <button
                  key={i}
                  onClick={handleBackspace}
                  className="touch-feedback flex h-16 items-center justify-center rounded-2xl text-[var(--sp-on-surface-variant)] active:bg-[var(--sp-surface-container)] sm:h-18"
                >
                  <span className="ms" style={{ fontSize: 28 }}>
                    {key.icon}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={i}
                onClick={() => handleDigit(key.action)}
                className="touch-feedback flex h-16 items-center justify-center rounded-2xl bg-[var(--sp-surface-container-lowest)] text-xl font-semibold text-[var(--sp-on-surface)] border border-[var(--sp-outline-variant)] active:bg-[var(--sp-surface-container)] sm:h-18 sm:text-2xl"
              >
                {key.label}
              </button>
            );
          })}
        </motion.div>
      </div>
    </motion.div>
  );
}

// ============================================================
// 10. BiometricSetupScreen
// ============================================================

export function BiometricSetupScreen() {
  const setScreen = useAppStore((s) => s.setScreen);

  const handleEnable = () => {
    toast.success('Fingerprint authentication enabled');
    setScreen('dashboard');
  };

  const handleSkip = () => {
    setScreen('dashboard');
  };

  return (
    <motion.div
      className="flex min-h-dvh flex-col bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <div className="flex flex-1 flex-col justify-center px-6 py-12">
        {/* Fingerprint glass panel */}
        <motion.div
          className="mx-auto mb-8 relative"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Pulse rings */}
          <div className="biometric-pulse absolute inset-0 flex items-center justify-center">
            <div
              className="h-36 w-36 rounded-full bg-[var(--sp-primary)]/10"
              style={{ animationDelay: '0s' }}
            />
          </div>
          <div className="biometric-pulse absolute inset-0 flex items-center justify-center">
            <div
              className="h-40 w-40 rounded-full bg-[var(--sp-primary)]/5"
              style={{ animationDelay: '0.5s' }}
            />
          </div>

          {/* Glass circle with fingerprint */}
          <div className="glass-card premium-shadow relative z-10 flex h-32 w-32 items-center justify-center rounded-full sm:h-36 sm:w-36">
            <span className="ms ms-filled text-[var(--sp-primary)]" style={{ fontSize: 52 }}>
              fingerprint
            </span>
          </div>
        </motion.div>

        {/* Title */}
        <motion.h1
          className="text-center text-[1.5rem] font-bold text-[var(--sp-on-surface)]"
          custom={0}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          Enable Fingerprint
        </motion.h1>
        <motion.p
          className="mx-auto mt-2 max-w-xs text-center text-sm text-[var(--sp-on-surface-variant)]"
          custom={1}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          Use your fingerprint for quick and secure access to your SigmaPay account
        </motion.p>

        {/* Security note */}
        <motion.div
          className="mx-auto mt-6 flex max-w-xs items-start gap-2.5 rounded-xl bg-[var(--sp-secondary-container)]/20 p-3"
          custom={2}
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
        >
          <span className="ms ms-filled text-[var(--sp-secondary)] mt-0.5" style={{ fontSize: 18 }}>
            verified_user
          </span>
          <p className="text-xs leading-relaxed text-[var(--sp-on-surface-variant)]">
            Your biometric data is stored securely on your device and never sent to our servers.
          </p>
        </motion.div>

        {/* Buttons */}
        <div className="mt-8 space-y-3">
          <motion.button
            custom={3}
            variants={fadeUpVariants}
            initial="initial"
            animate="animate"
            onClick={handleEnable}
            className="touch-feedback flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--sp-primary)] py-3.5 text-sm font-semibold text-white standard-shadow active:bg-[var(--sp-primary-container)]"
          >
            <span className="ms ms-filled" style={{ fontSize: 20 }}>fingerprint</span>
            Enable Fingerprint
          </motion.button>

          <motion.button
            custom={4}
            variants={fadeUpVariants}
            initial="initial"
            animate="animate"
            onClick={handleSkip}
            className="touch-feedback w-full rounded-xl border border-[var(--sp-outline-variant)] bg-transparent py-3.5 text-sm font-semibold text-[var(--sp-on-surface-variant)] active:bg-[var(--sp-surface-container)]"
          >
            Maybe Later
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}