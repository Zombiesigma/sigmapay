'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useAppStore } from '@/store/useAppStore';
import {
  markNotificationRead,
  markAllNotificationsRead,
  formatCurrency,
  logoutUser,
  updateUserProfile,
} from '@/services/firebase';
import type { AppScreen, ChatMessage, Notification as AppNotification } from '@/types';

// ─── Animation Variants ──────────────────────────────────────────────

const pageVariants = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.25, ease: [0.4, 0, 1, 1] } },
};

const fadeUpVariants = {
  hidden: { opacity: 0, y: 24 },
  animate: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] },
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

function relativeTime(dateStr: string): string {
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

function getNotifIcon(type: AppNotification['type']): { icon: string; bg: string; color: string } {
  switch (type) {
    case 'transfer':
      return { icon: 'swap_horiz', bg: 'bg-emerald-100 dark:bg-emerald-900/40', color: 'text-emerald-600 dark:text-emerald-400' };
    case 'payment':
      return { icon: 'receipt_long', bg: 'bg-orange-100 dark:bg-orange-900/40', color: 'text-orange-600 dark:text-orange-400' };
    case 'topup':
      return { icon: 'add_circle', bg: 'bg-sky-100 dark:bg-sky-900/40', color: 'text-sky-600 dark:text-sky-400' };
    case 'promo':
      return { icon: 'local_offer', bg: 'bg-amber-100 dark:bg-amber-900/40', color: 'text-amber-600 dark:text-amber-400' };
    case 'investment':
      return { icon: 'trending_up', bg: 'bg-teal-100 dark:bg-teal-900/40', color: 'text-teal-600 dark:text-teal-400' };
    case 'security':
      return { icon: 'shield', bg: 'bg-red-100 dark:bg-red-900/40', color: 'text-red-600 dark:text-red-400' };
    case 'ai_suggestion':
      return { icon: 'psychology', bg: 'bg-purple-100 dark:bg-purple-900/40', color: 'text-purple-600 dark:text-purple-400' };
    default:
      return { icon: 'notifications', bg: 'bg-gray-100 dark:bg-gray-800', color: 'text-gray-600 dark:text-gray-400' };
  }
}

function SigmaIcon({ size = 20, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
      <path
        d="M25 15 L75 15 L50 50 L75 85 L25 85 L50 50 Z"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

// ─── Shared Sub-Components ──────────────────────────────────────────

function ScreenHeader({
  title,
  onBack,
  rightAction,
}: {
  title: string;
  onBack: () => void;
  rightAction?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 glass-strong px-4 pb-3 pt-3">
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="btn-ghost flex h-10 w-10 items-center justify-center rounded-full"
          aria-label="Go back"
        >
          <span className="ms" style={{ color: 'var(--sp-on-surface)' }}>arrow_back</span>
        </button>
        <h1 className="flex-1 text-lg font-bold" style={{ color: 'var(--sp-on-surface)' }}>
          {title}
        </h1>
        {rightAction}
      </div>
    </header>
  );
}

function MenuSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <motion.div variants={fadeUpVariants} initial="hidden" animate="visible" className="mb-2">
      <p
        className="mb-1.5 px-1 text-xs font-semibold uppercase tracking-wider"
        style={{ color: 'var(--sp-on-surface-variant)' }}
      >
        {title}
      </p>
      <div className="card-premium shadow-premium overflow-hidden rounded-2xl">
        {children}
      </div>
    </motion.div>
  );
}

function MenuItem({
  icon,
  label,
  trailing,
  onClick,
  danger,
}: {
  icon: string;
  label: string;
  trailing?: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className="touch-feedback hover-lift flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors"
      style={danger ? { color: 'var(--sp-error)' } : { color: 'var(--sp-on-surface)' }}
    >
      <span
        className={`ms ${danger ? 'ms-filled' : ''}`}
        style={danger ? { color: 'var(--sp-error)' } : { color: 'var(--sp-on-surface-variant)' }}
      >
        {icon}
      </span>
      <span className="flex-1 text-sm font-medium">{label}</span>
      {trailing || (
        <span className="ms text-[var(--sp-outline)]" style={{ fontSize: 18 }}>
          chevron_right
        </span>
      )}
    </button>
  );
}

function ToggleItem({
  icon,
  label,
  checked,
  onChange,
  description,
}: {
  icon: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  description?: string;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span className="ms" style={{ color: 'var(--sp-on-surface-variant)' }}>
        {icon}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium" style={{ color: 'var(--sp-on-surface)' }}>
          {label}
        </p>
        {description && (
          <p className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
            {description}
          </p>
        )}
      </div>
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="touch-feedback relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200"
        style={{
          backgroundColor: checked ? 'var(--sp-primary)' : 'var(--sp-outline-variant)',
        }}
      >
        <motion.div
          className="absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-medium"
          animate={{ left: checked ? 22 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        />
      </button>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// 1. PROFILE SCREEN
// ═══════════════════════════════════════════════════════════════════

export function ProfileScreen() {
  const currentUser = useAppStore((s) => s.currentUser);
  const setScreen = useAppStore((s) => s.setScreen);
  const wallets = useAppStore((s) => s.wallets);
  const transactions = useAppStore((s) => s.transactions);
  const investments = useAppStore((s) => s.investments);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logoutUser();
      setScreen('auth-entry');
    } catch {
      toast.error('Failed to log out');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const kycBadge = useMemo(() => {
    switch (currentUser?.kycStatus) {
      case 'verified':
        return { label: 'Verified', bg: 'bg-emerald-100 dark:bg-emerald-900/40', color: 'text-emerald-700 dark:text-emerald-300', icon: 'verified_user' };
      case 'pending':
        return { label: 'Pending', bg: 'bg-amber-100 dark:bg-amber-900/40', color: 'text-amber-700 dark:text-amber-300', icon: 'schedule' };
      case 'rejected':
        return { label: 'Rejected', bg: 'bg-red-100 dark:bg-red-900/40', color: 'text-red-700 dark:text-red-300', icon: 'error_outline' };
      default:
        return { label: 'Not Verified', bg: 'bg-gray-100 dark:bg-gray-800', color: 'text-gray-500 dark:text-gray-400', icon: 'error_outline' };
    }
  }, [currentUser?.kycStatus]);

  const initials = useMemo(() => {
    return currentUser?.fullName
      ? currentUser.fullName
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2)
          .toUpperCase()
      : '?';
  }, [currentUser?.fullName]);

  const stats = useMemo(() => ({
    wallets: wallets?.length ?? 0,
    transactions: transactions?.length ?? 0,
    investments: investments?.length ?? 0,
  }), [wallets, transactions, investments]);

  if (!currentUser) {
    return (
      <motion.div
        className="flex min-h-dvh items-center justify-center bg-[var(--sp-surface)] pb-24"
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        <div className="flex flex-col items-center gap-3">
          <div
            className="flex h-20 w-20 items-center justify-center rounded-full"
            style={{ background: 'var(--sp-surface-container)' }}
          >
            <span className="ms" style={{ fontSize: 36, color: 'var(--sp-outline)' }}>person_off</span>
          </div>
          <p className="text-sm font-medium" style={{ color: 'var(--sp-on-surface-variant)' }}>
            No user profile loaded
          </p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="no-scrollbar min-h-dvh bg-[var(--sp-surface)] pb-24"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Header */}
      <header className="sticky top-0 z-30 glass-strong px-4 pb-3 pt-3">
        <div className="flex items-center justify-center">
          <h1 className="text-lg font-bold" style={{ color: 'var(--sp-on-surface)' }}>
            Profile
          </h1>
        </div>
      </header>

      <div className="custom-scrollbar mx-auto max-w-lg overflow-y-auto px-4 pb-8 pt-4" style={{ maxHeight: 'calc(100dvh - 56px)' }}>
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-4"
        >
          {/* Avatar & Info Card */}
          <motion.div variants={fadeUpVariants} custom={0}>
            <div className="card-premium shadow-premium rounded-2xl p-6 text-center">
              <div className="relative mx-auto mb-4 h-24 w-24">
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName}
                    className="h-24 w-24 rounded-full object-cover shadow-medium"
                    style={{ border: '3px solid var(--sp-primary)' }}
                  />
                ) : (
                  <div
                    className="flex h-24 w-24 items-center justify-center rounded-full text-2xl font-bold text-white shadow-medium"
                    style={{ background: 'linear-gradient(135deg, var(--sp-primary), var(--sp-tertiary))' }}
                  >
                    {initials}
                  </div>
                )}
                <button
                  onClick={() => setScreen('settings')}
                  className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-medium touch-feedback dark:bg-[var(--sp-surface-container-high)]"
                  aria-label="Edit profile"
                >
                  <span className="ms ms-filled" style={{ fontSize: 18, color: 'var(--sp-primary)' }}>
                    edit
                  </span>
                </button>
              </div>

              <h2 className="text-lg font-bold" style={{ color: 'var(--sp-on-surface)' }}>
                {currentUser.fullName}
              </h2>
              <p className="mt-1 text-sm" style={{ color: 'var(--sp-on-surface-variant)' }}>
                {currentUser.email}
              </p>

              {/* KYC Badge */}
              <div className="mt-3 flex justify-center">
                <button
                  onClick={() => setScreen('kyc')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${kycBadge.bg} ${kycBadge.color} touch-feedback`}
                >
                  <span className="ms" style={{ fontSize: 14 }}>{kycBadge.icon}</span>
                  {kycBadge.label}
                </button>
              </div>
            </div>
          </motion.div>

          {/* Stats Row */}
          <motion.div variants={fadeUpVariants} custom={1} className="grid grid-cols-3 gap-3">
            {[
              { label: 'Wallets', value: stats.wallets, icon: 'account_balance_wallet' },
              { label: 'Transactions', value: stats.transactions, icon: 'receipt_long' },
              { label: 'Investments', value: stats.investments, icon: 'trending_up' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="card-premium shadow-medium rounded-2xl p-3 text-center"
              >
                <span className="ms" style={{ fontSize: 20, color: 'var(--sp-primary)' }}>
                  {stat.icon}
                </span>
                <p className="mt-1 text-lg font-bold" style={{ color: 'var(--sp-on-surface)' }}>
                  {stat.value}
                </p>
                <p className="text-[10px] font-medium" style={{ color: 'var(--sp-on-surface-variant)' }}>
                  {stat.label}
                </p>
              </div>
            ))}
          </motion.div>

          {/* Account Section */}
          <MenuSection title="Account">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <MenuItem icon="person" label="Edit Profile" onClick={() => setScreen('settings')} />
              <MenuItem icon="badge" label="KYC Verification" onClick={() => setScreen('kyc')} trailing={
                <span className={`text-xs font-semibold ${kycBadge.color}`}>
                  {kycBadge.label}
                </span>
              } />
            </div>
          </MenuSection>

          {/* Finance Section */}
          <MenuSection title="Finance">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <MenuItem icon="show_chart" label="Investments" onClick={() => setScreen('investments')} trailing={
                <span className="text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>
                  {stats.investments} active
                </span>
              } />
              <MenuItem icon="analytics" label="Analytics" onClick={() => setScreen('analytics')} />
              <MenuItem icon="group" label="Split Bills" onClick={() => setScreen('split-bill')} />
            </div>
          </MenuSection>

          {/* Security Section */}
          <MenuSection title="Security">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <MenuItem icon="shield" label="Security Settings" onClick={() => setScreen('security')} />
              <MenuItem icon="lock" label="Change PIN" onClick={() => setScreen('pin-entry')} />
              <MenuItem icon="qr_code_2" label="Two-Factor Auth" onClick={() => setScreen('authenticator-setup')} />
            </div>
          </MenuSection>

          {/* Preferences Section */}
          <MenuSection title="Preferences">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <MenuItem icon="settings" label="Settings" onClick={() => setScreen('settings')} />
              <MenuItem icon="notifications" label="Notifications" onClick={() => setScreen('notifications')} trailing={
                useAppStore.getState().unreadCount > 0 ? (
                  <span
                    className="flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold text-white"
                    style={{ background: 'var(--sp-error)' }}
                  >
                    {useAppStore.getState().unreadCount}
                  </span>
                ) : undefined
              } />
              <MenuItem icon="psychology" label="AI Assistant" onClick={() => setScreen('ai-chat')} />
            </div>
          </MenuSection>

          {/* About Section */}
          <MenuSection title="About">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <MenuItem icon="privacy_tip" label="Privacy Policy" onClick={() => setScreen('privacy-policy')} />
              <MenuItem icon="description" label="Terms of Service" onClick={() => setScreen('terms-of-service')} />
            </div>
          </MenuSection>

          {/* Log Out Button */}
          <motion.div variants={fadeUpVariants} custom={8}>
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="touch-feedback btn-ghost flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold transition-opacity disabled:opacity-50"
              style={{
                color: 'var(--sp-error)',
                background: 'var(--sp-error-container)',
              }}
            >
              <span className="ms ms-filled">{isLoggingOut ? 'progress_activity' : 'logout'}</span>
              {isLoggingOut ? 'Logging out...' : 'Log Out'}
            </button>
          </motion.div>

          {/* App Version */}
          <motion.div variants={fadeUpVariants} custom={9}>
            <p className="pb-4 text-center text-xs" style={{ color: 'var(--sp-outline)' }}>
              SigmaPay v2.4.1
            </p>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// 2. SETTINGS SCREEN
// ═══════════════════════════════════════════════════════════════════

export function SettingsScreen() {
  const goBack = useAppStore((s) => s.goBack);
  const currentUser = useAppStore((s) => s.currentUser);
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const toggleDarkMode = useAppStore((s) => s.toggleDarkMode);

  const [pushNotifs, setPushNotifs] = useState(true);
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [smsNotifs, setSmsNotifs] = useState(false);
  const [language, setLanguage] = useState<'EN' | 'ID'>('EN');
  const [currency, setCurrency] = useState<'IDR' | 'USD'>('IDR');
  const [isSaving, setIsSaving] = useState(false);
  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [email, setEmail] = useState(currentUser?.email ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [isEditing, setIsEditing] = useState(false);

  const handleDarkToggle = (v: boolean) => {
    toggleDarkMode();
    toast.success(v ? 'Dark mode enabled' : 'Light mode enabled');
  };

  const handleSaveProfile = async () => {
    if (!currentUser) return;
    setIsSaving(true);
    try {
      await updateUserProfile(currentUser.uid, { fullName, email, phone });
      useAppStore.getState().setUser({ ...currentUser, fullName, email, phone });
      setIsEditing(false);
      toast.success('Profile updated successfully');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <motion.div
      className="no-scrollbar min-h-dvh bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <ScreenHeader
        title="Settings"
        onBack={goBack}
        rightAction={
          isEditing ? (
            <button
              onClick={handleSaveProfile}
              disabled={isSaving}
              className="btn-primary touch-feedback rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          ) : undefined
        }
      />

      <div className="custom-scrollbar mx-auto max-w-lg overflow-y-auto px-4 pb-8 pt-2" style={{ maxHeight: 'calc(100dvh - 56px)' }}>
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-4"
        >
          {/* Personal Info */}
          <MenuSection title="Personal Information">
            <div className="p-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => { setFullName(e.target.value); setIsEditing(true); }}
                  placeholder="Enter your full name"
                  className="input-premium w-full"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setIsEditing(true); }}
                  placeholder="Enter your email"
                  className="input-premium w-full"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>
                  Phone
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => { setPhone(e.target.value); setIsEditing(true); }}
                  placeholder="Enter your phone number"
                  className="input-premium w-full"
                />
              </div>
            </div>
          </MenuSection>

          {/* Appearance */}
          <MenuSection title="Appearance">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <ToggleItem
                icon={isDarkMode ? 'dark_mode' : 'light_mode'}
                label="Dark Mode"
                checked={isDarkMode}
                onChange={handleDarkToggle}
              />
            </div>
          </MenuSection>

          {/* General */}
          <MenuSection title="General">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <div className="flex items-center gap-3 px-4 py-3.5">
                <span className="ms" style={{ color: 'var(--sp-on-surface-variant)' }}>language</span>
                <span className="flex-1 text-sm font-medium" style={{ color: 'var(--sp-on-surface)' }}>Language</span>
                <div className="flex overflow-hidden rounded-lg" style={{ background: 'var(--sp-surface-container)' }}>
                  {(['EN', 'ID'] as const).map((lang) => (
                    <button
                      key={lang}
                      onClick={() => setLanguage(lang)}
                      className={`touch-feedback px-3 py-1 text-xs font-semibold transition-all duration-200 ${language === lang ? 'rounded-lg text-white shadow-medium' : ''}`}
                      style={
                        language === lang
                          ? { backgroundColor: 'var(--sp-primary)', color: 'var(--sp-on-primary)' }
                          : { color: 'var(--sp-on-surface-variant)' }
                      }
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3 px-4 py-3.5">
                <span className="ms" style={{ color: 'var(--sp-on-surface-variant)' }}>currency_exchange</span>
                <span className="flex-1 text-sm font-medium" style={{ color: 'var(--sp-on-surface)' }}>Currency</span>
                <div className="flex overflow-hidden rounded-lg" style={{ background: 'var(--sp-surface-container)' }}>
                  {(['IDR', 'USD'] as const).map((cur) => (
                    <button
                      key={cur}
                      onClick={() => setCurrency(cur)}
                      className={`touch-feedback px-3 py-1 text-xs font-semibold transition-all duration-200 ${currency === cur ? 'rounded-lg text-white shadow-medium' : ''}`}
                      style={
                        currency === cur
                          ? { backgroundColor: 'var(--sp-primary)', color: 'var(--sp-on-primary)' }
                          : { color: 'var(--sp-on-surface-variant)' }
                      }
                    >
                      {cur}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </MenuSection>

          {/* Notifications */}
          <MenuSection title="Notifications">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <ToggleItem icon="notifications_active" label="Push Notifications" checked={pushNotifs} onChange={setPushNotifs} />
              <ToggleItem icon="mail" label="Email Notifications" checked={emailNotifs} onChange={setEmailNotifs} />
              <ToggleItem icon="sms" label="SMS Notifications" checked={smsNotifs} onChange={setSmsNotifs} />
            </div>
          </MenuSection>

          {/* About */}
          <MenuSection title="About">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <div className="flex items-center gap-3 px-4 py-3.5">
                <span className="ms" style={{ color: 'var(--sp-on-surface-variant)' }}>info</span>
                <span className="flex-1 text-sm font-medium" style={{ color: 'var(--sp-on-surface)' }}>App Version</span>
                <span className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>v2.4.1</span>
              </div>
              <MenuItem icon="star_rate" label="Rate SigmaPay" onClick={() => toast.info('Redirecting to app store...')} />
            </div>
          </MenuSection>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// 3. SECURITY SCREEN
// ═══════════════════════════════════════════════════════════════════

export function SecurityScreen() {
  const goBack = useAppStore((s) => s.goBack);
  const setScreen = useAppStore((s) => s.setScreen);
  const currentUser = useAppStore((s) => s.currentUser);

  const [twoFA, setTwoFA] = useState(true);
  const [biometric, setBiometric] = useState(false);
  const [showLoginHistory, setShowLoginHistory] = useState(false);
  const [isFrozen, setIsFrozen] = useState(false);

  const enabledCount = [twoFA, biometric].filter(Boolean).length;
  const totalFeatures = 4;
  const score = Math.round((enabledCount / totalFeatures) * 100);

  const scoreColor = score >= 75 ? '#006c4f' : score >= 50 ? '#e67e00' : '#ba1a1a';
  const scoreLabel = score >= 75 ? 'Strong' : score >= 50 ? 'Moderate' : 'Weak';

  const circumference = 2 * Math.PI * 54;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const securityMenuItems = [
    { icon: 'lock', label: 'Change PIN', screen: 'pin-entry' as AppScreen, enabled: true, statusLabel: 'Enabled' },
    { icon: 'qr_code_2', label: 'Two-Factor Auth', screen: 'authenticator-setup' as AppScreen, enabled: twoFA, statusLabel: twoFA ? 'Enabled' : 'Disabled' },
    { icon: 'fingerprint', label: 'Biometric Login', screen: '' as AppScreen, enabled: biometric, isToggle: true, onToggle: setBiometric },
    { icon: 'devices', label: 'Active Sessions', screen: '' as AppScreen, enabled: true, statusLabel: '1 device', isExpandable: true },
    { icon: 'history', label: 'Login History', screen: '' as AppScreen, enabled: true, isExpandable: true },
  ];

  if (!currentUser) {
    return (
      <motion.div
        className="flex min-h-dvh items-center justify-center bg-[var(--sp-surface)]"
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        <div className="flex flex-col items-center gap-3">
          <span className="ms" style={{ fontSize: 36, color: 'var(--sp-outline)' }}>shield_off</span>
          <p className="text-sm" style={{ color: 'var(--sp-on-surface-variant)' }}>Loading security settings...</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="no-scrollbar min-h-dvh bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <ScreenHeader title="Security" onBack={goBack} />

      <div className="custom-scrollbar mx-auto max-w-lg overflow-y-auto px-4 pb-8 pt-2" style={{ maxHeight: 'calc(100dvh - 56px)' }}>
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-4"
        >
          {/* Security Score */}
          <motion.div variants={fadeUpVariants} custom={0}>
            <div className="card-premium shadow-premium rounded-2xl p-6 text-center">
              <div className="relative mx-auto mb-3" style={{ width: 120, height: 120 }}>
                <svg width="120" height="120" viewBox="0 0 120 120" className="-rotate-90">
                  <circle cx="60" cy="60" r="54" fill="none" stroke="var(--sp-surface-container)" strokeWidth="8" />
                  <motion.circle
                    cx="60"
                    cy="60"
                    r="54"
                    fill="none"
                    stroke={scoreColor}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-extrabold" style={{ color: scoreColor }}>
                    {score}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--sp-on-surface-variant)' }}>
                    {scoreLabel}
                  </span>
                </div>
              </div>
              <p className="text-sm font-medium" style={{ color: 'var(--sp-on-surface)' }}>
                Security Score
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                {enabledCount} of {totalFeatures} features enabled
              </p>
            </div>
          </motion.div>

          {/* Security Menu Items */}
          <MenuSection title="Security Settings">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              {securityMenuItems.map((item) => (
                item.isToggle ? (
                  <ToggleItem
                    key={item.label}
                    icon={item.icon}
                    label={item.label}
                    checked={item.enabled}
                    onChange={item.onToggle!}
                  />
                ) : item.isExpandable ? (
                  <MenuItem
                    key={item.label}
                    icon={item.icon}
                    label={item.label}
                    trailing={
                      <span className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                        {item.statusLabel}
                      </span>
                    }
                    onClick={() => {
                      if (item.label === 'Active Sessions') toast.info('Session management coming soon');
                      if (item.label === 'Login History') setShowLoginHistory(!showLoginHistory);
                    }}
                  />
                ) : (
                  <MenuItem
                    key={item.label}
                    icon={item.icon}
                    label={item.label}
                    trailing={
                      <div className="flex items-center gap-2">
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                          style={{
                            color: item.enabled ? 'var(--sp-secondary)' : 'var(--sp-outline)',
                            background: item.enabled ? 'var(--sp-secondary-container)' : 'var(--sp-surface-container)',
                          }}
                        >
                          {item.statusLabel}
                        </span>
                        <span className="ms" style={{ color: 'var(--sp-outline)', fontSize: 18 }}>chevron_right</span>
                      </div>
                    }
                    onClick={() => item.screen && setScreen(item.screen)}
                  />
                )
              ))}
            </div>
          </MenuSection>

          {/* Login History (expandable) */}
          <AnimatePresence>
            {showLoginHistory && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
              >
                <MenuSection title="Recent Activity">
                  <div className="divide-y divide-[var(--sp-outline-variant)]">
                    <div className="flex items-start gap-3 px-4 py-3.5">
                      <span className="ms mt-0.5 ms-filled text-emerald-500" style={{ fontSize: 20 }}>login</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium" style={{ color: 'var(--sp-on-surface)' }}>Logged in from this device</p>
                        <p className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>Today</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 px-4 py-3.5">
                      <span className="ms mt-0.5 ms-filled text-sky-500" style={{ fontSize: 20 }}>verified_user</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium" style={{ color: 'var(--sp-on-surface)' }}>Account created</p>
                        <p className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>{currentUser.createdAt ? relativeTime(currentUser.createdAt) : 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                </MenuSection>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Freeze Account */}
          <motion.div variants={fadeUpVariants} custom={5}>
            <button
              onClick={() => {
                setIsFrozen(!isFrozen);
                toast[isFrozen ? 'success' : 'warning'](
                  isFrozen ? 'Account unfrozen successfully' : 'Account frozen. All transactions are disabled.'
                );
              }}
              className={`touch-feedback btn-ghost flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold transition-colors ${
                isFrozen
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                  : 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300'
              }`}
            >
              <span className="ms ms-filled">{isFrozen ? 'lock_open' : 'lock'}</span>
              {isFrozen ? 'Unfreeze Account' : 'Freeze Account'}
            </button>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// 4. NOTIFICATIONS SCREEN
// ═══════════════════════════════════════════════════════════════════

type NotifFilter = 'all' | 'unread' | 'transactions' | 'system';

export function NotificationsScreen() {
  const goBack = useAppStore((s) => s.goBack);
  const setScreen = useAppStore((s) => s.setScreen);
  const currentUser = useAppStore((s) => s.currentUser);
  const notifications = useAppStore((s) => s.notifications);
  const setNotifications = useAppStore((s) => s.setNotifications);

  const [activeFilter, setActiveFilter] = useState<NotifFilter>('all');
  const [markingAll, setMarkingAll] = useState(false);

  const filteredNotifications = useMemo(() => {
    switch (activeFilter) {
      case 'unread':
        return notifications.filter((n) => !n.read);
      case 'transactions':
        return notifications.filter((n) => ['transfer', 'payment', 'topup'].includes(n.type));
      case 'system':
        return notifications.filter((n) => ['security', 'system', 'promo', 'ai_suggestion'].includes(n.type));
      default:
        return notifications;
    }
  }, [notifications, activeFilter]);

  const handleMarkAllRead = async () => {
    if (!currentUser || markingAll) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead(currentUser.uid);
      setNotifications(notifications.map((n) => ({ ...n, read: true })));
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to mark all as read');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleNotifTap = async (notif: AppNotification) => {
    if (!notif.read) {
      try {
        await markNotificationRead(notif.id);
        setNotifications(
          notifications.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
        );
      } catch {
        // silent fail
      }
    }
    const screenMap: Record<string, AppScreen> = {
      transfer: 'history',
      payment: 'history',
      topup: 'wallet',
      investment: 'investments',
      security: 'security',
    };
    const target = screenMap[notif.type];
    if (target) setScreen(target);
  };

  const filterTabs: { key: NotifFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'unread', label: 'Unread' },
    { key: 'transactions', label: 'Transactions' },
    { key: 'system', label: 'System' },
  ];

  return (
    <motion.div
      className="no-scrollbar min-h-dvh bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Header */}
      <header className="sticky top-0 z-30 glass-strong px-4 pb-3 pt-3">
        <div className="flex items-center gap-3">
          <button
            onClick={goBack}
            className="btn-ghost flex h-10 w-10 items-center justify-center rounded-full"
            aria-label="Go back"
          >
            <span className="ms" style={{ color: 'var(--sp-on-surface)' }}>arrow_back</span>
          </button>
          <h1 className="flex-1 text-lg font-bold" style={{ color: 'var(--sp-on-surface)' }}>
            Notifications
          </h1>
          {notifications.some((n) => !n.read) && (
            <button
              onClick={handleMarkAllRead}
              disabled={markingAll}
              className="btn-secondary touch-feedback rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
            >
              {markingAll ? 'Marking...' : 'Mark all read'}
            </button>
          )}
        </div>
      </header>

      {/* Filter Tabs */}
      <div className="sticky top-[56px] z-20 glass-strong px-4 pb-2 pt-1">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(tab.key)}
              className="touch-feedback shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200"
              style={
                activeFilter === tab.key
                  ? { backgroundColor: 'var(--sp-primary)', color: 'var(--sp-on-primary)' }
                  : { backgroundColor: 'var(--sp-surface-container)', color: 'var(--sp-on-surface-variant)' }
              }
            >
              {tab.label}
              {tab.key === 'unread' && (
                <span className="ml-1 opacity-70">
                  ({notifications.filter((n) => !n.read).length})
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Notification List */}
      <div className="custom-scrollbar mx-auto max-w-lg overflow-y-auto px-4 pb-8 pt-2" style={{ maxHeight: 'calc(100dvh - 110px)' }}>
        {filteredNotifications.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20"
          >
            <div
              className="mb-4 flex h-20 w-20 items-center justify-center rounded-full"
              style={{ background: 'var(--sp-surface-container)' }}
            >
              <span className="ms" style={{ fontSize: 36, color: 'var(--sp-outline)' }}>
                notifications_off
              </span>
            </div>
            <p className="text-base font-semibold" style={{ color: 'var(--sp-on-surface)' }}>
              {activeFilter === 'unread' ? 'All caught up!' : 'No notifications yet'}
            </p>
            <p className="mt-1 text-sm text-center" style={{ color: 'var(--sp-on-surface-variant)' }}>
              {activeFilter === 'unread'
                ? "You've read all your notifications"
                : "We'll let you know when something arrives"}
            </p>
          </motion.div>
        ) : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            key={activeFilter}
          >
            {filteredNotifications.map((notif) => {
              const iconInfo = getNotifIcon(notif.type);
              return (
                <motion.button
                  key={notif.id}
                  variants={scaleIn}
                  onClick={() => handleNotifTap(notif)}
                  className={`touch-feedback hover-lift mb-2 flex w-full items-start gap-3 rounded-2xl p-4 text-left transition-colors ${
                    notif.read ? '' : 'card-premium shadow-medium'
                  }`}
                  style={!notif.read ? {} : { background: 'transparent' }}
                >
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconInfo.bg}`}>
                    <span className={`ms ms-filled ${iconInfo.color}`} style={{ fontSize: 20 }}>
                      {iconInfo.icon}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <p
                        className={`flex-1 text-sm ${notif.read ? 'font-medium' : 'font-bold'}`}
                        style={{ color: 'var(--sp-on-surface)' }}
                      >
                        {notif.title}
                      </p>
                      {!notif.read && (
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: 'var(--sp-primary)' }} />
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                      {notif.body}
                    </p>
                    <p className="mt-1 text-[10px]" style={{ color: 'var(--sp-outline)' }}>
                      {relativeTime(notif.createdAt)}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// 5. AI CHAT SCREEN
// ═══════════════════════════════════════════════════════════════════

interface LocalChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

const QUICK_ACTIONS = [
  { label: 'Analyze Spending', icon: 'pie_chart', key: 'analyze' },
  { label: 'Predict Bills', icon: 'receipt_long', key: 'predict' },
  { label: 'Savings Tips', icon: 'savings', key: 'savings' },
  { label: 'Financial Health', icon: 'monitor_heart', key: 'health' },
] as const;

function generateLocalAIResponse(
  text: string,
  transactions: ReturnType<typeof useAppStore.getState>['transactions'],
  billReminders: ReturnType<typeof useAppStore.getState>['billReminders'],
  wallets: ReturnType<typeof useAppStore.getState>['wallets'],
  investments: ReturnType<typeof useAppStore.getState>['investments'],
): string {
  const txns = transactions || [];
  const bills = billReminders || [];
  const walletList = wallets || [];
  const invs = investments || [];

  const lower = text.toLowerCase();

  // Keyword-based local response system
  if (lower.includes('spend') || lower.includes('analyz') || lower.includes('expense')) {
    if (txns.length === 0) {
      return "I don't have any transaction data to analyze yet. Start making some transactions and I'll be able to give you detailed insights into your spending patterns!";
    }
    const expenses = txns.filter((t) =>
      ['transfer_out', 'payment', 'withdraw', 'qris', 'split_bill'].includes(t.type)
    );
    const income = txns.filter((t) =>
      ['transfer_in', 'topup', 'reward'].includes(t.type)
    );
    const categoryMap: Record<string, number> = {};
    expenses.forEach((t) => {
      const cat = t.category || 'Other';
      categoryMap[cat] = (categoryMap[cat] || 0) + t.amount;
    });
    const totalExpense = expenses.reduce((sum, t) => sum + t.amount, 0);
    const totalIncome = income.reduce((sum, t) => sum + t.amount, 0);
    const sortedCats = Object.entries(categoryMap).sort(([, a], [, b]) => b - a);
    const currency = txns[0]?.currency || 'IDR';
    let response = `📊 **Spending Analysis**\n\n`;
    response += `Total Income: ${formatCurrency(totalIncome, currency)}\n`;
    response += `Total Expenses: ${formatCurrency(totalExpense, currency)}\n\n`;
    response += `**Top Spending Categories:**\n`;
    sortedCats.slice(0, 5).forEach(([cat, amount], i) => {
      const pct = totalExpense > 0 ? ((amount / totalExpense) * 100).toFixed(1) : '0';
      response += `${i + 1}. ${cat}: ${formatCurrency(amount, currency)} (${pct}%)\n`;
    });
    if (sortedCats.length > 0) {
      response += `\n💡 Your highest spending category is **${sortedCats[0][0]}**. Consider setting a budget for this category.`;
    }
    return response;
  }

  if (lower.includes('bill') || lower.includes('predict') || lower.includes('upcoming')) {
    if (bills.length === 0) {
      return "You don't have any bill reminders set up yet. Add your recurring bills and I'll help you predict and manage upcoming payments!";
    }
    const upcoming = bills
      .filter((b) => !b.isPaid && new Date(b.dueDate) >= new Date())
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    const totalUpcoming = upcoming.reduce((sum, b) => sum + b.amount, 0);
    const currency = bills[0]?.currency || 'IDR';
    let response = `📅 **Upcoming Bill Predictions**\n\n`;
    response += `You have ${upcoming.length} upcoming bill(s) totaling ${formatCurrency(totalUpcoming, currency)}.\n\n`;
    upcoming.slice(0, 5).forEach((bill) => {
      const due = new Date(bill.dueDate);
      const daysLeft = Math.ceil((due.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      const emoji = daysLeft <= 3 ? '🔴' : daysLeft <= 7 ? '🟡' : '🟢';
      response += `${emoji} **${bill.name}** — ${formatCurrency(bill.amount, currency)}\n`;
      response += `   Due in ${daysLeft} day(s) • ${bill.isRecurring ? `Recurring: ${bill.recurringCycle}` : 'One-time'}\n\n`;
    });
    const walletBalance = walletList.reduce((sum, w) => sum + w.balance, 0);
    if (walletBalance < totalUpcoming) {
      response += `⚠️ Your current balance may not cover all upcoming bills. Consider topping up soon.`;
    } else {
      response += `✅ Your current balance can cover all upcoming bills.`;
    }
    return response;
  }

  if (lower.includes('sav') || lower.includes('tip')) {
    if (txns.length === 0) {
      return "Start tracking your expenses and I'll provide personalized savings tips based on your actual spending patterns!";
    }
    const expenses = txns.filter((t) =>
      ['transfer_out', 'payment', 'withdraw', 'qris', 'split_bill'].includes(t.type)
    );
    const income = txns.filter((t) =>
      ['transfer_in', 'topup', 'reward'].includes(t.type)
    );
    const totalExpense = expenses.reduce((sum, t) => sum + t.amount, 0);
    const totalIncome = income.reduce((sum, t) => sum + t.amount, 0);
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;
    const tips: string[] = [];
    tips.push(`Your current savings rate is **${savingsRate.toFixed(1)}%**. The recommended rate is 20% or higher.`);
    if (savingsRate < 20) {
      tips.push(`💡 Try to reduce monthly expenses to hit the 20% savings goal.`);
    }
    tips.push(`💡 Automate your savings — set up auto-transfer to your savings wallet right after receiving income.`);
    tips.push(`💡 Review subscriptions regularly and cancel unused ones.`);
    tips.push(`💡 Use the 50/30/20 rule: 50% needs, 30% wants, 20% savings.`);
    let response = `💡 **Personalized Savings Tips**\n\n`;
    response += tips.join('\n\n');
    return response;
  }

  if (lower.includes('health') || lower.includes('score') || lower.includes('financial')) {
    if (txns.length === 0) {
      return "I need some transaction data to calculate your financial health score. Make some transactions and come back!";
    }
    const expenses = txns.filter((t) =>
      ['transfer_out', 'payment', 'withdraw', 'qris', 'split_bill'].includes(t.type)
    );
    const income = txns.filter((t) =>
      ['transfer_in', 'topup', 'reward'].includes(t.type)
    );
    const totalExpense = expenses.reduce((sum, t) => sum + t.amount, 0);
    const totalIncome = income.reduce((sum, t) => sum + t.amount, 0);
    const currency = txns[0]?.currency || 'IDR';
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;
    let score = 50;
    if (savingsRate >= 20) score += 20;
    else if (savingsRate >= 10) score += 10;
    else score -= 10;
    if (bills.length > 0 && bills.filter((b) => b.isPaid).length === bills.length) score += 10;
    score = Math.min(100, Math.max(0, score));
    const scoreLabel = score >= 80 ? 'Excellent 🟢' : score >= 60 ? 'Good 🟡' : score >= 40 ? 'Fair 🟠' : 'Needs Improvement 🔴';
    let response = `🏥 **Financial Health Score**\n\n`;
    response += `**Overall Score: ${score}/100** — ${scoreLabel}\n\n`;
    response += `• Income: ${formatCurrency(totalIncome, currency)}\n`;
    response += `• Expenses: ${formatCurrency(totalExpense, currency)}\n`;
    response += `• Savings Rate: ${savingsRate.toFixed(1)}%\n`;
    response += `• Bills Paid: ${bills.filter((b) => b.isPaid).length}/${bills.length}\n\n`;
    if (score >= 80) {
      response += `🌟 Great job! Your finances are in excellent shape.`;
    } else if (score >= 60) {
      response += `👍 Good progress! Focus on increasing your savings rate.`;
    } else {
      response += `⚠️ Your financial health needs attention. Try to reduce unnecessary expenses and set up a budget.`;
    }
    return response;
  }

  if (lower.includes('invest') || lower.includes('portfolio') || lower.includes('stock')) {
    if (invs.length === 0) {
      return "You don't have any investments yet. Head to the Investments screen to start building your portfolio! I'd recommend diversifying across different asset types.";
    }
    const totalInvested = invs.reduce((s, i) => s + i.amount, 0);
    const currency = invs[0]?.units ? 'IDR' : 'IDR';
    let response = `📈 **Investment Portfolio Overview**\n\n`;
    response += `Total Invested: ${formatCurrency(totalInvested, currency)}\n`;
    response += `Active Positions: ${invs.length}\n\n`;
    invs.slice(0, 5).forEach((inv) => {
      const emoji = inv.changePercent >= 0 ? '🟢' : '🔴';
      response += `${emoji} **${inv.name}** (${inv.symbol}) — ${formatCurrency(inv.currentPrice * inv.units, currency)}\n`;
      response += `   Change: ${inv.changePercent >= 0 ? '+' : ''}${inv.changePercent.toFixed(2)}%\n\n`;
    });
    response += `💡 Tip: Regular portfolio rebalancing helps manage risk. Review your allocation quarterly.`;
    return response;
  }

  if (lower.includes('budget') || lower.includes('limit')) {
    return `📋 **Budget Management Tips**\n\n` +
      `1. **Track every expense** — Use SigmaPay for all transactions so I can analyze your spending\n` +
      `2. **Set category limits** — Allocate specific amounts for food, transport, entertainment, etc.\n` +
      `3. **50/30/20 Rule** — 50% for needs, 30% for wants, 20% for savings and debt repayment\n` +
      `4. **Review weekly** — Check your spending against budget every Sunday\n` +
      `5. **Use bill reminders** — Never miss a payment and avoid late fees\n\n` +
      `💡 Want me to analyze your current spending to suggest a personalized budget?`;
  }

  if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey')) {
    return `Hello! 👋 I'm **Sigma AI**, your personal financial assistant. How can I help you today?\n\n` +
      `I can:\n• 📊 Analyze your spending patterns\n• 📅 Predict upcoming bills\n• 💡 Give personalized savings tips\n• 🏥 Assess your financial health\n• 📈 Review your investment portfolio\n\nJust ask or use the quick actions below!`;
  }

  return "I'm Sigma AI, your financial assistant. I can help you with:\n\n• **Spending Analysis** — understand where your money goes\n• **Bill Predictions** — plan for upcoming payments\n• **Savings Tips** — build better financial habits\n• **Financial Health** — get your financial score\n• **Investment Review** — check your portfolio\n\nTry asking about any of these topics!";
}

export function AiChatScreen() {
  const goBack = useAppStore((s) => s.goBack);
  const transactions = useAppStore((s) => s.transactions);
  const billReminders = useAppStore((s) => s.billReminders);
  const wallets = useAppStore((s) => s.wallets);
  const investments = useAppStore((s) => s.investments);

  const [messages, setMessages] = useState<LocalChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        "Hi! I'm **Sigma AI**, your personal financial assistant. 🤖\n\nI can help you:\n• 📊 Analyze your spending patterns\n• 📅 Predict upcoming bills\n• 💡 Give personalized savings tips\n• 🏥 Assess your financial health\n• 📈 Review your investments\n\nTry a quick action below or ask me anything!",
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const sendMessage = useCallback(
    (text: string) => {
      if (!text.trim()) return;

      const userMsg: LocalChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: text.trim(),
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setIsTyping(true);

      setTimeout(() => {
        const aiMsg: LocalChatMessage = {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          content: generateLocalAIResponse(text, transactions, billReminders, wallets, investments),
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, aiMsg]);
        setIsTyping(false);
      }, 800 + Math.random() * 700);
    },
    [transactions, billReminders, wallets, investments],
  );

  const handleQuickAction = (key: string, label: string) => {
    sendMessage(label);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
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
      <header className="shrink-0 glass-strong px-4 pb-3 pt-3">
        <div className="flex items-center gap-3">
          <button
            onClick={goBack}
            className="btn-ghost flex h-10 w-10 items-center justify-center rounded-full"
            aria-label="Go back"
          >
            <span className="ms" style={{ color: 'var(--sp-on-surface)' }}>arrow_back</span>
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-bold" style={{ color: 'var(--sp-on-surface)' }}>
              Sigma AI
            </h1>
            <p className="text-[10px] font-medium" style={{ color: 'var(--sp-secondary)' }}>
              Financial Assistant
            </p>
          </div>
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full shadow-medium"
            style={{ background: 'linear-gradient(135deg, var(--sp-primary), var(--sp-tertiary))' }}
          >
            <SigmaIcon size={20} className="text-white" />
          </div>
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="custom-scrollbar flex-1 overflow-y-auto px-4 py-4">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-3"
        >
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              variants={scaleIn}
              className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {msg.role === 'assistant' && (
                <div
                  className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-medium"
                  style={{ background: 'linear-gradient(135deg, var(--sp-primary), var(--sp-tertiary))' }}
                >
                  <SigmaIcon size={16} className="text-white" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'rounded-tr-md text-white'
                    : 'rounded-tl-md'
                }`}
                style={
                  msg.role === 'user'
                    ? { backgroundColor: 'var(--sp-primary)', color: 'var(--sp-on-primary)' }
                    : { backgroundColor: 'var(--sp-surface-container-low)', color: 'var(--sp-on-surface)' }
                }
              >
                <div className="whitespace-pre-wrap">
                  {msg.content.split('\n').map((line, i) => {
                    const parts = line.split(/(\*\*.*?\*\*)/g);
                    return (
                      <span key={i}>
                        {parts.map((part, j) => {
                          if (part.startsWith('**') && part.endsWith('**')) {
                            return <strong key={j}>{part.slice(2, -2)}</strong>;
                          }
                          return <span key={j}>{part}</span>;
                        })}
                        {i < msg.content.split('\n').length - 1 && <br />}
                      </span>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-2"
            >
              <div
                className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-medium"
                style={{ background: 'linear-gradient(135deg, var(--sp-primary), var(--sp-tertiary))' }}
              >
                <SigmaIcon size={16} className="text-white" />
              </div>
              <div
                className="card-premium rounded-2xl rounded-tl-md px-4 py-3"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium" style={{ color: 'var(--sp-on-surface-variant)' }}>
                    Sigma AI is thinking
                  </span>
                  <div className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: 'var(--sp-primary)' }}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>

      {/* Quick Actions & Input */}
      <div className="shrink-0 border-t px-4 pt-3" style={{ borderColor: 'var(--sp-outline-variant)', background: 'var(--sp-surface-container-lowest)' }}>
        <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action.key}
              onClick={() => handleQuickAction(action.key, action.label)}
              className="touch-feedback flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--sp-surface-container)',
                color: 'var(--sp-on-surface)',
              }}
            >
              <span className="ms" style={{ fontSize: 16, color: 'var(--sp-primary)' }}>
                {action.icon}
              </span>
              {action.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 pb-4">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Sigma AI anything..."
            className="input-premium flex-1 rounded-full"
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || isTyping}
            className="btn-primary touch-feedback flex h-11 w-11 items-center justify-center rounded-full text-white transition-opacity disabled:opacity-40"
            aria-label="Send message"
          >
            <span className="ms ms-filled" style={{ fontSize: 20 }}>send</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// 6. KYC SCREEN
// ═══════════════════════════════════════════════════════════════════

const KYC_STEPS = [
  { label: 'Personal Info', icon: 'person' },
  { label: 'ID Upload', icon: 'badge' },
  { label: 'Selfie', icon: 'photo_camera' },
  { label: 'Address Proof', icon: 'home' },
];

export function KycScreen() {
  const goBack = useAppStore((s) => s.goBack);
  const currentUser = useAppStore((s) => s.currentUser);
  const setScreen = useAppStore((s) => s.setScreen);

  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [idNumber, setIdNumber] = useState('');
  const [idType, setIdType] = useState<'KTP' | 'Passport'>('KTP');
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');
  const [idUploaded, setIdUploaded] = useState(false);
  const [selfieTaken, setSelfieTaken] = useState(false);
  const [addressUploaded, setAddressUploaded] = useState(false);

  const isStepValid = useMemo(() => {
    switch (step) {
      case 0:
        return fullName.trim() !== '' && idNumber.trim() !== '' && dob !== '';
      case 1:
        return idUploaded;
      case 2:
        return selfieTaken;
      case 3:
        return addressUploaded && address.trim() !== '';
      default:
        return false;
    }
  }, [step, fullName, idNumber, dob, idUploaded, selfieTaken, addressUploaded, address]);

  const progressPercent = ((step + (isStepValid ? 1 : 0)) / KYC_STEPS.length) * 100;

  const handleNext = () => {
    if (step < KYC_STEPS.length - 1) {
      setStep(step + 1);
    } else {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    if (!currentUser) return;
    setIsSubmitting(true);
    try {
      await updateUserProfile(currentUser.uid, { kycStatus: 'pending' });
      useAppStore.getState().setUser({ ...currentUser, kycStatus: 'pending' });
      toast.success('KYC submitted for verification');
      goBack();
    } catch {
      toast.error('Failed to submit KYC');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
    else goBack();
  };

  if (!currentUser) {
    return (
      <motion.div
        className="flex min-h-dvh items-center justify-center bg-[var(--sp-surface)]"
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        <div className="flex flex-col items-center gap-3">
          <span className="ms" style={{ fontSize: 36, color: 'var(--sp-outline)' }}>badge</span>
          <p className="text-sm" style={{ color: 'var(--sp-on-surface-variant)' }}>Loading KYC...</p>
        </div>
      </motion.div>
    );
  }

  // If already verified
  if (currentUser.kycStatus === 'verified') {
    return (
      <motion.div
        className="no-scrollbar flex min-h-dvh flex-col bg-[var(--sp-surface)]"
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        <ScreenHeader title="Identity Verification" onBack={goBack} />
        <div className="flex flex-1 items-center justify-center px-4">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            className="card-premium shadow-premium rounded-2xl p-8 text-center max-w-sm"
          >
            <div
              className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full"
              style={{ background: 'var(--sp-secondary-container)' }}
            >
              <span className="ms ms-filled" style={{ fontSize: 40, color: 'var(--sp-secondary)' }}>verified_user</span>
            </div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--sp-on-surface)' }}>
              Identity Verified
            </h2>
            <p className="mt-2 text-sm" style={{ color: 'var(--sp-on-surface-variant)' }}>
              Your identity has been verified. You have full access to all SigmaPay features.
            </p>
            <button onClick={goBack} className="btn-primary touch-feedback mt-6 w-full rounded-2xl py-3.5 text-sm font-semibold text-white">
              Back to Profile
            </button>
          </motion.div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="no-scrollbar flex min-h-dvh flex-col bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Header */}
      <header className="shrink-0 glass-strong px-4 pb-3 pt-3">
        <div className="flex items-center gap-3">
          <button
            onClick={handleBack}
            className="btn-ghost flex h-10 w-10 items-center justify-center rounded-full"
            aria-label="Go back"
          >
            <span className="ms" style={{ color: 'var(--sp-on-surface)' }}>arrow_back</span>
          </button>
          <h1 className="flex-1 text-lg font-bold" style={{ color: 'var(--sp-on-surface)' }}>
            Identity Verification
          </h1>
          <span className="text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>
            Step {step + 1}/{KYC_STEPS.length}
          </span>
        </div>
      </header>

      <div className="custom-scrollbar mx-auto flex max-w-lg flex-1 flex-col overflow-y-auto px-4 pb-8 pt-4">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="flex flex-1 flex-col"
        >
          {/* Progress Bar */}
          <motion.div variants={fadeUpVariants} custom={0} className="mb-4">
            <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--sp-surface-container)' }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'linear-gradient(90deg, var(--sp-primary), var(--sp-tertiary))' }}
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
            <p className="mt-1.5 text-[10px] font-medium text-right" style={{ color: 'var(--sp-on-surface-variant)' }}>
              {Math.round(progressPercent)}% complete
            </p>
          </motion.div>

          {/* Step Indicator */}
          <motion.div variants={fadeUpVariants} custom={1} className="mb-6">
            <div className="flex items-center justify-between">
              {KYC_STEPS.map((s, i) => (
                <div key={i} className="flex flex-1 flex-col items-center">
                  <div className="flex items-center w-full">
                    {i > 0 && (
                      <div
                        className="h-0.5 flex-1 transition-colors duration-300"
                        style={{
                          backgroundColor:
                            i <= step ? 'var(--sp-primary)' : 'var(--sp-outline-variant)',
                        }}
                      />
                    )}
                    <motion.div
                      className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold shrink-0"
                      style={{
                        backgroundColor:
                          i < step
                            ? 'var(--sp-secondary)'
                            : i === step
                              ? 'var(--sp-primary)'
                              : 'var(--sp-surface-container)',
                        color:
                          i > step ? 'var(--sp-on-surface-variant)' : 'var(--sp-on-primary)',
                      }}
                      animate={i === step ? { scale: [1, 1.05, 1] } : {}}
                      transition={{ duration: 0.5 }}
                    >
                      {i < step ? (
                        <span className="ms ms-filled" style={{ fontSize: 18 }}>check</span>
                      ) : (
                        <span className="ms" style={{ fontSize: 18 }}>{s.icon}</span>
                      )}
                    </motion.div>
                    {i < KYC_STEPS.length - 1 && (
                      <div
                        className="h-0.5 flex-1 transition-colors duration-300"
                        style={{
                          backgroundColor:
                            i < step ? 'var(--sp-primary)' : 'var(--sp-outline-variant)',
                        }}
                      />
                    )}
                  </div>
                  <span
                    className="mt-1.5 text-[10px] font-semibold text-center"
                    style={{
                      color: i <= step ? 'var(--sp-primary)' : 'var(--sp-on-surface-variant)',
                    }}
                  >
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Step Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1"
            >
              {/* Step 0: Personal Info */}
              {step === 0 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-bold mb-1" style={{ color: 'var(--sp-on-surface)' }}>
                      Personal Information
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                      Please fill in your personal details as they appear on your ID document.
                    </p>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>Full Name</label>
                      <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Enter your full name" className="input-premium w-full" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>ID Type</label>
                      <div className="flex gap-2">
                        {(['KTP', 'Passport'] as const).map((type) => (
                          <button
                            key={type}
                            onClick={() => setIdType(type)}
                            className={`touch-feedback flex-1 rounded-xl py-3 text-sm font-semibold transition-all ${idType === type ? 'text-white shadow-medium' : ''}`}
                            style={
                              idType === type
                                ? { backgroundColor: 'var(--sp-primary)', color: 'var(--sp-on-primary)' }
                                : { backgroundColor: 'var(--sp-surface-container-low)', color: 'var(--sp-on-surface-variant)' }
                            }
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>{idType} Number</label>
                      <input type="text" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} placeholder={`Enter your ${idType} number`} className="input-premium w-full" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>Date of Birth</label>
                      <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="input-premium w-full" />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 1: ID Upload */}
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-bold mb-1" style={{ color: 'var(--sp-on-surface)' }}>
                      Upload ID Document
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                      Take a clear photo of your {idType || 'ID card'}. Make sure all text is readable.
                    </p>
                  </div>
                  <button
                    onClick={() => { setIdUploaded(true); toast.success('ID document uploaded'); }}
                    className="touch-feedback hover-lift card-premium shadow-medium w-full rounded-2xl p-8 text-center"
                  >
                    {idUploaded ? (
                      <>
                        <span className="ms ms-filled" style={{ fontSize: 48, color: 'var(--sp-secondary)' }}>check_circle</span>
                        <p className="mt-3 text-sm font-semibold" style={{ color: 'var(--sp-on-surface)' }}>
                          Document Uploaded
                        </p>
                        <p className="mt-1 text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                          Tap to re-upload
                        </p>
                      </>
                    ) : (
                      <>
                        <span className="ms" style={{ fontSize: 48, color: 'var(--sp-outline)' }}>add_a_photo</span>
                        <p className="mt-3 text-sm font-semibold" style={{ color: 'var(--sp-on-surface)' }}>
                          Tap to Upload
                        </p>
                        <p className="mt-1 text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                          JPG, PNG up to 10MB
                        </p>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Step 2: Selfie Verification */}
              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-bold mb-1" style={{ color: 'var(--sp-on-surface)' }}>
                      Selfie Verification
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                      Take a selfie with your face clearly visible. Ensure good lighting.
                    </p>
                  </div>
                  <button
                    onClick={() => { setSelfieTaken(true); toast.success('Selfie captured'); }}
                    className="touch-feedback hover-lift card-premium shadow-medium w-full rounded-2xl p-8 text-center"
                  >
                    {selfieTaken ? (
                      <>
                        <div
                          className="mx-auto mb-3 flex h-24 w-24 items-center justify-center rounded-full"
                          style={{ background: 'linear-gradient(135deg, var(--sp-primary), var(--sp-tertiary))' }}
                        >
                          <span className="ms ms-filled text-white" style={{ fontSize: 40 }}>face</span>
                        </div>
                        <p className="text-sm font-semibold" style={{ color: 'var(--sp-on-surface)' }}>
                          Selfie Captured
                        </p>
                        <p className="mt-1 text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                          Tap to retake
                        </p>
                      </>
                    ) : (
                      <>
                        <div
                          className="mx-auto mb-3 flex h-24 w-24 items-center justify-center rounded-full"
                          style={{ background: 'var(--sp-surface-container)' }}
                        >
                          <span className="ms" style={{ fontSize: 40, color: 'var(--sp-outline)' }}>photo_camera</span>
                        </div>
                        <p className="text-sm font-semibold" style={{ color: 'var(--sp-on-surface)' }}>
                          Take Selfie
                        </p>
                        <p className="mt-1 text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                          Center your face in the frame
                        </p>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Step 3: Address Proof */}
              {step === 3 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-bold mb-1" style={{ color: 'var(--sp-on-surface)' }}>
                      Address Proof
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                      Enter your residential address and upload a proof of address document (utility bill, bank statement, etc.).
                    </p>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>Residential Address</label>
                    <textarea
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Enter your full residential address"
                      rows={3}
                      className="input-premium w-full resize-none"
                    />
                  </div>
                  <button
                    onClick={() => { setAddressUploaded(true); toast.success('Address proof uploaded'); }}
                    className="touch-feedback hover-lift card-premium shadow-medium w-full rounded-2xl p-6 text-center"
                  >
                    {addressUploaded ? (
                      <>
                        <span className="ms ms-filled" style={{ fontSize: 40, color: 'var(--sp-secondary)' }}>check_circle</span>
                        <p className="mt-2 text-sm font-semibold" style={{ color: 'var(--sp-on-surface)' }}>
                          Proof Uploaded
                        </p>
                        <p className="mt-1 text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>Tap to re-upload</p>
                      </>
                    ) : (
                      <>
                        <span className="ms" style={{ fontSize: 40, color: 'var(--sp-outline)' }}>upload_file</span>
                        <p className="mt-2 text-sm font-semibold" style={{ color: 'var(--sp-on-surface)' }}>
                          Upload Address Proof
                        </p>
                        <p className="mt-1 text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                          Utility bill, bank statement, or government letter
                        </p>
                      </>
                    )}
                  </button>

                  {/* Summary */}
                  <div className="card-premium shadow-medium rounded-2xl p-4 space-y-2">
                    <p className="text-xs font-semibold" style={{ color: 'var(--sp-on-surface)' }}>Submission Summary</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>Name</span>
                      <span className="text-xs font-semibold" style={{ color: 'var(--sp-on-surface)' }}>{fullName}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>{idType} Number</span>
                      <span className="text-xs font-semibold" style={{ color: 'var(--sp-on-surface)' }}>{idNumber}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>ID Document</span>
                      <span className="text-xs font-semibold" style={{ color: idUploaded ? 'var(--sp-secondary)' : 'var(--sp-error)' }}>
                        {idUploaded ? '✓ Uploaded' : 'Missing'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>Selfie</span>
                      <span className="text-xs font-semibold" style={{ color: selfieTaken ? 'var(--sp-secondary)' : 'var(--sp-error)' }}>
                        {selfieTaken ? '✓ Captured' : 'Missing'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>Address Proof</span>
                      <span className="text-xs font-semibold" style={{ color: addressUploaded ? 'var(--sp-secondary)' : 'var(--sp-error)' }}>
                        {addressUploaded ? '✓ Uploaded' : 'Missing'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Navigation Buttons */}
          <motion.div
            variants={fadeUpVariants}
            custom={10}
            className="mt-auto flex gap-3 pt-6"
          >
            {step > 0 && (
              <button
                onClick={() => setStep(step - 1)}
                className="btn-secondary touch-feedback flex-1 rounded-2xl px-4 py-3.5 text-sm font-semibold"
              >
                Back
              </button>
            )}
            <button
              onClick={handleNext}
              disabled={!isStepValid || isSubmitting}
              className="btn-primary touch-feedback flex-1 rounded-2xl px-4 py-3.5 text-sm font-semibold text-white transition-opacity disabled:opacity-40"
            >
              {isSubmitting ? 'Submitting...' : step === KYC_STEPS.length - 1 ? 'Submit Verification' : 'Next'}
            </button>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// 7. PRIVACY POLICY SCREEN
// ═══════════════════════════════════════════════════════════════════

function LegalContentWrapper({ title, lastUpdated, children }: { title: string; lastUpdated: string; children: React.ReactNode }) {
  const goBack = useAppStore((s) => s.goBack);
  return (
    <motion.div
      className="no-scrollbar flex min-h-dvh flex-col bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <ScreenHeader title={title} onBack={goBack} />
      <div className="custom-scrollbar mx-auto max-w-lg flex-1 overflow-y-auto px-4 pb-8 pt-4">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-5"
        >
          {/* Sigma branding */}
          <motion.div variants={fadeUpVariants} custom={0} className="flex items-center gap-2">
            <SigmaIcon size={20} className="text-[var(--sp-primary)]" />
            <span className="text-sm font-bold" style={{ color: 'var(--sp-primary)' }}>SigmaPay</span>
          </motion.div>
          <motion.p variants={fadeUpVariants} custom={1} className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
            Last updated: {lastUpdated}
          </motion.p>
          {children}
        </motion.div>
      </div>
    </motion.div>
  );
}

export function PrivacyPolicyScreen() {
  const sections = [
    {
      title: '1. Information We Collect',
      content:
        'We collect information you provide directly when you create or use your SigmaPay account. This includes your full name, email address, phone number, date of birth, government-issued identification number (for KYC verification), residential address, and financial account details. We also automatically collect usage data including transaction history, device information (model, operating system, unique device identifiers), IP address, location data (with your consent), and app interaction patterns such as pages visited and features used.',
    },
    {
      title: '2. How We Use Your Information',
      content:
        'Your information is used to provide, maintain, and improve our financial services including processing payments, transfers, and investments. We use your data for identity verification (KYC/AML compliance), fraud prevention and detection, risk assessment, communicating with you about your account, transactions, and promotions, personalizing your app experience, analyzing usage patterns to improve our services, and complying with applicable laws and regulatory requirements in all jurisdictions where we operate.',
    },
    {
      title: '3. Data Sharing and Third Parties',
      content:
        'SigmaPay does not sell, rent, or trade your personal information to third parties for marketing purposes. We may share your data with: (a) financial partners and payment processors necessary to facilitate transactions; (b) identity verification service providers for KYC compliance; (c) regulatory authorities, law enforcement, or government agencies when required by law or to protect our rights; (d) analytics providers who help us understand app usage (aggregated, anonymized data only). All third-party partners are bound by strict data protection agreements and are prohibited from using your data for purposes beyond what is necessary.',
    },
    {
      title: '4. Data Security',
      content:
        'We implement industry-leading security measures to protect your personal and financial data. These include end-to-end encryption for all data in transit using TLS 1.3, AES-256 encryption for data at rest, two-factor authentication (2FA) and biometric login options, secure enclave storage for sensitive credentials, regular penetration testing and security audits by independent third parties, real-time fraud monitoring and anomaly detection systems, and employee access controls with principle of least privilege. Despite our best efforts, no method of electronic transmission or storage is 100% secure.',
    },
    {
      title: '5. Data Retention',
      content:
        'We retain your personal data for as long as your account is active or as needed to provide our services. Financial transaction records are retained for a minimum of 5 years as required by Indonesian financial regulations (OJK and Bank Indonesia guidelines). You may request deletion of non-essential personal data by contacting us. Upon account closure, we will delete your data within 90 days, except where retention is required by law. Anonymous, aggregated analytics data may be retained indefinitely.',
    },
    {
      title: '6. Your Rights',
      content:
        'Under applicable data protection laws, you have the right to: access and receive a copy of your personal data; correct inaccurate or incomplete data; request deletion of your personal data (subject to legal retention requirements); restrict or object to certain processing activities; data portability (receive your data in a structured, machine-readable format); withdraw consent at any time where processing is based on consent. To exercise any of these rights, contact our Data Protection Officer at privacy@sigmapay.com or through the in-app Settings menu.',
    },
    {
      title: '7. Cookies and Tracking Technologies',
      content:
        'We use essential cookies and similar technologies for app functionality, authentication, and security. We also use analytics cookies to understand how users interact with our app, which helps us improve the user experience. We do not use third-party advertising cookies or cross-site tracking. You can manage your tracking preferences in your device settings. Disabling essential cookies may affect the functionality of the SigmaPay app.',
    },
    {
      title: '8. Children\'s Privacy',
      content:
        'SigmaPay is not intended for use by individuals under the age of 18. We do not knowingly collect personal information from children. If we discover that a child under 18 has provided us with personal data, we will take steps to delete such information promptly. If you are a parent or guardian and believe your child has provided us with personal information, please contact us immediately.',
    },
    {
      title: '9. International Data Transfers',
      content:
        'Your data is primarily stored on secure servers located in Indonesia. In the course of providing our services, your data may be transferred to and processed in other countries with adequate data protection laws. We ensure appropriate safeguards are in place for such transfers, including standard contractual clauses approved by relevant data protection authorities.',
    },
    {
      title: '10. Changes to This Policy',
      content:
        'We may update this Privacy Policy from time to time. Material changes will be communicated via in-app notification at least 30 days before taking effect. We encourage you to review this policy periodically. Your continued use of SigmaPay after any changes constitutes your acceptance of the updated policy.',
    },
    {
      title: '11. Contact Us',
      content:
        'If you have any questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact: Data Protection Officer, SigmaPay Privacy Team, Jl. Jend. Sudirman No. 123, Lantai 15, Jakarta Selatan 12190, Indonesia. Email: privacy@sigmapay.com. Phone: +62 21 5555 0123. We will respond to your inquiry within 30 business days.',
    },
  ];

  return (
    <LegalContentWrapper title="Privacy Policy" lastUpdated="January 15, 2025">
      {sections.map((section, i) => (
        <motion.div key={i} variants={fadeUpVariants} custom={i + 2}>
          <h2 className="mb-2 text-sm font-bold" style={{ color: 'var(--sp-on-surface)' }}>
            {section.title}
          </h2>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--sp-on-surface-variant)' }}>
            {section.content}
          </p>
        </motion.div>
      ))}
    </LegalContentWrapper>
  );
}

// ═══════════════════════════════════════════════════════════════════
// 8. TERMS OF SERVICE SCREEN
// ═══════════════════════════════════════════════════════════════════

export function TermsOfServiceScreen() {
  const sections = [
    {
      title: '1. Acceptance of Terms',
      content:
        'By downloading, installing, registering for, or using SigmaPay ("the Service"), you agree to be bound by these Terms of Service ("Terms"), along with our Privacy Policy, which is incorporated herein by reference. If you do not agree to be bound by these Terms in their entirety, you must not access or use the Service. These Terms constitute a legally binding agreement between you ("User") and SigmaPay Pte. Ltd. ("SigmaPay," "we," "us," or "our").',
    },
    {
      title: '2. Eligibility and Account Registration',
      content:
        'You must be at least 18 years of age and a resident of a jurisdiction where SigmaPay services are legally available to create an account. You are responsible for providing accurate, current, and complete information during registration and for keeping your account credentials (email, password, PIN) confidential. You must notify us immediately of any unauthorized use of your account. SigmaPay reserves the right to suspend or terminate accounts that provide false information or violate these Terms.',
    },
    {
      title: '3. Financial Services',
      content:
        'SigmaPay provides digital wallet services, peer-to-peer money transfers, bill payments, QRIS payments, top-up services, withdrawal services, and investment facilitation. All financial services are subject to applicable regulations of OJK (Otoritas Jasa Keuangan) and Bank Indonesia. Transaction limits may apply based on your KYC verification level: unverified users may have limited functionality. SigmaPay is a licensed e-money issuer and payment service provider, not a bank. Funds held in your SigmaPay wallet are not bank deposits and are not covered by deposit insurance schemes.',
    },
    {
      title: '4. Transaction Processing',
      content:
        'All transactions are processed in real-time when possible. SigmaPay is not responsible for delays caused by third-party financial institutions, network issues, or regulatory holds. Transaction confirmations are final once processed. You must report unauthorized or erroneous transactions within 30 days of the transaction date. SigmaPay will investigate disputes and provide a resolution within 45 business days. Fraudulent claims may result in account suspension and legal action.',
    },
    {
      title: '5. Fees and Charges',
      content:
        'SigmaPay reserves the right to charge fees for certain services including but not limited to: bank transfers to external accounts, international transfers, withdrawals to bank accounts, premium features, and expedited processing. All applicable fees will be clearly displayed before you confirm any transaction. We may update our fee structure with at least 30 days prior written notice via in-app notification and email. Promotional fee waivers and discounts are temporary and subject to their own terms and conditions.',
    },
    {
      title: '6. Prohibited Activities',
      content:
        'You may not use SigmaPay for: illegal activities of any kind; money laundering, terrorism financing, or other financial crimes; fraud, forgery, or identity theft; unauthorized access to other users\' accounts; gambling or betting; purchase of prohibited goods or services; creating multiple accounts to abuse promotions; reverse engineering, decompiling, or disassembling the app; or any purpose that violates applicable laws. Violation of these restrictions will result in immediate account termination, forfeiture of funds pending investigation, and reporting to relevant law enforcement authorities.',
    },
    {
      title: '7. Limitation of Liability',
      content:
        'To the maximum extent permitted by applicable law, SigmaPay shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including but not limited to loss of profits, data, or business opportunities, arising from or related to your use of the Service. Our total aggregate liability for any claims arising from these Terms shall not exceed the total fees paid by you to SigmaPay in the 12 months preceding the event giving rise to the claim. This limitation applies regardless of the legal theory on which the claim is based.',
    },
    {
      title: '8. Indemnification',
      content:
        'You agree to indemnify, defend, and hold harmless SigmaPay, its affiliates, officers, directors, employees, agents, and licensors from and against any and all claims, damages, losses, liabilities, costs, and expenses (including reasonable attorneys\' fees) arising from or related to your use of the Service, your violation of these Terms, or your violation of any rights of a third party.',
    },
    {
      title: '9. Modifications to Terms',
      content:
        'SigmaPay reserves the right to modify or update these Terms of Service at any time. Material changes will be communicated via in-app notification and email at least 14 days before the updated terms take effect. Your continued use of SigmaPay after the effective date of any modifications constitutes your acceptance of the updated Terms. If you do not agree with the modified Terms, you must stop using the Service and close your account.',
    },
    {
      title: '10. Dispute Resolution and Governing Law',
      content:
        'These Terms of Service are governed by and construed in accordance with the laws of the Republic of Indonesia, without regard to its conflict of law provisions. Any disputes arising from or related to these Terms shall first be attempted to be resolved through good-faith negotiation. If negotiation fails, disputes shall be resolved through binding arbitration administered by BANI (Badan Arbitrase Nasional Indonesia) in Jakarta. You irrevocably consent to the exclusive jurisdiction of the courts of Jakarta, Indonesia for any matters not subject to arbitration.',
    },
    {
      title: '11. Termination',
      content:
        'You may close your account at any time through the app or by contacting customer support. SigmaPay may suspend or terminate your account immediately, without prior notice, for violation of these Terms, suspected fraudulent activity, legal or regulatory requirements, or extended inactivity (12 months or more). Upon termination, any remaining balance will be refunded to your registered bank account within 14 business days, subject to applicable laws and any outstanding obligations.',
    },
    {
      title: '12. Contact Information',
      content:
        'For questions about these Terms of Service, please contact: Legal Department, SigmaPay Pte. Ltd., Jl. Jend. Sudirman No. 123, Lantai 15, Jakarta Selatan 12190, Indonesia. Email: legal@sigmapay.com. Phone: +62 21 5555 0123. Business hours: Monday to Friday, 09:00 - 17:00 WIB (Western Indonesian Time).',
    },
  ];

  return (
    <LegalContentWrapper title="Terms of Service" lastUpdated="February 1, 2025">
      {sections.map((section, i) => (
        <motion.div key={i} variants={fadeUpVariants} custom={i + 2}>
          <h2 className="mb-2 text-sm font-bold" style={{ color: 'var(--sp-on-surface)' }}>
            {section.title}
          </h2>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--sp-on-surface-variant)' }}>
            {section.content}
          </p>
        </motion.div>
      ))}
    </LegalContentWrapper>
  );
}
