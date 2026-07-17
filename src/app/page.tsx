"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useAppStore } from "@/store/useAppStore";
import type { AppScreen } from "@/types";

// Lucide React icons – menggantikan Material Symbols string
import {
  House,
  ReceiptText,
  QrCode,
  Wallet,
  User,
} from "lucide-react";

// Auth Screens
import {
  SplashScreen,
  Onboarding1,
  Onboarding2,
  AuthEntry,
  LoginScreen,
  RegisterScreen,
  ForgotPasswordScreen,
  OtpVerifyScreen,
  PinEntryScreen,
  BiometricSetupScreen,
  AuthenticatorSetupScreen,
} from "@/features/auth/AuthScreens";

// Dashboard
import { DashboardScreen, WalletScreen } from "@/features/dashboard/DashboardScreens";

// Payments
import {
  QrisScannerScreen,
  PaymentConfirmationScreen,
  PaymentSuccessScreen,
  TopupScreen,
  WithdrawScreen,
  TransferScreen,
  HistoryScreen,
} from "@/features/payments/PaymentScreens";

// Split Bill
import {
  SplitSelectFriendsScreen,
  SplitConfigureScreen,
  SplitRequestsScreen,
  AnalyticsScreen,
} from "@/features/split-bill/SplitBillScreens";

// Profile
import {
  ProfileScreen,
  SettingsScreen,
  SecurityScreen,
  NotificationsScreen,
  AiChatScreen,
  KycScreen,
  PrivacyPolicyScreen,
  TermsOfServiceScreen,
} from "@/features/profile/ProfileScreens";

// ─── Page Transition ───────────────────────────────────────────────

const pageVariants = {
  initial: { opacity: 0, y: 16 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] },
  },
  exit: {
    opacity: 0,
    y: -12,
    transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
  },
};

function ScreenRenderer({ screen }: { screen: AppScreen }) {
  switch (screen) {
    // Auth Flow
    case "splash":
      return <SplashScreen />;
    case "onboarding-1":
      return <Onboarding1 />;
    case "onboarding-2":
      return <Onboarding2 />;
    case "auth-entry":
      return <AuthEntry />;
    case "login":
      return <LoginScreen />;
    case "register":
      return <RegisterScreen />;
    case "forgot-password":
      return <ForgotPasswordScreen />;
    case "otp-verify":
      return <OtpVerifyScreen />;
    case "pin-entry":
      return <PinEntryScreen />;
    case "biometric-setup":
      return <BiometricSetupScreen />;
    case "authenticator-setup":
      return <AuthenticatorSetupScreen />;

    // Main App
    case "dashboard":
      return <DashboardScreen />;
    case "wallet":
      return <WalletScreen />;
    case "history":
      return <HistoryScreen />;

    // Payments
    case "payments":
      return <PaymentConfirmationScreen />;
    case "payment-confirmation":
      return <PaymentConfirmationScreen />;
    case "payment-success":
      return <PaymentSuccessScreen />;
    case "qris-scanner":
      return <QrisScannerScreen />;
    case "topup":
      return <TopupScreen />;
    case "withdraw":
      return <WithdrawScreen />;
    case "transfer":
      return <TransferScreen />;

    // Split Bill
    case "split-bill":
      return <SplitSelectFriendsScreen />;
    case "split-select-friends":
      return <SplitSelectFriendsScreen />;
    case "split-configure":
      return <SplitConfigureScreen />;
    case "split-requests":
      return <SplitRequestsScreen />;
    case "analytics":
      return <AnalyticsScreen />;

    // Profile & Settings
    case "profile":
      return <ProfileScreen />;
    case "settings":
      return <SettingsScreen />;
    case "security":
      return <SecurityScreen />;
    case "kyc":
      return <KycScreen />;
    case "notifications":
      return <NotificationsScreen />;
    case "ai-chat":
      return <AiChatScreen />;
    case "privacy-policy":
      return <PrivacyPolicyScreen />;
    case "terms-of-service":
      return <TermsOfServiceScreen />;

    // Investments
    case "investments":
      return <AnalyticsScreen />;

    default:
      return <DashboardScreen />;
  }
}

// Auth-only screens (no bottom nav)
const authScreens: AppScreen[] = [
  "splash",
  "onboarding-1",
  "onboarding-2",
  "auth-entry",
  "login",
  "register",
  "forgot-password",
  "otp-verify",
  "pin-entry",
  "biometric-setup",
  "authenticator-setup",
];

// Full-screen screens (no bottom nav)
const fullscreenScreens: AppScreen[] = [
  "qris-scanner",
  "payment-success",
  "ai-chat",
  "privacy-policy",
  "terms-of-service",
  "split-configure",
  "split-select-friends",
  "payment-confirmation",
];

// ═══════════════════════════════════════════════════════════════════════
// Premium Bottom Navigation (Refactored – menggunakan Lucide React)
// ═══════════════════════════════════════════════════════════════════════

function BottomNavigation() {
  const { currentScreen, setScreen, unreadCount } = useAppStore();

  if (
    authScreens.includes(currentScreen) ||
    fullscreenScreens.includes(currentScreen)
  )
    return null;

  // Tipe data tab sekarang menggunakan React.ElementType agar icon dirender sebagai komponen
  const tabs: {
    screen: AppScreen;
    icon: React.ElementType;
    label: string;
    isFab?: boolean;
  }[] = [
    { screen: "dashboard", icon: House, label: "Home" },
    { screen: "history", icon: ReceiptText, label: "History" },
    { screen: "qris-scanner", icon: QrCode, label: "Scan", isFab: true },
    { screen: "wallet", icon: Wallet, label: "Wallet" },
    { screen: "profile", icon: User, label: "Profile" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 max-w-lg mx-auto">
      <div className="mx-3 mb-3 rounded-2xl glass-strong shadow-elevated px-2 pb-2 pt-1 border border-[var(--sp-outline-variant)]/30">
        <div className="flex items-end justify-around">
          {tabs.map((tab) => {
            const isActive =
              tab.screen === "qris-scanner"
                ? currentScreen === "qris-scanner"
                : currentScreen === tab.screen;

            if (tab.isFab) {
              return (
                <motion.button
                  key={tab.screen}
                  onClick={() => setScreen(tab.screen)}
                  className="relative -mt-5 touch-feedback-lg"
                  whileTap={{ scale: 0.92 }}
                >
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--sp-primary)] to-[var(--sp-tertiary)] flex items-center justify-center shadow-premium">
                    {/* Ganti Material Symbols string menjadi komponen Lucide */}
                    <tab.icon size={26} className="text-white" />
                  </div>
                </motion.button>
              );
            }

            return (
              <button
                key={tab.screen}
                onClick={() => setScreen(tab.screen)}
                className={`relative flex flex-col items-center justify-center py-2 px-3 rounded-xl transition-all duration-200 touch-feedback min-w-[56px] ${
                  isActive
                    ? "text-[var(--sp-primary)]"
                    : "text-[var(--sp-on-surface-muted)] hover:text-[var(--sp-on-surface-variant)]"
                }`}
              >
                {/* Render ikon: versi filled saat aktif, outline saat tidak */}
                {isActive ? (
                  <tab.icon size={22} fill="currentColor" stroke="none" />
                ) : (
                  <tab.icon size={22} />
                )}
                <span
                  className={`text-[10px] font-semibold mt-0.5 ${
                    isActive ? "text-[var(--sp-primary)]" : ""
                  }`}
                >
                  {tab.label}
                </span>
                {/* Active indicator dot */}
                {isActive && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="absolute -top-1 w-5 h-1 rounded-full bg-[var(--sp-primary)]"
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
                {/* Notification badge on profile */}
                {tab.screen === "profile" && unreadCount > 0 && (
                  <span className="absolute top-0.5 right-1 min-w-[18px] h-[18px] bg-[var(--sp-error)] text-white text-[9px] font-bold rounded-full flex items-center justify-center px-1 border-2 border-[var(--sp-surface)]">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Main App Component
// ═══════════════════════════════════════════════════════════════════════

export default function SigmaPayApp() {
  const { currentScreen, isLoading } = useAppStore();

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-gradient-to-br from-[#1e3a8a] via-[#2563eb] to-[#7c3aed] flex items-center justify-center">
        <motion.div
          className="flex flex-col items-center"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="w-20 h-20 rounded-2xl bg-white/15 backdrop-blur-xl flex items-center justify-center border border-white/20 shadow-premium mb-4">
            <svg
              className="w-10 h-10 text-white fill-none stroke-white stroke-[3]"
              viewBox="0 0 100 100"
            >
              <path
                className="logo-draw"
                d="M20,80 L50,20 L80,80 M35,50 L65,50"
              />
            </svg>
          </div>
          <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        </motion.div>
      </div>
    );
  }

  const showBottomNav =
    !authScreens.includes(currentScreen) &&
    !fullscreenScreens.includes(currentScreen);

  return (
    <div className="min-h-dvh bg-[var(--sp-surface)] text-[var(--sp-on-surface)] relative">
      {/* Subtle background decorative blurs */}
      <div className="pointer-events-none fixed top-[-10%] right-[-10%] w-[400px] h-[400px] bg-[var(--sp-primary)] opacity-[0.03] rounded-full blur-[100px] -z-10" />
      <div className="pointer-events-none fixed bottom-[-10%] left-[-10%] w-[400px] h-[400px] bg-[var(--sp-tertiary)] opacity-[0.03] rounded-full blur-[100px] -z-10" />

      {/* Screen Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentScreen}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className={showBottomNav ? "pb-24" : ""}
        >
          <ScreenRenderer screen={currentScreen} />
        </motion.div>
      </AnimatePresence>

      {/* Bottom Navigation */}
      <BottomNavigation />
    </div>
  );
}
