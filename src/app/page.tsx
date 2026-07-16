"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useAppStore } from "@/store/useAppStore";
import type { AppScreen } from "@/types";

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
  AuthenticatorSetupScreen,
} from "@/features/profile/ProfileScreens";

const pageVariants = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
};

const pageTransition = {
  type: "tween",
  ease: "easeInOut",
  duration: 0.25,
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

    // Investments (reuses analytics for now)
    case "investments":
      return <AnalyticsScreen />;

    default:
      return <DashboardScreen />;
  }
}

// Auth-only screens (no bottom nav)
const authScreens: AppScreen[] = [
  "splash", "onboarding-1", "onboarding-2", "auth-entry", "login",
  "register", "forgot-password", "otp-verify", "pin-entry",
  "biometric-setup", "authenticator-setup",
];

// Full-screen screens (no bottom nav)
const fullscreenScreens: AppScreen[] = [
  "qris-scanner", "payment-success", "ai-chat",
  "privacy-policy", "terms-of-service",
];

function BottomNavigation() {
  const { currentScreen, setScreen, unreadCount, isDarkMode } = useAppStore();

  if (authScreens.includes(currentScreen) || fullscreenScreens.includes(currentScreen)) return null;

  const tabs: { screen: AppScreen; icon: string; label: string; filled?: boolean }[] = [
    { screen: "dashboard", icon: "home", label: "Home", filled: true },
    { screen: "history", icon: "history", label: "History" },
    { screen: "qris-scanner", icon: "qr_code_scanner", label: "Scan" },
    { screen: "wallet", icon: "account_balance_wallet", label: "Wallet" },
    { screen: "profile", icon: "person", label: "Profile" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-4 py-3 bg-[var(--sp-surface)] border-t border-[var(--sp-outline-variant)]/20 shadow-[0px_-4px_20px_rgba(0,0,0,0.05)] rounded-t-2xl max-w-7xl mx-auto">
      {tabs.map((tab) => {
        const isActive =
          tab.screen === "qris-scanner"
            ? currentScreen === "qris-scanner"
            : currentScreen === tab.screen;

        if (tab.screen === "qris-scanner") {
          // FAB Scan Button
          return (
            <div key={tab.screen} className="relative -top-6">
              <button
                onClick={() => setScreen(tab.screen)}
                className={`w-16 h-16 rounded-full flex items-center justify-center shadow-lg touch-feedback transition-all duration-200 ${
                  isActive
                    ? "bg-[var(--sp-primary-container)] text-[var(--sp-on-primary-container)] scale-110"
                    : "bg-[var(--sp-primary)] text-[var(--sp-on-primary)]"
                }`}
                style={{ boxShadow: "0px 10px 30px rgba(0, 64, 223, 0.3)" }}
              >
                <span className={`ms text-[32px] ${isActive ? "ms-filled" : ""}`}>
                  {tab.icon}
                </span>
              </button>
            </div>
          );
        }

        return (
          <button
            key={tab.screen}
            onClick={() => setScreen(tab.screen)}
            className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-200 touch-feedback ${
              isActive
                ? "bg-[var(--sp-primary-container)] text-[var(--sp-on-primary-container)] scale-95"
                : "text-[var(--sp-on-surface-variant)] hover:opacity-80"
            }`}
          >
            <span className={`ms ${isActive ? "ms-filled" : ""}`}>{tab.icon}</span>
            <span className="text-[10px] font-medium mt-1 tracking-wide">{tab.label}</span>
            {tab.screen === "profile" && unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-[var(--sp-error)] text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

export default function SigmaPayApp() {
  const { currentScreen, isLoading } = useAppStore();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--sp-primary)] flex items-center justify-center">
        <div className="text-center">
          <svg className="w-24 h-24 text-white fill-none stroke-white stroke-[4] mx-auto" viewBox="0 0 100 100">
            <path className="logo-draw" d="M20,80 L50,20 L80,80 M35,50 L65,50" />
          </svg>
          <p className="text-white/60 text-sm mt-4 tracking-widest">SIGMAPAY</p>
        </div>
      </div>
    );
  }

  const showBottomNav = !authScreens.includes(currentScreen) && !fullscreenScreens.includes(currentScreen);

  return (
    <div className="min-h-screen bg-[var(--sp-surface)] text-[var(--sp-on-surface)] relative">
      {/* Decorative background blurs */}
      <div className="fixed top-[-10%] right-[-10%] w-[500px] h-[500px] bg-[var(--sp-primary)] opacity-5 rounded-full blur-[100px] -z-10 pointer-events-none" />
      <div className="fixed bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-[var(--sp-tertiary)] opacity-5 rounded-full blur-[100px] -z-10 pointer-events-none" />

      {/* Screen Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentScreen}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={pageTransition}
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