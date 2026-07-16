export type AppScreen =
  | "splash"
  | "onboarding-1"
  | "onboarding-2"
  | "auth-entry"
  | "login"
  | "register"
  | "forgot-password"
  | "otp-verify"
  | "pin-entry"
  | "biometric-setup"
  | "dashboard"
  | "wallet"
  | "history"
  | "payments"
  | "payment-confirmation"
  | "payment-success"
  | "qris-scanner"
  | "topup"
  | "withdraw"
  | "transfer"
  | "split-bill"
  | "split-select-friends"
  | "split-configure"
  | "split-requests"
  | "analytics"
  | "investments"
  | "notifications"
  | "profile"
  | "settings"
  | "security"
  | "kyc"
  | "ai-chat"
  | "privacy-policy"
  | "terms-of-service"
  | "authenticator-setup";

export type WalletType = "idr" | "usd" | "eur" | "crypto" | "gold" | "savings" | "emergency" | "business" | "family";

export type TransactionType = "transfer_in" | "transfer_out" | "payment" | "topup" | "withdraw" | "split_bill" | "qris" | "invest" | "reward";

export type NotificationType = "transfer" | "payment" | "topup" | "promo" | "investment" | "security" | "ai_suggestion" | "system";

export type InvestmentType = "gold" | "stocks" | "etf" | "crypto" | "mutual_fund" | "bond";

export interface UserProfile {
  uid: string;
  email: string;
  phone: string;
  fullName: string;
  avatarUrl: string;
  kycStatus: "none" | "pending" | "verified" | "rejected";
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Wallet {
  id: string;
  userId: string;
  type: WalletType;
  name: string;
  currency: string;
  balance: number;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  currency: string;
  description: string;
  merchantName?: string;
  merchantIcon?: string;
  category: string;
  walletId: string;
  walletType: WalletType;
  status: "pending" | "completed" | "failed" | "cancelled";
  referenceId: string;
  recipientId?: string;
  recipientName?: string;
  createdAt: string;
}

export interface SplitBill {
  id: string;
  createdBy: string;
  title: string;
  totalAmount: number;
  currency: string;
  splitType: "equal" | "custom" | "percentage" | "item";
  participants: SplitParticipant[];
  status: "active" | "completed" | "cancelled";
  createdAt: string;
  updatedAt: string;
  deadline?: string;
}

export interface SplitParticipant {
  userId: string;
  name: string;
  email: string;
  avatarUrl?: string;
  amount: number;
  status: "pending" | "paid" | "declined";
  paidAt?: string;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  icon: string;
  targetAmount: number;
  currentAmount: number;
  currency: string;
  deadline?: string;
  status: "active" | "completed" | "paused";
  createdAt: string;
  updatedAt: string;
}

export interface Investment {
  id: string;
  userId: string;
  type: InvestmentType;
  name: string;
  symbol: string;
  amount: number;
  units: number;
  currentPrice: number;
  changePercent: number;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  actionUrl?: string;
  createdAt: string;
}

export interface Promo {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  code?: string;
  validUntil: string;
  isActive: boolean;
}

export interface BillReminder {
  id: string;
  userId: string;
  name: string;
  amount: number;
  currency: string;
  dueDate: string;
  isRecurring: boolean;
  recurringCycle?: "monthly" | "weekly" | "yearly";
  icon: string;
  category: string;
  isPaid: boolean;
}

export interface ChatMessage {
  id: string;
  userId: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}