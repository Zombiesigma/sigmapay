'use client';

import { useState, useEffect, useRef, useCallback, type KeyboardEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useAppStore } from '@/store/useAppStore';
import { registerWithEmail, loginWithEmail, resetPassword } from '@/services/firebase';

// ─── Animation Variants ──────────────────────────────────────────────

const pageVariants = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.25, ease: [0.4, 0, 1, 1] } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] },
  }),
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } },
};

// ═══════════════════════════════════════════════════════════════════════
// 1. SplashScreen
// ═══════════════════════════════════════════════════════════════════════

export function SplashScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);

  useEffect(() => {
    const t = setTimeout(() => {
      if (isAuthenticated) {
        setScreen('dashboard');
      } else {
        setScreen('onboarding-1');
      }
    }, 2800);
    return () => clearTimeout(t);
  }, [setScreen, isAuthenticated]);

  return (
    <motion.div
      className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#1e3a8a] via-[#2563eb] to-[#7c3aed]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Animated mesh background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-[20%] left-[10%] w-64 h-64 bg-white/10 rounded-full blur-3xl animate-pulse-soft" />
        <div className="absolute bottom-[20%] right-[10%] w-80 h-80 bg-purple-400/10 rounded-full blur-3xl animate-pulse-soft" style={{ animationDelay: '1.5s' }} />
        <div className="absolute top-[50%] left-[50%] w-40 h-40 bg-blue-300/15 rounded-full blur-2xl animate-float" />
      </div>

      <motion.div
        className="relative z-10 flex flex-col items-center"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Logo */}
        <div className="relative mb-6">
          <div className="w-20 h-20 rounded-2xl bg-white/15 backdrop-blur-xl flex items-center justify-center border border-white/20 shadow-premium">
            <svg className="w-10 h-10 text-white fill-none stroke-white stroke-[3]" viewBox="0 0 100 100">
              <path className="logo-draw" d="M20,80 L50,20 L80,80 M35,50 L65,50" />
            </svg>
          </div>
          <div className="absolute -inset-4 bg-white/10 rounded-3xl blur-xl -z-10" />
        </div>

        {/* Brand */}
        <motion.h1
          className="text-3xl font-extrabold text-white tracking-tight"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          SigmaPay
        </motion.h1>
        <motion.p
          className="text-white/60 text-sm font-medium mt-1 tracking-widest uppercase"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.5 }}
        >
          Smart Financial Ecosystem
        </motion.p>
      </motion.div>

      {/* Bottom loader */}
      <motion.div
        className="absolute bottom-12 flex flex-col items-center gap-3"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.5 }}
      >
        <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        <p className="text-white/40 text-xs tracking-wide">Loading your experience...</p>
      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 2. Onboarding1
// ═══════════════════════════════════════════════════════════════════════

export function Onboarding1() {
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
      {/* Decorative top */}
      <div className="absolute top-0 left-0 right-0 h-[45%] bg-gradient-to-br from-[#1e3a8a] via-[#2563eb] to-[#6d28d9] rounded-b-[2.5rem] overflow-hidden">
        <div className="absolute top-[20%] left-[15%] w-48 h-48 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute bottom-[10%] right-[15%] w-36 h-36 bg-purple-400/15 rounded-full blur-2xl" />
      </div>

      <div className="relative z-10 flex flex-1 flex-col px-6 pt-16">
        {/* Skip */}
        <div className="flex justify-end mb-8">
          <button onClick={() => setScreen('auth-entry')} className="btn-ghost text-sm">
            Skip
          </button>
        </div>

        {/* Illustration area */}
        <motion.div
          className="flex items-center justify-center py-8"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="w-56 h-56 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-elevated">
            <span className="ms text-[80px] text-white">account_balance_wallet</span>
          </div>
        </motion.div>

        {/* Content */}
        <motion.div
          className="flex-1 flex flex-col justify-end pb-6"
          variants={stagger}
          initial="hidden"
          animate="visible"
        >
          <motion.h2 variants={fadeUp} custom={0} className="text-2xl font-bold text-[var(--sp-on-surface)] leading-tight">
            Your Money, <br />
            <span className="text-[var(--sp-primary)]">Your Control</span>
          </motion.h2>
          <motion.p variants={fadeUp} custom={1} className="text-[var(--sp-on-surface-variant)] text-[15px] leading-relaxed mt-3">
            Manage multiple wallets, make instant payments, and track every transaction with real-time insights. All in one secure platform.
          </motion.p>

          {/* Dots indicator */}
          <motion.div variants={fadeUp} custom={2} className="flex gap-2 mt-6 mb-6">
            <div className="w-8 h-2 rounded-full bg-[var(--sp-primary)]" />
            <div className="w-2 h-2 rounded-full bg-[var(--sp-surface-container-high)]" />
            <div className="w-2 h-2 rounded-full bg-[var(--sp-surface-container-high)]" />
          </motion.div>

          {/* CTA */}
          <motion.button
            variants={fadeUp}
            custom={3}
            onClick={() => setScreen('onboarding-2')}
            className="btn-primary w-full flex items-center justify-center gap-2 text-base"
          >
            Next
            <span className="ms text-xl">arrow_forward</span>
          </motion.button>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 3. Onboarding2
// ═══════════════════════════════════════════════════════════════════════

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
      <div className="absolute top-0 left-0 right-0 h-[45%] bg-gradient-to-br from-[#047857] via-[#059669] to-[#2563eb] rounded-b-[2.5rem] overflow-hidden">
        <div className="absolute top-[20%] right-[15%] w-48 h-48 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute bottom-[10%] left-[15%] w-36 h-36 bg-emerald-400/15 rounded-full blur-2xl" />
      </div>

      <div className="relative z-10 flex flex-1 flex-col px-6 pt-16">
        <div className="flex justify-end mb-8">
          <button onClick={() => setScreen('auth-entry')} className="btn-ghost text-sm">
            Skip
          </button>
        </div>

        <motion.div
          className="flex items-center justify-center py-8"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="w-56 h-56 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-elevated">
            <span className="ms text-[80px] text-white">insights</span>
          </div>
        </motion.div>

        <motion.div
          className="flex-1 flex flex-col justify-end pb-6"
          variants={stagger}
          initial="hidden"
          animate="visible"
        >
          <motion.h2 variants={fadeUp} custom={0} className="text-2xl font-bold text-[var(--sp-on-surface)] leading-tight">
            Smart Insights, <br />
            <span className="text-[var(--sp-secondary)]">Smarter Decisions</span>
          </motion.h2>
          <motion.p variants={fadeUp} custom={1} className="text-[var(--sp-on-surface-variant)] text-[15px] leading-relaxed mt-3">
            AI-powered analytics, spending patterns, and personalized recommendations to help you grow your wealth effortlessly.
          </motion.p>

          <motion.div variants={fadeUp} custom={2} className="flex gap-2 mt-6 mb-6">
            <div className="w-2 h-2 rounded-full bg-[var(--sp-surface-container-high)]" />
            <div className="w-8 h-2 rounded-full bg-[var(--sp-secondary)]" />
            <div className="w-2 h-2 rounded-full bg-[var(--sp-surface-container-high)]" />
          </motion.div>

          <motion.button
            variants={fadeUp}
            custom={3}
            onClick={() => setScreen('auth-entry')}
            className="btn-primary w-full flex items-center justify-center gap-2 text-base"
            style={{ background: 'var(--sp-secondary)', boxShadow: '0 2px 8px rgba(5, 150, 105, 0.3)' }}
          >
            Get Started
            <span className="ms text-xl">arrow_forward</span>
          </motion.button>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 4. AuthEntry
// ═══════════════════════════════════════════════════════════════════════

export function AuthEntry() {
  const setScreen = useAppStore((s) => s.setScreen);

  return (
    <motion.div
      className="relative flex min-h-dvh flex-col items-center justify-center bg-[var(--sp-surface)] px-6"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Background decorative elements */}
      <div className="pointer-events-none absolute top-[10%] right-[-10%] w-[300px] h-[300px] bg-[var(--sp-primary)] opacity-[0.04] rounded-full blur-[80px]" />
      <div className="pointer-events-none absolute bottom-[10%] left-[-10%] w-[300px] h-[300px] bg-[var(--sp-tertiary)] opacity-[0.04] rounded-full blur-[80px]" />

      <motion.div className="w-full max-w-sm flex flex-col items-center" variants={stagger} initial="hidden" animate="visible">
        {/* Logo */}
        <motion.div variants={fadeUp} custom={0} className="mb-4">
          <div className="w-16 h-16 rounded-2xl bg-[var(--sp-primary)] flex items-center justify-center shadow-premium">
            <svg className="w-8 h-8 text-white fill-none stroke-white stroke-[3]" viewBox="0 0 100 100">
              <path d="M20,80 L50,20 L80,80 M35,50 L65,50" />
            </svg>
          </div>
        </motion.div>

        <motion.h1 variants={fadeUp} custom={1} className="text-2xl font-bold text-[var(--sp-on-surface)]">
          Welcome to SigmaPay
        </motion.h1>
        <motion.p variants={fadeUp} custom={2} className="text-[var(--sp-on-surface-variant)] text-sm mt-2 text-center">
          Your smart financial ecosystem
        </motion.p>

        {/* Login Button */}
        <motion.button
          variants={fadeUp}
          custom={3}
          onClick={() => setScreen('login')}
          className="btn-primary w-full mt-10 flex items-center justify-center gap-2"
        >
          <span className="ms text-xl ms-filled">login</span>
          Sign In
        </motion.button>

        {/* Register Button */}
        <motion.button
          variants={fadeUp}
          custom={4}
          onClick={() => setScreen('register')}
          className="btn-secondary w-full mt-3 flex items-center justify-center gap-2"
        >
          <span className="ms text-xl">person_add</span>
          Create Account
        </motion.button>

        {/* Divider */}
        <motion.div variants={fadeUp} custom={5} className="flex items-center gap-4 w-full mt-8 mb-4">
          <div className="flex-1 h-px bg-[var(--sp-outline-variant)]" />
          <span className="text-xs text-[var(--sp-on-surface-muted)] font-medium">or continue with</span>
          <div className="flex-1 h-px bg-[var(--sp-outline-variant)]" />
        </motion.div>

        {/* Social Auth */}
        <motion.div variants={fadeUp} custom={6} className="flex gap-3 w-full">
          <button className="flex-1 rounded-2xl bg-[var(--sp-surface-container-lowest)] border border-[var(--sp-outline-variant)] flex items-center justify-center gap-2.5 py-3.5 hover-lift touch-feedback">
            <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
            <span className="text-sm font-medium text-[var(--sp-on-surface)]">Google</span>
          </button>
          <button className="flex-1 rounded-2xl bg-[var(--sp-surface-container-lowest)] border border-[var(--sp-outline-variant)] flex items-center justify-center gap-2.5 py-3.5 hover-lift touch-feedback">
            <span className="ms text-[20px] text-[#07C160]">smartphone</span>
            <span className="text-sm font-medium text-[var(--sp-on-surface)]">Phone</span>
          </button>
        </motion.div>

        {/* Terms */}
        <motion.p variants={fadeUp} custom={7} className="text-[11px] text-[var(--sp-on-surface-muted)] text-center mt-8 leading-relaxed px-4">
          By continuing, you agree to our{' '}
          <button onClick={() => setScreen('terms-of-service')} className="text-[var(--sp-primary)] font-medium underline-offset-2 hover:underline">
            Terms of Service
          </button>{' '}
          and{' '}
          <button onClick={() => setScreen('privacy-policy')} className="text-[var(--sp-primary)] font-medium underline-offset-2 hover:underline">
            Privacy Policy
          </button>
        </motion.p>
      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 5. LoginScreen
// ═══════════════════════════════════════════════════════════════════════

export function LoginScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!email || !password) { setError('Please fill in all fields'); return; }
    setLoading(true);
    setError('');
    try {
      await loginWithEmail(email, password);
      toast.success('Welcome back!');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Login failed';
      if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
        setError('Invalid email or password');
      } else if (msg.includes('user-not-found')) {
        setError('Account not found');
      } else if (msg.includes('too-many-requests')) {
        setError('Too many attempts. Please try again later.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div className="flex min-h-dvh flex-col bg-[var(--sp-surface)]" variants={pageVariants} initial="initial" animate="animate" exit="exit">
      {/* Header */}
      <div className="flex items-center px-5 pt-5 pb-2">
        <button onClick={goBack} className="touch-feedback w-10 h-10 rounded-xl bg-[var(--sp-surface-container-low)] flex items-center justify-center" aria-label="Back">
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
      </div>

      <motion.div className="flex-1 flex flex-col px-6 pt-4" variants={stagger} initial="hidden" animate="visible">
        <motion.h1 variants={fadeUp} custom={0} className="text-[28px] font-bold text-[var(--sp-on-surface)] leading-tight">
          Sign In
        </motion.h1>
        <motion.p variants={fadeUp} custom={1} className="text-[var(--sp-on-surface-variant)] text-[15px] mt-1.5">
          Welcome back! Enter your credentials.
        </motion.p>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -8, height: 0 }}
              className="mt-5 rounded-xl bg-[var(--sp-error-container)] border border-[var(--sp-error)]/20 px-4 py-3 flex items-center gap-2"
            >
              <span className="ms text-lg text-[var(--sp-error)]">error</span>
              <p className="text-sm text-[var(--sp-on-error-container)]">{error}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form */}
        <motion.div variants={fadeUp} custom={2} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--sp-on-surface)] mb-1.5">Email</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 ms text-[var(--sp-on-surface-muted)]">mail</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-premium pl-11"
                autoComplete="email"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--sp-on-surface)] mb-1.5">Password</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 ms text-[var(--sp-on-surface-muted)]">lock</span>
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-premium pl-11 pr-11"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 touch-feedback rounded-lg hover:bg-[var(--sp-surface-container)]"
              >
                <span className="ms text-[var(--sp-on-surface-muted)]">{showPass ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Forgot Password */}
        <motion.div variants={fadeUp} custom={3} className="flex justify-end mt-3">
          <button onClick={() => setScreen('forgot-password')} className="text-sm font-medium text-[var(--sp-primary)] hover:underline underline-offset-2">
            Forgot Password?
          </button>
        </motion.div>

        {/* CTA */}
        <motion.button
          variants={fadeUp}
          custom={4}
          onClick={handleLogin}
          disabled={loading}
          className="btn-primary w-full mt-8 flex items-center justify-center gap-2"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              Sign In
              <span className="ms text-xl">arrow_forward</span>
            </>
          )}
        </motion.button>

        {/* Divider */}
        <motion.div variants={fadeUp} custom={5} className="flex items-center gap-3 mt-6 mb-4">
          <div className="flex-1 h-px bg-[var(--sp-outline-variant)]" />
          <span className="text-xs text-[var(--sp-on-surface-muted)]">or</span>
          <div className="flex-1 h-px bg-[var(--sp-outline-variant)]" />
        </motion.div>

        {/* Social */}
        <motion.div variants={fadeUp} custom={6} className="flex gap-3">
          <button className="flex-1 rounded-2xl bg-[var(--sp-surface-container-lowest)] border border-[var(--sp-outline-variant)] flex items-center justify-center gap-2.5 py-3 hover-lift touch-feedback">
            <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          </button>
          <button className="flex-1 rounded-2xl bg-[var(--sp-surface-container-lowest)] border border-[var(--sp-outline-variant)] flex items-center justify-center gap-2.5 py-3 hover-lift touch-feedback">
            <span className="ms text-[20px] text-[#07C160]">smartphone</span>
          </button>
        </motion.div>

        {/* Register link */}
        <motion.p variants={fadeUp} custom={7} className="text-center text-sm text-[var(--sp-on-surface-variant)] mt-6 pb-6">
          Don&apos;t have an account?{' '}
          <button onClick={() => setScreen('register')} className="font-semibold text-[var(--sp-primary)] hover:underline underline-offset-2">
            Sign Up
          </button>
        </motion.p>
      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 6. RegisterScreen
// ═══════════════════════════════════════════════════════════════════════

export function RegisterScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);

  const handleRegister = async () => {
    if (!fullName || !email || !phone || !password) { setError('Please fill in all fields'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }
    if (!agreeTerms) { setError('Please agree to the terms'); return; }
    setLoading(true);
    setError('');
    try {
      await registerWithEmail(email, password, fullName, phone);
      setScreen('pin-entry');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Registration failed';
      if (msg.includes('email-already-in-use')) {
        setError('Email already registered');
      } else if (msg.includes('weak-password')) {
        setError('Password is too weak');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div className="flex min-h-dvh flex-col bg-[var(--sp-surface)]" variants={pageVariants} initial="initial" animate="animate" exit="exit">
      <div className="flex items-center px-5 pt-5 pb-2">
        <button onClick={goBack} className="touch-feedback w-10 h-10 rounded-xl bg-[var(--sp-surface-container-low)] flex items-center justify-center" aria-label="Back">
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
      </div>

      <motion.div className="flex-1 flex flex-col px-6 pt-4 pb-8 overflow-y-auto no-scrollbar" variants={stagger} initial="hidden" animate="visible">
        <motion.h1 variants={fadeUp} custom={0} className="text-[28px] font-bold text-[var(--sp-on-surface)] leading-tight">
          Create Account
        </motion.h1>
        <motion.p variants={fadeUp} custom={1} className="text-[var(--sp-on-surface-variant)] text-[15px] mt-1.5">
          Start your financial journey today.
        </motion.p>

        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0, y: -8, height: 0 }} animate={{ opacity: 1, y: 0, height: 'auto' }} exit={{ opacity: 0, y: -8, height: 0 }}
              className="mt-5 rounded-xl bg-[var(--sp-error-container)] border border-[var(--sp-error)]/20 px-4 py-3 flex items-center gap-2">
              <span className="ms text-lg text-[var(--sp-error)]">error</span>
              <p className="text-sm text-[var(--sp-on-error-container)]">{error}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div variants={fadeUp} custom={2} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--sp-on-surface)] mb-1.5">Full Name</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 ms text-[var(--sp-on-surface-muted)]">person</span>
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="John Doe" className="input-premium pl-11" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--sp-on-surface)] mb-1.5">Email</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 ms text-[var(--sp-on-surface-muted)]">mail</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input-premium pl-11" autoComplete="email" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--sp-on-surface)] mb-1.5">Phone Number</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 ms text-[var(--sp-on-surface-muted)]">phone</span>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+62 812 3456 7890" className="input-premium pl-11" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--sp-on-surface)] mb-1.5">Password</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 ms text-[var(--sp-on-surface-muted)]">lock</span>
              <input type={showPass ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 characters" className="input-premium pl-11 pr-11" autoComplete="new-password" />
              <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 touch-feedback rounded-lg hover:bg-[var(--sp-surface-container)]">
                <span className="ms text-[var(--sp-on-surface-muted)]">{showPass ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
            {/* Password strength indicator */}
            {password.length > 0 && (
              <div className="flex gap-1 mt-2">
                {[
                  password.length >= 8,
                  /[A-Z]/.test(password),
                  /[0-9]/.test(password),
                  /[^A-Za-z0-9]/.test(password),
                ].map((met, i) => (
                  <div key={i} className={`flex-1 h-1 rounded-full transition-colors duration-300 ${met ? 'bg-[var(--sp-primary)]' : 'bg-[var(--sp-surface-container)]'}`} />
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Terms checkbox */}
        <motion.div variants={fadeUp} custom={3} className="flex items-start gap-3 mt-5">
          <button
            type="button"
            onClick={() => setAgreeTerms(!agreeTerms)}
            className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all duration-200 shrink-0 ${
              agreeTerms ? 'bg-[var(--sp-primary)] border-[var(--sp-primary)]' : 'border-[var(--sp-outline)]'
            }`}
          >
            {agreeTerms && <span className="ms text-[14px] text-white ms-filled">check</span>}
          </button>
          <p className="text-[13px] text-[var(--sp-on-surface-variant)] leading-relaxed">
            I agree to the{' '}
            <button onClick={() => setScreen('terms-of-service')} className="text-[var(--sp-primary)] font-medium hover:underline">Terms of Service</button>
            {' '}and{' '}
            <button onClick={() => setScreen('privacy-policy')} className="text-[var(--sp-primary)] font-medium hover:underline">Privacy Policy</button>
          </p>
        </motion.div>

        <motion.button
          variants={fadeUp}
          custom={4}
          onClick={handleRegister}
          disabled={loading}
          className="btn-primary w-full mt-7 flex items-center justify-center gap-2"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              Create Account
              <span className="ms text-xl">arrow_forward</span>
            </>
          )}
        </motion.button>

        <motion.p variants={fadeUp} custom={5} className="text-center text-sm text-[var(--sp-on-surface-variant)] mt-5">
          Already have an account?{' '}
          <button onClick={() => setScreen('login')} className="font-semibold text-[var(--sp-primary)] hover:underline underline-offset-2">Sign In</button>
        </motion.p>
      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 7. ForgotPasswordScreen
// ═══════════════════════════════════════════════════════════════════════

export function ForgotPasswordScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!email) { setError('Please enter your email'); return; }
    setLoading(true);
    setError('');
    try {
      await resetPassword(email);
      setSent(true);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to send reset email';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div className="flex min-h-dvh flex-col bg-[var(--sp-surface)]" variants={pageVariants} initial="initial" animate="animate" exit="exit">
      <div className="flex items-center px-5 pt-5 pb-2">
        <button onClick={goBack} className="touch-feedback w-10 h-10 rounded-xl bg-[var(--sp-surface-container-low)] flex items-center justify-center" aria-label="Back">
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
      </div>

      <motion.div className="flex-1 flex flex-col items-center px-6 pt-8" variants={stagger} initial="hidden" animate="visible">
        {!sent ? (
          <>
            <motion.div variants={fadeUp} custom={0} className="w-20 h-20 rounded-full bg-[var(--sp-primary-container)] flex items-center justify-center mb-6">
              <span className="ms text-4xl text-[var(--sp-primary)] ms-filled">lock_reset</span>
            </motion.div>
            <motion.h1 variants={fadeUp} custom={1} className="text-2xl font-bold text-[var(--sp-on-surface)]">Forgot Password?</motion.h1>
            <motion.p variants={fadeUp} custom={2} className="text-[var(--sp-on-surface-variant)] text-[15px] mt-2 text-center leading-relaxed">
              No worries! Enter your email and we&apos;ll send you a reset link.
            </motion.p>

            <AnimatePresence>
              {error && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                  className="mt-6 w-full rounded-xl bg-[var(--sp-error-container)] border border-[var(--sp-error)]/20 px-4 py-3 flex items-center gap-2">
                  <span className="ms text-lg text-[var(--sp-error)]">error</span>
                  <p className="text-sm text-[var(--sp-on-error-container)]">{error}</p>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.div variants={fadeUp} custom={3} className="w-full mt-6">
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 ms text-[var(--sp-on-surface-muted)]">mail</span>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input-premium pl-11" />
              </div>
            </motion.div>

            <motion.button variants={fadeUp} custom={4} onClick={handleSubmit} disabled={loading} className="btn-primary w-full mt-6 flex items-center justify-center gap-2">
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Send Reset Link'}
            </motion.button>
          </>
        ) : (
          <motion.div className="flex flex-col items-center text-center" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
            <motion.div className="w-20 h-20 rounded-full bg-[var(--sp-success-container)] flex items-center justify-center mb-6" initial={{ scale: 0 }} animate={{ scale: 1, transition: { type: 'spring', delay: 0.2 } }}>
              <span className="ms text-4xl text-[var(--sp-success)] ms-filled">check_circle</span>
            </motion.div>
            <h2 className="text-2xl font-bold text-[var(--sp-on-surface)]">Email Sent!</h2>
            <p className="text-[var(--sp-on-surface-variant)] text-[15px] mt-2 leading-relaxed max-w-[280px]">
              Check your inbox at <span className="font-semibold text-[var(--sp-on-surface)]">{email}</span> and follow the instructions to reset your password.
            </p>
            <button onClick={() => setScreen('login')} className="btn-primary w-full mt-8">Back to Sign In</button>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 8. OtpVerifyScreen
// ═══════════════════════════════════════════════════════════════════════

export function OtpVerifyScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) value = value[value.length - 1];
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setError('');
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length !== 6) { setError('Please enter the full 6-digit code'); return; }
    setLoading(true);
    // Simulated verification - in production this would call Firebase
    await new Promise((r) => setTimeout(r, 1500));
    setLoading(false);
    toast.success('Verification successful!');
    setScreen('pin-entry');
  };

  return (
    <motion.div className="flex min-h-dvh flex-col bg-[var(--sp-surface)]" variants={pageVariants} initial="initial" animate="animate" exit="exit">
      <div className="flex items-center px-5 pt-5 pb-2">
        <button onClick={goBack} className="touch-feedback w-10 h-10 rounded-xl bg-[var(--sp-surface-container-low)] flex items-center justify-center" aria-label="Back">
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
      </div>

      <motion.div className="flex-1 flex flex-col items-center px-6 pt-8" variants={stagger} initial="hidden" animate="visible">
        <motion.div variants={fadeUp} custom={0} className="w-20 h-20 rounded-full bg-[var(--sp-primary-container)] flex items-center justify-center mb-6">
          <span className="ms text-4xl text-[var(--sp-primary)] ms-filled">verified_user</span>
        </motion.div>
        <motion.h1 variants={fadeUp} custom={1} className="text-2xl font-bold text-[var(--sp-on-surface)] text-center">
          Verify Your Email
        </motion.h1>
        <motion.p variants={fadeUp} custom={2} className="text-[var(--sp-on-surface-variant)] text-[15px] mt-2 text-center leading-relaxed max-w-[300px]">
          We sent a 6-digit verification code to your email address.
        </motion.p>

        {/* OTP Inputs */}
        <motion.div variants={fadeUp} custom={3} className="flex gap-3 mt-8">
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
              className={`w-12 h-14 rounded-xl text-center text-xl font-bold outline-none transition-all duration-200 ${
                digit
                  ? 'bg-[var(--sp-primary)] text-white shadow-premium scale-105'
                  : 'bg-[var(--sp-surface-container-low)] text-[var(--sp-on-surface)] border border-[var(--sp-outline-variant)] focus:border-[var(--sp-primary)] focus:ring-2 focus:ring-[var(--sp-primary)]/20'
              }`}
            />
          ))}
        </motion.div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm text-[var(--sp-error)] mt-4">
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        {/* Resend */}
        <motion.p variants={fadeUp} custom={4} className="text-sm text-[var(--sp-on-surface-variant)] mt-6">
          Didn&apos;t receive the code?{' '}
          <button className="font-semibold text-[var(--sp-primary)] hover:underline">Resend</button>
        </motion.p>

        <motion.button variants={fadeUp} custom={5} onClick={handleVerify} disabled={loading} className="btn-primary w-full mt-8 flex items-center justify-center gap-2">
          {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : (
            <>Verify <span className="ms text-xl">arrow_forward</span></>
          )}
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 9. PinEntryScreen
// ═══════════════════════════════════════════════════════════════════════

export function PinEntryScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const [pin, setPin] = useState('');
  const [step, setStep] = useState<'create' | 'confirm'>('create');
  const [firstPin, setFirstPin] = useState('');
  const [error, setError] = useState('');

  const handleKeyPress = useCallback((key: string) => {
    if (key === 'delete') {
      setPin((p) => p.slice(0, -1));
      setError('');
      return;
    }
    if (pin.length >= 6) return;
    const newPin = pin + key;
    setPin(newPin);
    setError('');

    if (step === 'create' && newPin.length === 6) {
      setTimeout(() => {
        setFirstPin(newPin);
        setPin('');
        setStep('confirm');
      }, 300);
    } else if (step === 'confirm' && newPin.length === 6) {
      setTimeout(() => {
        if (newPin === firstPin) {
          toast.success('PIN set successfully!');
          setScreen('biometric-setup');
        } else {
          setError('PINs do not match. Try again.');
          setPin('');
          setStep('create');
          setFirstPin('');
        }
      }, 300);
    }
  }, [pin, step, firstPin, setScreen]);

  return (
    <motion.div className="flex min-h-dvh flex-col bg-[var(--sp-surface)]" variants={pageVariants} initial="initial" animate="animate" exit="exit">
      <div className="flex-1 flex flex-col items-center px-6 pt-12">
        <motion.div
          className="w-16 h-16 rounded-full bg-[var(--sp-primary-container)] flex items-center justify-center mb-6"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.2 }}
        >
          <span className="ms text-3xl text-[var(--sp-primary)] ms-filled">fingerprint</span>
        </motion.div>

        <motion.h1 className="text-2xl font-bold text-[var(--sp-on-surface)]" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          {step === 'create' ? 'Create Your PIN' : 'Confirm Your PIN'}
        </motion.h1>
        <motion.p className="text-[var(--sp-on-surface-variant)] text-[15px] mt-1.5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
          {step === 'create' ? 'Enter a 6-digit PIN for secure access' : 'Re-enter your PIN to confirm'}
        </motion.p>

        {/* PIN Dots */}
        <motion.div className="flex gap-4 mt-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={`pin-dot ${i < pin.length ? 'active' : ''}`} />
          ))}
        </motion.div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm text-[var(--sp-error)] mt-5">
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Numpad */}
      <div className="px-8 pb-10">
        <div className="grid grid-cols-3 gap-3 max-w-[300px] mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'delete'].map((key) => {
            if (key === '') return <div key="empty" />;
            return (
              <button
                key={key}
                onClick={() => handleKeyPress(key)}
                className={`touch-feedback-lg aspect-square rounded-2xl flex flex-col items-center justify-center transition-all duration-150 ${
                  key === 'delete'
                    ? 'bg-[var(--sp-surface-container-low)] text-[var(--sp-on-surface-variant)]'
                    : 'bg-[var(--sp-surface-container-lowest)] text-[var(--sp-on-surface)] border border-[var(--sp-outline-variant)] hover:bg-[var(--sp-surface-container-low)] active:bg-[var(--sp-surface-container)]'
                }`}
              >
                {key === 'delete' ? (
                  <span className="ms text-2xl">backspace</span>
                ) : (
                  <span className="text-2xl font-semibold">{key}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 10. BiometricSetupScreen
// ═══════════════════════════════════════════════════════════════════════

export function BiometricSetupScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const [setup, setSetup] = useState(false);

  const handleSetup = async () => {
    setSetup(true);
    await new Promise((r) => setTimeout(r, 2000));
    toast.success('Biometric authentication enabled!');
    setScreen('dashboard');
  };

  const handleSkip = () => {
    setScreen('dashboard');
  };

  return (
    <motion.div className="flex min-h-dvh flex-col items-center bg-[var(--sp-surface)] px-6" variants={pageVariants} initial="initial" animate="animate" exit="exit">
      <motion.div className="flex-1 flex flex-col items-center justify-center pt-8" variants={stagger} initial="hidden" animate="visible">
        <motion.div variants={fadeUp} custom={0} className="relative mb-8">
          {/* Pulse rings */}
          <div className="absolute inset-[-20px] rounded-full border-2 border-[var(--sp-primary)]/20 biometric-pulse" />
          <div className="absolute inset-[-40px] rounded-full border border-[var(--sp-primary)]/10 biometric-pulse" style={{ animationDelay: '0.5s' }} />

          <div className="w-28 h-28 rounded-full bg-gradient-to-br from-[var(--sp-primary)] to-[var(--sp-tertiary)] flex items-center justify-center shadow-premium">
            <span className="ms text-[52px] text-white ms-filled">fingerprint</span>
          </div>
        </motion.div>

        <motion.h1 variants={fadeUp} custom={1} className="text-2xl font-bold text-[var(--sp-on-surface)] text-center">
          Enable Biometric Login
        </motion.h1>
        <motion.p variants={fadeUp} custom={2} className="text-[var(--sp-on-surface-variant)] text-[15px] mt-2 text-center leading-relaxed max-w-[300px]">
          Use your fingerprint or face recognition for faster, more secure access to your account.
        </motion.p>

        {/* Benefits */}
        <motion.div variants={fadeUp} custom={3} className="w-full max-w-sm mt-8 space-y-3">
          {[
            { icon: 'speed', title: 'Instant Access', desc: 'Log in with a single touch' },
            { icon: 'shield', title: 'Enhanced Security', desc: 'Biometric data never leaves your device' },
            { icon: 'lock', title: 'PIN Backup', desc: 'Always have your PIN as a backup method' },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-4 p-4 rounded-xl bg-[var(--sp-surface-container-low)]">
              <div className="w-10 h-10 rounded-xl bg-[var(--sp-primary-container)] flex items-center justify-center shrink-0">
                <span className="ms text-[var(--sp-primary)]">{item.icon}</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--sp-on-surface)]">{item.title}</p>
                <p className="text-xs text-[var(--sp-on-surface-muted)]">{item.desc}</p>
              </div>
            </div>
          ))}
        </motion.div>
      </motion.div>

      <motion.div variants={fadeUp} custom={4} className="w-full max-w-sm pb-8 space-y-3" initial="hidden" animate="visible">
        <button onClick={handleSetup} disabled={setup} className="btn-primary w-full flex items-center justify-center gap-2">
          {setup ? (
            <>
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Setting up...
            </>
          ) : (
            <>
              <span className="ms text-xl ms-filled">fingerprint</span>
              Enable Biometric
            </>
          )}
        </button>
        <button onClick={handleSkip} className="btn-ghost w-full text-center py-3.5">
          Maybe Later
        </button>
      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// 11. AuthenticatorSetupScreen
// ═══════════════════════════════════════════════════════════════════════

export function AuthenticatorSetupScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const goBack = useAppStore((s) => s.goBack);
  const [step, setStep] = useState<'info' | 'code'>('info');
  const [code, setCode] = useState('');

  return (
    <motion.div className="flex min-h-dvh flex-col bg-[var(--sp-surface)]" variants={pageVariants} initial="initial" animate="animate" exit="exit">
      <div className="flex items-center px-5 pt-5 pb-2">
        <button onClick={goBack} className="touch-feedback w-10 h-10 rounded-xl bg-[var(--sp-surface-container-low)] flex items-center justify-center" aria-label="Back">
          <span className="ms text-[var(--sp-on-surface)]">arrow_back</span>
        </button>
      </div>

      <motion.div className="flex-1 flex flex-col px-6 pt-8" variants={stagger} initial="hidden" animate="visible">
        <motion.div variants={fadeUp} custom={0} className="w-16 h-16 rounded-2xl bg-[var(--sp-tertiary-container)] flex items-center justify-center mb-6">
          <span className="ms text-3xl text-[var(--sp-tertiary)] ms-filled">key</span>
        </motion.div>

        <motion.h1 variants={fadeUp} custom={1} className="text-2xl font-bold text-[var(--sp-on-surface)]">
          Two-Factor Authentication
        </motion.h1>
        <motion.p variants={fadeUp} custom={2} className="text-[var(--sp-on-surface-variant)] text-[15px] mt-2 leading-relaxed">
          Add an extra layer of security to your account using an authenticator app.
        </motion.p>

        <motion.div variants={fadeUp} custom={3} className="mt-6 space-y-3">
          {[
            { num: '1', text: 'Download Google Authenticator or Authy from your app store' },
            { num: '2', text: 'Scan the QR code shown below with the app' },
            { num: '3', text: 'Enter the 6-digit code from the app to verify' },
          ].map((item) => (
            <div key={item.num} className="flex items-start gap-4 p-4 rounded-xl bg-[var(--sp-surface-container-low)]">
              <div className="w-7 h-7 rounded-full bg-[var(--sp-primary)] text-white text-sm font-bold flex items-center justify-center shrink-0">
                {item.num}
              </div>
              <p className="text-sm text-[var(--sp-on-surface-variant)] leading-relaxed pt-0.5">{item.text}</p>
            </div>
          ))}
        </motion.div>

        {/* QR Code placeholder */}
        <motion.div variants={fadeUp} custom={4} className="mt-6 flex justify-center">
          <div className="w-48 h-48 rounded-2xl bg-white border-2 border-dashed border-[var(--sp-outline)] flex flex-col items-center justify-center gap-2">
            <span className="ms text-4xl text-[var(--sp-on-surface-muted)]">qr_code_2</span>
            <span className="text-xs text-[var(--sp-on-surface-muted)]">QR Code</span>
          </div>
        </motion.div>

        <motion.div variants={fadeUp} custom={5} className="mt-6">
          <label className="block text-sm font-medium text-[var(--sp-on-surface)] mb-1.5">Verification Code</label>
          <input type="text" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="000000" className="input-premium text-center text-xl tracking-[0.3em] font-mono" />
        </motion.div>
      </motion.div>

      <motion.div variants={fadeUp} custom={6} className="px-6 pb-8" initial="hidden" animate="visible">
        <button onClick={() => { toast.success('2FA enabled!'); setScreen('security'); }} className="btn-primary w-full flex items-center justify-center gap-2">
          <span className="ms text-xl ms-filled">verified</span>
          Verify & Enable
        </button>
      </motion.div>
    </motion.div>
  );
}