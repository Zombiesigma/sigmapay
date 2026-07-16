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
} from '@/services/firebase';
import type { AppScreen, ChatMessage, Notification as AppNotification } from '@/types';

// ─── Animation Variants ──────────────────────────────────────────────

const pageVariants = {
  initial: { opacity: 0, x: 40 },
  animate: { opacity: 1, x: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, x: -40, transition: { duration: 0.25, ease: [0.4, 0, 1, 1] } },
};

const fadeUpVariants = {
  hidden: { opacity: 0, y: 20 },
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

const slideInRight = {
  hidden: { opacity: 0, x: 30 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } },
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
    <header className="sticky top-0 z-30 glass px-4 pb-3 pt-3">
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="flex h-10 w-10 items-center justify-center rounded-full touch-feedback"
          style={{ background: 'var(--sp-surface-container)' }}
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
      <div className="glass-card standard-shadow overflow-hidden rounded-2xl">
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
      className="touch-feedback flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[var(--sp-surface-container-low)]"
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
          className="absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-sm"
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
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const toggleDarkMode = useAppStore((s) => s.toggleDarkMode);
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
        return { label: 'Verified', bg: 'bg-emerald-100 dark:bg-emerald-900/40', color: 'text-emerald-700 dark:text-emerald-300', icon: 'verified' };
      case 'pending':
        return { label: 'Pending', bg: 'bg-amber-100 dark:bg-amber-900/40', color: 'text-amber-700 dark:text-amber-300', icon: 'schedule' };
      default:
        return { label: 'Not Verified', bg: 'bg-gray-100 dark:bg-gray-800', color: 'text-gray-500 dark:text-gray-400', icon: 'error_outline' };
    }
  }, [currentUser?.kycStatus]);

  const initials = currentUser?.fullName
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() ?? '?';

  return (
    <motion.div
      className="no-scrollbar min-h-dvh bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Header */}
      <header className="sticky top-0 z-30 glass px-4 pb-3 pt-3">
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
            <div className="glass-card premium-shadow rounded-2xl p-6 text-center">
              <div className="relative mx-auto mb-4 h-24 w-24">
                {currentUser?.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName}
                    className="h-24 w-24 rounded-full object-cover"
                    style={{ border: '3px solid var(--sp-primary-container)' }}
                  />
                ) : (
                  <div
                    className="flex h-24 w-24 items-center justify-center rounded-full text-2xl font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, var(--sp-primary), var(--sp-primary-container))' }}
                  >
                    {initials}
                  </div>
                )}
                <button
                  onClick={() => setScreen('settings')}
                  className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-lg touch-feedback dark:bg-[var(--sp-surface-container-high)]"
                  aria-label="Edit profile"
                >
                  <span className="ms ms-filled" style={{ fontSize: 18, color: 'var(--sp-primary)' }}>
                    edit
                  </span>
                </button>
              </div>

              <h2 className="text-lg font-bold" style={{ color: 'var(--sp-on-surface)' }}>
                {currentUser?.fullName || 'Unknown User'}
              </h2>
              <p className="mt-1 text-sm" style={{ color: 'var(--sp-on-surface-variant)' }}>
                {currentUser?.email}
              </p>
              <p className="mt-0.5 text-sm" style={{ color: 'var(--sp-on-surface-variant)' }}>
                {currentUser?.phone}
              </p>

              {/* KYC Badge */}
              <div className="mt-3 flex justify-center">
                <span
                  className={`ms-filled inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${kycBadge.bg} ${kycBadge.color}`}
                >
                  <span className="ms" style={{ fontSize: 14 }}>{kycBadge.icon}</span>
                  {kycBadge.label}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Account Section */}
          <MenuSection title="Account">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <MenuItem icon="person" label="Personal Data" onClick={() => setScreen('settings')} />
              <MenuItem icon="badge" label="KYC Verification" onClick={() => setScreen('kyc')} trailing={
                <span className={`text-xs font-semibold ${kycBadge.color}`}>
                  {kycBadge.label}
                </span>
              } />
              <MenuItem icon="location_on" label="Address" />
              <MenuItem icon="phone" label="Phone" trailing={
                <span className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                  {currentUser?.phone}
                </span>
              } />
            </div>
          </MenuSection>

          {/* Finance Section */}
          <MenuSection title="Finance">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <MenuItem icon="credit_card" label="Payment Methods" />
              <MenuItem icon="account_balance" label="Bank Accounts" />
            </div>
          </MenuSection>

          {/* Preferences Section */}
          <MenuSection title="Preferences">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <MenuItem icon="language" label="Language" trailing={
                <span className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>English</span>
              } />
              <div className="flex items-center gap-3 px-4 py-3.5">
                <span className="ms" style={{ color: 'var(--sp-on-surface-variant)' }}>
                  {isDarkMode ? 'dark_mode' : 'light_mode'}
                </span>
                <span className="flex-1 text-sm font-medium" style={{ color: 'var(--sp-on-surface)' }}>
                  Theme
                </span>
                <button
                  onClick={toggleDarkMode}
                  className="touch-feedback relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200"
                  style={{
                    backgroundColor: isDarkMode ? 'var(--sp-primary)' : 'var(--sp-outline-variant)',
                  }}
                >
                  <motion.div
                    className="absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-sm"
                    animate={{ left: isDarkMode ? 22 : 2 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                </button>
              </div>
            </div>
          </MenuSection>

          {/* Security Section */}
          <MenuSection title="Security">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <MenuItem icon="shield" label="Security Settings" onClick={() => setScreen('security')} />
              <MenuItem icon="lock" label="Change PIN" />
              <MenuItem icon="fingerprint" label="Biometrics" />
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
          <motion.div variants={fadeUpVariants} custom={7}>
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="touch-feedback glass-card standard-shadow flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold transition-opacity disabled:opacity-50"
              style={{ color: 'var(--sp-error)' }}
            >
              <span className="ms ms-filled">{isLoggingOut ? 'progress_activity' : 'logout'}</span>
              {isLoggingOut ? 'Logging out...' : 'Log Out'}
            </button>
          </motion.div>

          {/* Delete Account */}
          <motion.div variants={fadeUpVariants} custom={8}>
            <button
              className="touch-feedback mx-auto block text-xs font-medium underline decoration-current/30 underline-offset-2"
              style={{ color: 'var(--sp-on-surface-variant)' }}
            >
              Delete Account
            </button>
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
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const toggleDarkMode = useAppStore((s) => s.toggleDarkMode);

  const [darkMode, setDarkMode] = useState(isDarkMode);
  const [pushNotifs, setPushNotifs] = useState(true);
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [biometricLogin, setBiometricLogin] = useState(false);
  const [language, setLanguage] = useState<'ID' | 'EN'>('EN');
  const [currency, setCurrency] = useState<'IDR' | 'USD'>('IDR');
  const [themeColor, setThemeColor] = useState(0);

  const handleDarkToggle = (v: boolean) => {
    setDarkMode(v);
    toggleDarkMode();
  };

  const themeColors = [
    { label: 'Blue', value: '#0040df' },
    { label: 'Purple', value: '#632ecd' },
    { label: 'Teal', value: '#006c4f' },
    { label: 'Red', value: '#ba1a1a' },
  ];

  return (
    <motion.div
      className="no-scrollbar min-h-dvh bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <ScreenHeader title="Settings" onBack={goBack} />

      <div className="custom-scrollbar mx-auto max-w-lg overflow-y-auto px-4 pb-8 pt-2" style={{ maxHeight: 'calc(100dvh - 56px)' }}>
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-4"
        >
          {/* Toggles */}
          <MenuSection title="Notifications & Security">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <ToggleItem icon="dark_mode" label="Dark Mode" checked={darkMode} onChange={handleDarkToggle} />
              <ToggleItem icon="notifications_active" label="Push Notifications" checked={pushNotifs} onChange={setPushNotifs} />
              <ToggleItem icon="mail" label="Email Notifications" checked={emailNotifs} onChange={setEmailNotifs} />
              <ToggleItem icon="fingerprint" label="Biometric Login" checked={biometricLogin} onChange={setBiometricLogin} />
            </div>
          </MenuSection>

          {/* Selections */}
          <MenuSection title="Preferences">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              {/* Language */}
              <div className="flex items-center gap-3 px-4 py-3.5">
                <span className="ms" style={{ color: 'var(--sp-on-surface-variant)' }}>language</span>
                <span className="flex-1 text-sm font-medium" style={{ color: 'var(--sp-on-surface)' }}>Language</span>
                <div className="flex overflow-hidden rounded-lg" style={{ background: 'var(--sp-surface-container)' }}>
                  {(['EN', 'ID'] as const).map((lang) => (
                    <button
                      key={lang}
                      onClick={() => setLanguage(lang)}
                      className={`touch-feedback px-3 py-1 text-xs font-semibold transition-all duration-200 ${language === lang ? 'rounded-lg text-white shadow-sm' : ''}`}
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
              {/* Currency */}
              <div className="flex items-center gap-3 px-4 py-3.5">
                <span className="ms" style={{ color: 'var(--sp-on-surface-variant)' }}>currency_exchange</span>
                <span className="flex-1 text-sm font-medium" style={{ color: 'var(--sp-on-surface)' }}>Currency</span>
                <div className="flex overflow-hidden rounded-lg" style={{ background: 'var(--sp-surface-container)' }}>
                  {(['IDR', 'USD'] as const).map((cur) => (
                    <button
                      key={cur}
                      onClick={() => setCurrency(cur)}
                      className={`touch-feedback px-3 py-1 text-xs font-semibold transition-all duration-200 ${currency === cur ? 'rounded-lg text-white shadow-sm' : ''}`}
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
              {/* Theme Color */}
              <div className="flex items-center gap-3 px-4 py-3.5">
                <span className="ms" style={{ color: 'var(--sp-on-surface-variant)' }}>palette</span>
                <span className="flex-1 text-sm font-medium" style={{ color: 'var(--sp-on-surface)' }}>Theme Color</span>
                <div className="flex gap-2">
                  {themeColors.map((c, i) => (
                    <button
                      key={c.label}
                      onClick={() => setThemeColor(i)}
                      className={`touch-feedback h-7 w-7 rounded-full transition-transform ${themeColor === i ? 'scale-110 ring-2 ring-offset-2' : ''}`}
                      style={{
                        backgroundColor: c.value,
                        ringColor: c.value,
                        ...(themeColor === i ? { boxShadow: `0 0 0 2px var(--sp-surface), 0 0 0 4px ${c.value}` } : {}),
                      }}
                      aria-label={c.label}
                    />
                  ))}
                </div>
              </div>
            </div>
          </MenuSection>

          {/* Data */}
          <MenuSection title="Data">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <MenuItem icon="download" label="Export Data" onClick={() => toast.success('Data export started')} />
              <MenuItem
                icon="delete_sweep"
                label="Clear Cache"
                onClick={() => {
                  toast.success('Cache cleared');
                }}
              />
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
              <MenuItem icon="star_rate" label="Rate App" onClick={() => toast.info('Redirecting to store...')} />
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

const MOCK_DEVICES = [
  { id: '1', name: 'iPhone 15 Pro', type: 'Mobile', lastActive: 'Active now', icon: 'phone_iphone', isCurrent: true },
  { id: '2', name: 'MacBook Pro', type: 'Desktop', lastActive: '2h ago', icon: 'laptop_mac', isCurrent: false },
  { id: '3', name: 'iPad Air', type: 'Tablet', lastActive: '3d ago', icon: 'tablet_mac', isCurrent: false },
];

const MOCK_ACTIVITY = [
  { id: '1', action: 'Login from iPhone 15 Pro', time: 'Today, 09:30', icon: 'login', type: 'success' },
  { id: '2', action: 'Password changed', time: 'Yesterday, 14:22', icon: 'key', type: 'success' },
  { id: '3', action: 'Login attempt from unknown device', time: '3 days ago', icon: 'warning', type: 'warning' },
  { id: '4', action: 'Biometric enabled', time: '1 week ago', icon: 'fingerprint', type: 'success' },
  { id: '5', action: 'Account recovery initiated', time: '2 weeks ago', icon: 'help', type: 'info' },
];

export function SecurityScreen() {
  const goBack = useAppStore((s) => s.goBack);
  const setScreen = useAppStore((s) => s.setScreen);

  const [twoFA, setTwoFA] = useState(true);
  const [biometric, setBiometric] = useState(true);
  const [faceID, setFaceID] = useState(false);
  const [trustedDevice, setTrustedDevice] = useState(true);
  const [showDevices, setShowDevices] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [isFrozen, setIsFrozen] = useState(false);

  const enabledCount = [twoFA, biometric, faceID, trustedDevice].filter(Boolean).length;
  const score = Math.round((enabledCount / 4) * 100);

  const scoreColor = score >= 75 ? '#006c4f' : score >= 50 ? '#e67e00' : '#ba1a1a';
  const scoreLabel = score >= 75 ? 'Strong' : score >= 50 ? 'Moderate' : 'Weak';

  const circumference = 2 * Math.PI * 54;
  const strokeDashoffset = circumference - (score / 100) * circumference;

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
            <div className="glass-card premium-shadow rounded-2xl p-6 text-center">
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
                {enabledCount} of 4 features enabled
              </p>
            </div>
          </motion.div>

          {/* Security Features */}
          <MenuSection title="Security Features">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <ToggleItem icon="shield_lock" label="Two-Factor Authentication (2FA)" checked={twoFA} onChange={setTwoFA} />
              <ToggleItem icon="fingerprint" label="Biometric Login" checked={biometric} onChange={setBiometric} />
              <ToggleItem icon="face" label="Face ID" checked={faceID} onChange={setFaceID} />
              <ToggleItem icon="verified_device" label="Trusted Device" checked={trustedDevice} onChange={setTrustedDevice} description="Skip verification on this device" />
            </div>
          </MenuSection>

          {/* Actions */}
          <MenuSection title="Account Actions">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              <MenuItem icon="lock" label="Change Password" onClick={() => toast.info('Password change flow')} />
              <MenuItem icon="devices" label="Device Management" onClick={() => setShowDevices(!showDevices)} />
            </div>
          </MenuSection>

          {/* Device List */}
          <AnimatePresence>
            {showDevices && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
              >
                <MenuSection title="Logged-In Devices">
                  <div className="divide-y divide-[var(--sp-outline-variant)]">
                    {MOCK_DEVICES.map((device) => (
                      <div key={device.id} className="flex items-center gap-3 px-4 py-3.5">
                        <span className="ms" style={{ color: 'var(--sp-on-surface-variant)' }}>
                          {device.icon}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate" style={{ color: 'var(--sp-on-surface)' }}>
                            {device.name}
                            {device.isCurrent && (
                              <span className="ml-2 inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                                Current
                              </span>
                            )}
                          </p>
                          <p className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                            {device.lastActive}
                          </p>
                        </div>
                        {!device.isCurrent && (
                          <button
                            className="touch-feedback text-xs font-semibold px-2 py-1 rounded-lg"
                            style={{ color: 'var(--sp-error)', background: 'var(--sp-error-container)' }}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </MenuSection>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Activity Log */}
          <MenuSection title="Activity Log">
            <div className="divide-y divide-[var(--sp-outline-variant)]">
              {MOCK_ACTIVITY.map((item) => (
                <div key={item.id} className="flex items-start gap-3 px-4 py-3.5">
                  <span
                    className={`ms mt-0.5 ${
                      item.type === 'success'
                        ? 'ms-filled text-emerald-500'
                        : item.type === 'warning'
                          ? 'ms-filled text-amber-500'
                          : 'text-sky-500'
                    }`}
                    style={{ fontSize: 20 }}
                  >
                    {item.icon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium" style={{ color: 'var(--sp-on-surface)' }}>
                      {item.action}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                      {item.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </MenuSection>

          {/* Authenticator Setup */}
          <motion.div variants={fadeUpVariants} custom={6}>
            <button
              onClick={() => setScreen('authenticator-setup')}
              className="touch-feedback glass-card standard-shadow flex w-full items-center gap-3 rounded-2xl px-4 py-3.5"
              style={{ color: 'var(--sp-primary)' }}
            >
              <span className="ms ms-filled" style={{ color: 'var(--sp-primary)' }}>qr_code_2</span>
              <span className="text-sm font-semibold">Authenticator App Setup</span>
              <span className="ms ml-auto" style={{ color: 'var(--sp-outline)', fontSize: 18 }}>chevron_right</span>
            </button>
          </motion.div>

          {/* Freeze Account */}
          <motion.div variants={fadeUpVariants} custom={7}>
            <button
              onClick={() => {
                setIsFrozen(!isFrozen);
                toast[isFrozen ? 'success' : 'warning'](
                  isFrozen ? 'Account unfrozen successfully' : 'Account frozen. All transactions are disabled.'
                );
              }}
              className={`touch-feedback flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold shadow-sm transition-colors ${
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

type NotifFilter = 'all' | 'transfer' | 'payment' | 'promo' | 'security';

export function NotificationsScreen() {
  const goBack = useAppStore((s) => s.goBack);
  const setScreen = useAppStore((s) => s.setScreen);
  const currentUser = useAppStore((s) => s.currentUser);
  const notifications = useAppStore((s) => s.notifications);
  const setNotifications = useAppStore((s) => s.setNotifications);

  const [activeFilter, setActiveFilter] = useState<NotifFilter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'all') return notifications;
    return notifications.filter((n) => n.type === activeFilter);
  }, [notifications, activeFilter]);

  const handleMarkAllRead = async () => {
    if (!currentUser) return;
    try {
      await markAllNotificationsRead(currentUser.uid);
      setNotifications(notifications.map((n) => ({ ...n, read: true })));
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to mark all as read');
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
    // Navigate based on type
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

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1200);
  };

  const filterTabs: { key: NotifFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'transfer', label: 'Transfer' },
    { key: 'payment', label: 'Payment' },
    { key: 'promo', label: 'Promo' },
    { key: 'security', label: 'Security' },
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
      <header className="sticky top-0 z-30 glass px-4 pb-3 pt-3">
        <div className="flex items-center gap-3">
          <button
            onClick={goBack}
            className="flex h-10 w-10 items-center justify-center rounded-full touch-feedback"
            style={{ background: 'var(--sp-surface-container)' }}
            aria-label="Go back"
          >
            <span className="ms" style={{ color: 'var(--sp-on-surface)' }}>arrow_back</span>
          </button>
          <h1 className="flex-1 text-lg font-bold" style={{ color: 'var(--sp-on-surface)' }}>
            Notifications
          </h1>
          <button
            onClick={handleMarkAllRead}
            className="touch-feedback rounded-full px-3 py-1.5 text-xs font-semibold"
            style={{ color: 'var(--sp-primary)', background: 'var(--sp-surface-container)' }}
          >
            Mark All Read
          </button>
        </div>
      </header>

      {/* Filter Tabs */}
      <div className="sticky top-[56px] z-20 glass px-4 pb-2 pt-1">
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
            </button>
          ))}
        </div>
      </div>

      {/* Pull to refresh indicator */}
      <AnimatePresence>
        {refreshing && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex justify-center py-3"
          >
            <div
              className="h-6 w-6 animate-spin rounded-full border-2 border-t-transparent"
              style={{ borderColor: 'var(--sp-primary)', borderTopColor: 'transparent' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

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
              No notifications yet
            </p>
            <p className="mt-1 text-sm" style={{ color: 'var(--sp-on-surface-variant)' }}>
              We&apos;ll let you know when something arrives
            </p>
          </motion.div>
        ) : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            key={activeFilter}
          >
            {filteredNotifications.map((notif, i) => {
              const iconInfo = getNotifIcon(notif.type);
              return (
                <motion.button
                  key={notif.id}
                  variants={slideInRight}
                  onClick={() => handleNotifTap(notif)}
                  className={`touch-feedback mb-2 flex w-full items-start gap-3 rounded-2xl p-4 text-left transition-colors ${
                    notif.read ? '' : 'glass-card standard-shadow'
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

function generateAIResponse(
  action: string,
  transactions: ReturnType<typeof useAppStore.getState>['transactions'],
  billReminders: ReturnType<typeof useAppStore.getState>['billReminders'],
  wallets: ReturnType<typeof useAppStore.getState>['wallets'],
): string {
  const txns = transactions || [];
  const bills = billReminders || [];

  if (action === 'analyze') {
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
      const topCat = sortedCats[0][0];
      const topPct = totalExpense > 0 ? ((sortedCats[0][1] / totalExpense) * 100).toFixed(0) : '0';
      response += `\n💡 Your highest spending category is **${topCat}** at ${topPct}% of total expenses. Consider setting a budget for this category.`;
    }

    return response;
  }

  if (action === 'predict') {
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

    const walletBalance = wallets.reduce((sum, w) => sum + w.balance, 0);
    if (walletBalance < totalUpcoming) {
      response += `⚠️ Your current balance (${formatCurrency(walletBalance, currency)}) may not cover all upcoming bills. Consider topping up soon.`;
    } else {
      response += `✅ Your current balance can cover all upcoming bills with ${formatCurrency(walletBalance - totalUpcoming, currency)} remaining.`;
    }

    return response;
  }

  if (action === 'savings') {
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
    const currency = txns[0]?.currency || 'IDR';
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;

    const tips: string[] = [];
    tips.push(`Your current savings rate is **${savingsRate.toFixed(1)}%**. The recommended rate is 20% or higher.`);

    if (savingsRate < 20) {
      const targetSavings = totalIncome * 0.2;
      const neededReduction = totalExpense - (totalIncome - targetSavings);
      tips.push(`💡 Try to reduce monthly expenses by ${formatCurrency(Math.max(0, neededReduction), currency)} to hit the 20% savings goal.`);
    }

    const categoryMap: Record<string, number> = {};
    expenses.forEach((t) => {
      const cat = t.category || 'Other';
      categoryMap[cat] = (categoryMap[cat] || 0) + t.amount;
    });
    const sortedCats = Object.entries(categoryMap).sort(([, a], [, b]) => b - a);
    if (sortedCats.length > 0) {
      tips.push(`💡 Your biggest expense is **${sortedCats[0][0]}**. Look for cheaper alternatives or set a monthly cap.`);
    }

    tips.push(`💡 Automate your savings — set up auto-transfer to your savings wallet right after receiving income.`);
    tips.push(`💡 Review subscriptions regularly and cancel unused ones.`);
    tips.push(`💡 Use the 50/30/20 rule: 50% needs, 30% wants, 20% savings.`);

    let response = `💡 **Personalized Savings Tips**\n\n`;
    response += tips.join('\n\n');
    return response;
  }

  if (action === 'health') {
    if (txns.length === 0) {
      return "I need some transaction data to calculate your financial health score. Make some transactions and come back for a detailed assessment!";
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

    if (totalExpense / (income.length || 1) < totalIncome / (income.length || 1) * 0.7) score += 10;
    if (bills.length > 0 && bills.filter((b) => b.isPaid).length === bills.length) score += 10;
    if (txns.length > 20) score += 10;
    score = Math.min(100, Math.max(0, score));

    const scoreLabel =
      score >= 80 ? 'Excellent 🟢' : score >= 60 ? 'Good 🟡' : score >= 40 ? 'Fair 🟠' : 'Needs Improvement 🔴';

    let response = `🏥 **Financial Health Score**\n\n`;
    response += `**Overall Score: ${score}/100** — ${scoreLabel}\n\n`;
    response += `**Breakdown:**\n`;
    response += `• Income: ${formatCurrency(totalIncome, currency)}\n`;
    response += `• Expenses: ${formatCurrency(totalExpense, currency)}\n`;
    response += `• Savings Rate: ${savingsRate.toFixed(1)}%\n`;
    response += `• Bills Paid: ${bills.filter((b) => b.isPaid).length}/${bills.length}\n\n`;

    if (score >= 80) {
      response += `🌟 Great job! Your finances are in excellent shape. Keep up the disciplined saving and spending habits.`;
    } else if (score >= 60) {
      response += `👍 Good progress! Focus on increasing your savings rate and staying on top of bill payments to improve your score.`;
    } else {
      response += `⚠️ Your financial health needs attention. Try to increase income, reduce unnecessary expenses, and set up a budget.`;
    }

    return response;
  }

  return "I'm Sigma AI, your financial assistant. I can help you analyze spending, predict bills, give savings tips, and assess your financial health. Try one of the quick actions below!";
}

export function AiChatScreen() {
  const goBack = useAppStore((s) => s.goBack);
  const transactions = useAppStore((s) => s.transactions);
  const billReminders = useAppStore((s) => s.billReminders);
  const wallets = useAppStore((s) => s.wallets);

  const [messages, setMessages] = useState<LocalChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        "Hi! I'm **Sigma AI**, your personal financial assistant. 🤖\n\nI can help you:\n• 📊 Analyze your spending patterns\n• 📅 Predict upcoming bills\n• 💡 Give personalized savings tips\n• 🏥 Assess your financial health\n\nTry a quick action below or ask me anything!",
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

      // Simulate AI thinking delay
      setTimeout(() => {
        const aiMsg: LocalChatMessage = {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          content: generateAIResponse(text.toLowerCase(), transactions, billReminders, wallets),
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, aiMsg]);
        setIsTyping(false);
      }, 800 + Math.random() * 700);
    },
    [transactions, billReminders, wallets],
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
      <header className="shrink-0 glass px-4 pb-3 pt-3">
        <div className="flex items-center gap-3">
          <button
            onClick={goBack}
            className="flex h-10 w-10 items-center justify-center rounded-full touch-feedback"
            style={{ background: 'var(--sp-surface-container)' }}
            aria-label="Go back"
          >
            <span className="ms" style={{ color: 'var(--sp-on-surface)' }}>arrow_back</span>
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-bold" style={{ color: 'var(--sp-on-surface)' }}>
              Sigma AI
            </h1>
          </div>
          <span className="ms ms-filled" style={{ fontSize: 28, color: 'var(--sp-tertiary)' }}>
            psychology
          </span>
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
              variants={slideInRight}
              className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {msg.role === 'assistant' && (
                <div
                  className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                  style={{ background: 'linear-gradient(135deg, var(--sp-tertiary), var(--sp-tertiary-container))' }}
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
                    ? { backgroundColor: 'var(--sp-primary-container)', color: 'var(--sp-on-primary)' }
                    : { backgroundColor: 'var(--sp-surface-container-low)', color: 'var(--sp-on-surface)' }
                }
              >
                <div className="whitespace-pre-wrap">
                  {msg.content.split('\n').map((line, i) => {
                    // Simple markdown bold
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
                className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                style={{ background: 'linear-gradient(135deg, var(--sp-tertiary), var(--sp-tertiary-container))' }}
              >
                <SigmaIcon size={16} className="text-white" />
              </div>
              <div
                className="rounded-2xl rounded-tl-md px-4 py-3"
                style={{ backgroundColor: 'var(--sp-surface-container-low)' }}
              >
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: 'var(--sp-outline)' }}
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>

      {/* Quick Actions */}
      <div className="shrink-0 border-t px-4 pt-3" style={{ borderColor: 'var(--sp-outline-variant)' }}>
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
              <span className="ms" style={{ fontSize: 16, color: 'var(--sp-tertiary)' }}>
                {action.icon}
              </span>
              {action.label}
            </button>
          ))}
        </div>

        {/* Input */}
        <div className="flex items-center gap-2 pb-4">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Sigma AI anything..."
            className="flex-1 rounded-full px-4 py-3 text-sm outline-none transition-shadow focus:ring-2"
            style={{
              backgroundColor: 'var(--sp-surface-container)',
              color: 'var(--sp-on-surface)',
              ringColor: 'var(--sp-primary)',
            }}
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim()}
            className="touch-feedback flex h-11 w-11 items-center justify-center rounded-full text-white transition-opacity disabled:opacity-40"
            style={{ backgroundColor: 'var(--sp-primary)' }}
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
  { label: 'ID Document', icon: 'badge' },
  { label: 'Selfie', icon: 'photo_camera' },
  { label: 'Verification', icon: 'verified' },
];

export function KycScreen() {
  const goBack = useAppStore((s) => s.goBack);
  const currentUser = useAppStore((s) => s.currentUser);

  const [step, setStep] = useState(0);

  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [idNumber, setIdNumber] = useState('');
  const [idType, setIdType] = useState<'KTP' | 'Passport'>('KTP');
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');
  const [documentUploaded, setDocumentUploaded] = useState(false);
  const [selfieTaken, setSelfieTaken] = useState(false);

  const isStepValid = useMemo(() => {
    switch (step) {
      case 0:
        return fullName.trim() !== '' && idNumber.trim() !== '' && dob !== '';
      case 1:
        return documentUploaded;
      case 2:
        return selfieTaken;
      case 3:
        return true;
      default:
        return false;
    }
  }, [step, fullName, idNumber, dob, documentUploaded, selfieTaken]);

  const handleNext = () => {
    if (step < 3) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
    else goBack();
  };

  return (
    <motion.div
      className="no-scrollbar flex min-h-dvh flex-col bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Header */}
      <header className="shrink-0 glass px-4 pb-3 pt-3">
        <div className="flex items-center gap-3">
          <button
            onClick={handleBack}
            className="flex h-10 w-10 items-center justify-center rounded-full touch-feedback"
            style={{ background: 'var(--sp-surface-container)' }}
            aria-label="Go back"
          >
            <span className="ms" style={{ color: 'var(--sp-on-surface)' }}>arrow_back</span>
          </button>
          <h1 className="flex-1 text-lg font-bold" style={{ color: 'var(--sp-on-surface)' }}>
            Identity Verification
          </h1>
        </div>
      </header>

      <div className="custom-scrollbar mx-auto flex max-w-lg flex-1 flex-col overflow-y-auto px-4 pb-8 pt-4">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="flex flex-1 flex-col"
        >
          {/* Step Indicator */}
          <motion.div variants={fadeUpVariants} custom={0} className="mb-6">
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
                      className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold shrink-0 ${
                        i < step
                          ? 'text-white'
                          : i === step
                            ? 'text-white'
                            : ''
                      }`}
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
                    {i < 3 && (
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
                      <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-shadow focus:ring-2"
                        style={{
                          backgroundColor: 'var(--sp-surface-container-low)',
                          color: 'var(--sp-on-surface)',
                          ringColor: 'var(--sp-primary)',
                        }}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>
                        ID Type
                      </label>
                      <div className="flex gap-2">
                        {(['KTP', 'Passport'] as const).map((type) => (
                          <button
                            key={type}
                            onClick={() => setIdType(type)}
                            className={`touch-feedback flex-1 rounded-xl py-3 text-sm font-semibold transition-all ${
                              idType === type ? 'text-white shadow-sm' : ''
                            }`}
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
                      <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>
                        {idType} Number
                      </label>
                      <input
                        type="text"
                        value={idNumber}
                        onChange={(e) => setIdNumber(e.target.value)}
                        placeholder={`Enter your ${idType} number`}
                        className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-shadow focus:ring-2"
                        style={{
                          backgroundColor: 'var(--sp-surface-container-low)',
                          color: 'var(--sp-on-surface)',
                          ringColor: 'var(--sp-primary)',
                        }}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>
                        Date of Birth
                      </label>
                      <input
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-shadow focus:ring-2"
                        style={{
                          backgroundColor: 'var(--sp-surface-container-low)',
                          color: 'var(--sp-on-surface)',
                          ringColor: 'var(--sp-primary)',
                        }}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sp-on-surface-variant)' }}>
                        Address
                      </label>
                      <textarea
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Enter your residential address"
                        rows={3}
                        className="w-full resize-none rounded-xl px-4 py-3 text-sm outline-none transition-shadow focus:ring-2"
                        style={{
                          backgroundColor: 'var(--sp-surface-container-low)',
                          color: 'var(--sp-on-surface)',
                          ringColor: 'var(--sp-primary)',
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 1: ID Document Upload */}
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-bold mb-1" style={{ color: 'var(--sp-on-surface)' }}>
                      Upload ID Document
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                      Take a clear photo of your {idType} or upload from gallery.
                    </p>
                  </div>

                  {!documentUploaded ? (
                    <div className="space-y-4">
                      <div
                        className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8"
                        style={{ borderColor: 'var(--sp-outline-variant)', background: 'var(--sp-surface-container-low)' }}
                      >
                        <span className="ms mb-3" style={{ fontSize: 48, color: 'var(--sp-outline)' }}>
                          badge
                        </span>
                        <p className="text-sm font-medium" style={{ color: 'var(--sp-on-surface)' }}>
                          Document Preview
                        </p>
                        <p className="mt-1 text-xs text-center" style={{ color: 'var(--sp-on-surface-variant)' }}>
                          Your uploaded document will appear here
                        </p>
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={() => {
                            setDocumentUploaded(true);
                            toast.success('Document uploaded successfully');
                          }}
                          className="touch-feedback flex flex-1 flex-col items-center gap-2 rounded-2xl p-4"
                          style={{ backgroundColor: 'var(--sp-surface-container)' }}
                        >
                          <span className="ms ms-filled" style={{ fontSize: 28, color: 'var(--sp-primary)' }}>
                            photo_camera
                          </span>
                          <span className="text-xs font-semibold" style={{ color: 'var(--sp-on-surface)' }}>
                            Camera
                          </span>
                        </button>
                        <button
                          onClick={() => {
                            setDocumentUploaded(true);
                            toast.success('Document uploaded successfully');
                          }}
                          className="touch-feedback flex flex-1 flex-col items-center gap-2 rounded-2xl p-4"
                          style={{ backgroundColor: 'var(--sp-surface-container)' }}
                        >
                          <span className="ms ms-filled" style={{ fontSize: 28, color: 'var(--sp-primary)' }}>
                            photo_library
                          </span>
                          <span className="text-xs font-semibold" style={{ color: 'var(--sp-on-surface)' }}>
                            Gallery
                          </span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                    >
                      <div
                        className="flex flex-col items-center justify-center rounded-2xl p-6"
                        style={{ backgroundColor: 'var(--sp-surface-container)' }}
                      >
                        <span className="ms ms-filled mb-3" style={{ fontSize: 48, color: 'var(--sp-secondary)' }}>
                          check_circle
                        </span>
                        <p className="text-sm font-bold" style={{ color: 'var(--sp-on-surface)' }}>
                          Document Uploaded
                        </p>
                        <p className="mt-1 text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                          {idType} — {idNumber}
                        </p>
                        <button
                          onClick={() => setDocumentUploaded(false)}
                          className="touch-feedback mt-3 text-xs font-semibold underline"
                          style={{ color: 'var(--sp-primary)' }}
                        >
                          Re-upload
                        </button>
                      </div>
                    </motion.div>
                  )}

                  <div className="glass-card rounded-2xl p-4">
                    <p className="text-xs font-semibold mb-2" style={{ color: 'var(--sp-on-surface)' }}>
                      📋 Tips for a clear photo:
                    </p>
                    <ul className="space-y-1.5 text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                      <li className="flex items-start gap-2">
                        <span className="mt-0.5 h-1 w-1 shrink-0 rounded-full bg-[var(--sp-on-surface-variant)]" />
                        Ensure all text is clearly visible
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="mt-0.5 h-1 w-1 shrink-0 rounded-full bg-[var(--sp-on-surface-variant)]" />
                        Avoid glare and shadows
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="mt-0.5 h-1 w-1 shrink-0 rounded-full bg-[var(--sp-on-surface-variant)]" />
                        All four corners must be in frame
                      </li>
                    </ul>
                  </div>
                </div>
              )}

              {/* Step 2: Selfie */}
              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-bold mb-1" style={{ color: 'var(--sp-on-surface)' }}>
                      Take a Selfie
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                      We need a selfie to verify your identity against your ID document.
                    </p>
                  </div>

                  {!selfieTaken ? (
                    <div className="space-y-4">
                      <div
                        className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8"
                        style={{ borderColor: 'var(--sp-outline-variant)', background: 'var(--sp-surface-container-low)' }}
                      >
                        {/* Face outline */}
                        <div className="mb-4 flex h-32 w-32 items-center justify-center rounded-full border-2" style={{ borderColor: 'var(--sp-outline)' }}>
                          <span className="ms" style={{ fontSize: 48, color: 'var(--sp-outline)' }}>
                            face
                          </span>
                        </div>
                        <p className="text-sm font-medium" style={{ color: 'var(--sp-on-surface)' }}>
                          Position your face in the center
                        </p>
                      </div>

                      <div className="glass-card rounded-2xl p-4">
                        <p className="text-xs font-semibold mb-2" style={{ color: 'var(--sp-on-surface)' }}>
                          📸 Selfie guidelines:
                        </p>
                        <ul className="space-y-1.5 text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                          <li className="flex items-start gap-2">
                            <span className="mt-0.5 h-1 w-1 shrink-0 rounded-full bg-[var(--sp-on-surface-variant)]" />
                            Remove glasses, hats, and masks
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="mt-0.5 h-1 w-1 shrink-0 rounded-full bg-[var(--sp-on-surface-variant)]" />
                            Ensure good, even lighting
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="mt-0.5 h-1 w-1 shrink-0 rounded-full bg-[var(--sp-on-surface-variant)]" />
                            Look straight at the camera
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="mt-0.5 h-1 w-1 shrink-0 rounded-full bg-[var(--sp-on-surface-variant)]" />
                            Keep a neutral expression
                          </li>
                        </ul>
                      </div>

                      <button
                        onClick={() => {
                          setSelfieTaken(true);
                          toast.success('Selfie captured successfully');
                        }}
                        className="touch-feedback flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold text-white"
                        style={{ backgroundColor: 'var(--sp-primary)' }}
                      >
                        <span className="ms ms-filled">photo_camera</span>
                        Take Selfie
                      </button>
                    </div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="space-y-4"
                    >
                      <div
                        className="flex flex-col items-center justify-center rounded-2xl p-6"
                        style={{ backgroundColor: 'var(--sp-surface-container)' }}
                      >
                        <div className="mb-3 flex h-24 w-24 items-center justify-center rounded-full" style={{ background: 'var(--sp-surface-container-low)' }}>
                          <span className="ms ms-filled" style={{ fontSize: 40, color: 'var(--sp-secondary)' }}>
                            face
                          </span>
                        </div>
                        <p className="text-sm font-bold" style={{ color: 'var(--sp-on-surface)' }}>
                          Selfie Captured
                        </p>
                        <button
                          onClick={() => setSelfieTaken(false)}
                          className="touch-feedback mt-3 text-xs font-semibold underline"
                          style={{ color: 'var(--sp-primary)' }}
                        >
                          Retake
                        </button>
                      </div>
                    </motion.div>
                  )}
                </div>
              )}

              {/* Step 3: Verification Status */}
              {step === 3 && (
                <div className="flex flex-1 flex-col items-center justify-center space-y-4 py-8">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.2 }}
                  >
                    <div
                      className="flex h-28 w-28 items-center justify-center rounded-full"
                      style={{ background: 'linear-gradient(135deg, var(--sp-primary), var(--sp-primary-container))' }}
                    >
                      <span className="ms ms-filled text-white" style={{ fontSize: 56 }}>
                        hourglass_top
                      </span>
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="text-center"
                  >
                    <h2 className="text-xl font-bold" style={{ color: 'var(--sp-on-surface)' }}>
                      Under Review
                    </h2>
                    <p className="mt-2 max-w-xs text-sm leading-relaxed" style={{ color: 'var(--sp-on-surface-variant)' }}>
                      Your identity documents have been submitted and are currently being reviewed. This usually takes 1-2 business days.
                    </p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6 }}
                    className="glass-card w-full rounded-2xl p-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>Full Name</span>
                        <span className="text-xs font-semibold" style={{ color: 'var(--sp-on-surface)' }}>{fullName}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>ID Type</span>
                        <span className="text-xs font-semibold" style={{ color: 'var(--sp-on-surface)' }}>{idType}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>ID Number</span>
                        <span className="text-xs font-semibold" style={{ color: 'var(--sp-on-surface)' }}>{idNumber}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>Status</span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                          <span className="ms" style={{ fontSize: 12 }}>schedule</span>
                          Pending
                        </span>
                      </div>
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                    className="w-full"
                  >
                    <button
                      onClick={goBack}
                      className="touch-feedback w-full rounded-2xl px-4 py-3.5 text-sm font-semibold"
                      style={{ backgroundColor: 'var(--sp-surface-container)', color: 'var(--sp-on-surface)' }}
                    >
                      Done
                    </button>
                  </motion.div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Navigation Buttons (hidden on step 3) */}
          {step < 3 && (
            <motion.div
              variants={fadeUpVariants}
              custom={10}
              className="mt-auto flex gap-3 pt-6"
            >
              {step > 0 && (
                <button
                  onClick={() => setStep(step - 1)}
                  className="touch-feedback flex-1 rounded-2xl px-4 py-3.5 text-sm font-semibold"
                  style={{ backgroundColor: 'var(--sp-surface-container)', color: 'var(--sp-on-surface)' }}
                >
                  Back
                </button>
              )}
              <button
                onClick={handleNext}
                disabled={!isStepValid}
                className="touch-feedback flex-1 rounded-2xl px-4 py-3.5 text-sm font-semibold text-white transition-opacity disabled:opacity-40"
                style={{ backgroundColor: 'var(--sp-primary)' }}
              >
                {step === 2 ? 'Submit' : 'Next'}
              </button>
            </motion.div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// 7. PRIVACY POLICY SCREEN
// ═══════════════════════════════════════════════════════════════════

function LegalContentWrapper({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <motion.div
      className="no-scrollbar flex min-h-dvh flex-col bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <ScreenHeader title={title} onBack={useAppStore((s) => s.goBack)} />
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
            Last updated: January 15, 2025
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
        'We collect information you provide directly, including your name, email address, phone number, date of birth, government-issued ID information, and financial account details when you create an account or use our services. We also collect usage data, device information, and location data when you use the SigmaPay app.',
    },
    {
      title: '2. How We Use Your Information',
      content:
        'Your information is used to provide and improve our financial services, process transactions, verify your identity (KYC), prevent fraud, comply with legal requirements, communicate with you about your account, and personalize your experience within the app.',
    },
    {
      title: '3. Data Sharing',
      content:
        'We do not sell your personal information. We may share data with financial partners, payment processors, and regulatory authorities as required by law. All third-party partners are bound by strict data protection agreements.',
    },
    {
      title: '4. Data Security',
      content:
        'We implement industry-standard security measures including end-to-end encryption, two-factor authentication, secure socket layer (SSL) technology, and regular security audits to protect your personal and financial data.',
    },
    {
      title: '5. Data Retention',
      content:
        'We retain your personal data for as long as your account is active or as needed to provide services. Financial transaction records are retained for a minimum of 5 years as required by financial regulations. You may request deletion of non-essential data.',
    },
    {
      title: '6. Your Rights',
      content:
        'You have the right to access, correct, or delete your personal information. You can manage your data preferences in Settings. To exercise any of these rights, contact us at privacy@sigmapay.com.',
    },
    {
      title: '7. Cookies & Tracking',
      content:
        'We use essential cookies for app functionality and analytics cookies to understand usage patterns. You can disable non-essential cookies in your device settings. We do not use third-party advertising cookies.',
    },
    {
      title: '8. Contact Us',
      content:
        'If you have questions about this Privacy Policy, contact our Data Protection Officer at privacy@sigmapay.com or write to: SigmaPay Privacy Team, Jl. Sudirman No. 123, Jakarta 12190, Indonesia.',
    },
  ];

  return (
    <LegalContentWrapper title="Privacy Policy">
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
        'By downloading, installing, or using SigmaPay, you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, you must not use the app. These terms constitute a legally binding agreement between you and SigmaPay.',
    },
    {
      title: '2. Account Registration',
      content:
        'You must be at least 18 years old to create an account. You are responsible for providing accurate and complete information during registration. You must keep your account credentials secure and are liable for all activities under your account.',
    },
    {
      title: '3. Financial Services',
      content:
        'SigmaPay provides digital wallet, money transfer, bill payment, and investment services. All financial services are subject to applicable financial regulations. Transaction limits may apply based on your verification level. SigmaPay is not a bank and does not provide banking services.',
    },
    {
      title: '4. Transaction Disputes',
      content:
        'You must report unauthorized transactions within 30 days of the transaction date. SigmaPay will investigate disputes promptly and provide a resolution within 45 business days. Fraudulent claims may result in account suspension.',
    },
    {
      title: '5. Fees & Charges',
      content:
        'SigmaPay reserves the right to charge fees for certain services. All fees will be clearly displayed before you confirm a transaction. We may update our fee structure with 30 days prior notice. Promotional fee waivers are temporary and subject to terms.',
    },
    {
      title: '6. Prohibited Activities',
      content:
        'You may not use SigmaPay for illegal activities, money laundering, terrorism financing, fraud, or any unauthorized purpose. Violation of these restrictions will result in immediate account termination and may be reported to law enforcement.',
    },
    {
      title: '7. Limitation of Liability',
      content:
        'SigmaPay shall not be liable for indirect, incidental, or consequential damages arising from the use of our services. Our total liability shall not exceed the fees paid by you in the 12 months preceding the claim. This limitation applies to the fullest extent permitted by law.',
    },
    {
      title: '8. Modifications',
      content:
        'We reserve the right to modify these Terms of Service at any time. Material changes will be communicated via in-app notification at least 14 days before taking effect. Continued use after modifications constitutes acceptance of the updated terms.',
    },
    {
      title: '9. Governing Law',
      content:
        'These Terms of Service are governed by the laws of the Republic of Indonesia. Any disputes shall be resolved through arbitration in Jakarta, Indonesia. You consent to the exclusive jurisdiction of Indonesian courts for any legal proceedings.',
    },
  ];

  return (
    <LegalContentWrapper title="Terms of Service">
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
// 9. AUTHENTICATOR SETUP SCREEN
// ═══════════════════════════════════════════════════════════════════

export function AuthenticatorSetupScreen() {
  const goBack = useAppStore((s) => s.goBack);
  const [otpValues, setOtpValues] = useState<string[]>(Array(6).fill(''));
  const [isVerified, setIsVerified] = useState(false);

  const secretCode = 'SIGMA J4K7 M9P2 Q5R8 W1T3 Y6U0';

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) {
      // Handle paste
      const digits = value.replace(/\D/g, '').slice(0, 6).split('');
      const newValues = [...Array(6).fill('')];
      digits.forEach((d, i) => {
        if (index + i < 6) newValues[index + i] = d;
      });
      setOtpValues(newValues);
      return;
    }
    if (!/^\d*$/.test(value)) return;
    const newValues = [...otpValues];
    newValues[index] = value;
    setOtpValues(newValues);

    // Auto-focus next
    if (value && index < 5) {
      const next = document.getElementById(`otp-${index + 1}`);
      next?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
      const prev = document.getElementById(`otp-${index - 1}`);
      prev?.focus();
    }
  };

  const handleVerify = () => {
    const code = otpValues.join('');
    if (code.length === 6) {
      setIsVerified(true);
      toast.success('Authenticator enabled successfully!');
    } else {
      toast.error('Please enter the 6-digit code');
    }
  };

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  return (
    <motion.div
      className="no-scrollbar flex min-h-dvh flex-col bg-[var(--sp-surface)]"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <ScreenHeader title="Authenticator Setup" onBack={goBack} />

      <div className="custom-scrollbar mx-auto max-w-lg flex-1 overflow-y-auto px-4 pb-8 pt-4">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-6"
        >
          {!isVerified ? (
            <>
              {/* QR Code Area */}
              <motion.div variants={fadeUpVariants} custom={0}>
                <div className="glass-card premium-shadow rounded-2xl p-6 text-center">
                  <p className="mb-4 text-sm font-semibold" style={{ color: 'var(--sp-on-surface)' }}>
                    Scan QR Code
                  </p>
                  <div
                    className="mx-auto mb-4 flex h-48 w-48 items-center justify-center rounded-2xl"
                    style={{ background: 'var(--sp-surface-container-low)' }}
                  >
                    {/* QR Code placeholder */}
                    <div className="relative h-40 w-40">
                      {/* Grid pattern to simulate QR */}
                      <div className="absolute inset-0 grid grid-cols-8 grid-rows-8 gap-0.5">
                        {Array.from({ length: 64 }).map((_, i) => {
                          const row = Math.floor(i / 8);
                          const col = i % 8;
                          const isCorner =
                            (row < 3 && col < 3) ||
                            (row < 3 && col > 4) ||
                            (row > 4 && col < 3);
                          const isFilled = isCorner || Math.random() > 0.45;
                          return (
                            <div
                              key={i}
                              className="rounded-sm"
                              style={{
                                backgroundColor: isFilled
                                  ? 'var(--sp-on-surface)'
                                  : 'transparent',
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                    Open your authenticator app (Google Authenticator or Authy) and scan this QR code.
                  </p>
                </div>
              </motion.div>

              {/* Manual Entry */}
              <motion.div variants={fadeUpVariants} custom={1}>
                <div className="glass-card rounded-2xl p-4">
                  <p className="mb-2 text-xs font-semibold" style={{ color: 'var(--sp-on-surface)' }}>
                    Can&apos;t scan? Enter this code manually:
                  </p>
                  <div
                    className="flex items-center gap-2 rounded-xl p-3"
                    style={{ background: 'var(--sp-surface-container-low)' }}
                  >
                    <code
                      className="flex-1 text-center text-sm font-mono font-bold tracking-wider"
                      style={{ color: 'var(--sp-on-surface)' }}
                    >
                      {secretCode}
                    </code>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(secretCode);
                        toast.success('Code copied to clipboard');
                      }}
                      className="touch-feedback flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{ background: 'var(--sp-surface-container)' }}
                      aria-label="Copy code"
                    >
                      <span className="ms" style={{ fontSize: 16, color: 'var(--sp-primary)' }}>content_copy</span>
                    </button>
                  </div>
                </div>
              </motion.div>

              {/* Verification Input */}
              <motion.div variants={fadeUpVariants} custom={2}>
                <div className="glass-card rounded-2xl p-6 text-center">
                  <p className="mb-1 text-sm font-semibold" style={{ color: 'var(--sp-on-surface)' }}>
                    Enter Verification Code
                  </p>
                  <p className="mb-4 text-xs" style={{ color: 'var(--sp-on-surface-variant)' }}>
                    Enter the 6-digit code from your authenticator app
                  </p>

                  <div className="flex justify-center gap-2 mb-6">
                    {otpValues.map((val, i) => (
                      <input
                        key={i}
                        id={`otp-${i}`}
                        ref={(el) => { inputRefs.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={val}
                        onChange={(e) => handleOtpChange(i, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(i, e)}
                        className="h-12 w-11 rounded-xl text-center text-lg font-bold outline-none transition-shadow focus:ring-2"
                        style={{
                          backgroundColor: 'var(--sp-surface-container-low)',
                          color: 'var(--sp-on-surface)',
                          ringColor: 'var(--sp-primary)',
                        }}
                      />
                    ))}
                  </div>

                  <button
                    onClick={handleVerify}
                    className="touch-feedback w-full rounded-2xl px-4 py-3.5 text-sm font-semibold text-white"
                    style={{ backgroundColor: 'var(--sp-primary)' }}
                  >
                    Verify & Enable
                  </button>
                </div>
              </motion.div>
            </>
          ) : (
            /* Success State */
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex flex-1 flex-col items-center justify-center py-12"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.2 }}
                className="mb-4 flex h-24 w-24 items-center justify-center rounded-full"
                style={{ background: 'linear-gradient(135deg, var(--sp-secondary), var(--sp-secondary-container))' }}
              >
                <span className="ms ms-filled text-white" style={{ fontSize: 48 }}>
                  check_circle
                </span>
              </motion.div>
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-xl font-bold"
                style={{ color: 'var(--sp-on-surface)' }}
              >
                Authenticator Enabled!
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="mt-2 max-w-xs text-center text-sm leading-relaxed"
                style={{ color: 'var(--sp-on-surface-variant)' }}
              >
                Your account is now protected with two-factor authentication using your authenticator app.
              </motion.p>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7 }}
                className="mt-8 w-full max-w-xs"
              >
                <button
                  onClick={goBack}
                  className="touch-feedback w-full rounded-2xl px-4 py-3.5 text-sm font-semibold"
                  style={{ backgroundColor: 'var(--sp-surface-container)', color: 'var(--sp-on-surface)' }}
                >
                  Back to Security
                </button>
              </motion.div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}