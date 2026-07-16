import { auth, db } from "@/config/firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  updateProfile as firebaseUpdateProfile,
  PhoneAuthProvider,
  signInWithCredential,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  addDoc,
  serverTimestamp,
  Timestamp,
  onSnapshot,
  writeBatch,
} from "firebase/firestore";
import type { UserProfile, Wallet, Transaction, Notification, SavingsGoal, Investment, SplitBill, SplitParticipant, BillReminder, Promo } from "@/types";

// ============ AUTH SERVICES ============

export async function registerWithEmail(email: string, password: string, fullName: string, phone: string) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await firebaseUpdateProfile(cred.user, { displayName: fullName });
  const profile: UserProfile = {
    uid: cred.user.uid,
    email,
    phone,
    fullName,
    avatarUrl: "",
    kycStatus: "none",
    isVerified: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await setDoc(doc(db, "users", cred.user.uid), profile);

  // Create default IDR wallet
  const walletRef = doc(collection(db, "wallets"));
  const defaultWallet: Wallet = {
    id: walletRef.id,
    userId: cred.user.uid,
    type: "idr",
    name: "Main Wallet",
    currency: "IDR",
    balance: 0,
    isDefault: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await setDoc(walletRef, defaultWallet);

  // Create savings wallet
  const savingsRef = doc(collection(db, "wallets"));
  const savingsWallet: Wallet = {
    id: savingsRef.id,
    userId: cred.user.uid,
    type: "savings",
    name: "Savings",
    currency: "IDR",
    balance: 0,
    isDefault: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await setDoc(savingsRef, savingsWallet);

  return { user: cred.user, profile };
}

export async function loginWithEmail(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const profileDoc = await getDoc(doc(db, "users", cred.user.uid));
  const profile = profileDoc.data() as UserProfile | undefined;
  return { user: cred.user, profile: profile || null };
}

export async function resetPassword(email: string) {
  await sendPasswordResetEmail(auth, email);
}

export async function logoutUser() {
  await signOut(auth);
}

export function onAuthChange(callback: (user: UserProfile | null) => void) {
  return onAuthStateChanged(auth, async (firebaseUser) => {
    if (firebaseUser) {
      const docSnap = await getDoc(doc(db, "users", firebaseUser.uid));
      if (docSnap.exists()) {
        callback(docSnap.data() as UserProfile);
        return;
      }
    }
    callback(null);
  });
}

// ============ WALLET SERVICES ============

export function subscribeWallets(userId: string, callback: (wallets: Wallet[]) => void) {
  const q = query(collection(db, "wallets"), where("userId", "==", userId));
  return onSnapshot(q, (snap) => {
    const wallets = snap.docs.map((d) => d.data() as Wallet);
    callback(wallets);
  });
}

export async function createWallet(wallet: Omit<Wallet, "id" | "createdAt" | "updatedAt">) {
  const ref = doc(collection(db, "wallets"));
  const newWallet: Wallet = {
    ...wallet,
    id: ref.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await setDoc(ref, newWallet);
  return newWallet;
}

export async function updateWalletBalance(walletId: string, newBalance: number) {
  await updateDoc(doc(db, "wallets", walletId), {
    balance: newBalance,
    updatedAt: new Date().toISOString(),
  });
}

// ============ TRANSACTION SERVICES ============

export function subscribeTransactions(userId: string, callback: (txns: Transaction[]) => void) {
  const q = query(
    collection(db, "transactions"),
    where("userId", "==", userId),
    orderBy("createdAt", "desc"),
    limit(50)
  );
  return onSnapshot(q, (snap) => {
    const txns = snap.docs.map((d) => d.data() as Transaction);
    callback(txns);
  });
}

export async function createTransaction(txn: Omit<Transaction, "id" | "createdAt">) {
  const ref = doc(collection(db, "transactions"));
  const newTxn: Transaction = {
    ...txn,
    id: ref.id,
    createdAt: new Date().toISOString(),
  };
  await setDoc(ref, newTxn);

  // Update wallet balance
  const walletDoc = await getDoc(doc(db, "wallets", txn.walletId));
  if (walletDoc.exists()) {
    const wallet = walletDoc.data() as Wallet;
    const isCredit = txn.type === "transfer_in" || txn.type === "topup" || txn.type === "reward";
    const newBalance = isCredit ? wallet.balance + txn.amount : wallet.balance - txn.amount;
    await updateWalletBalance(txn.walletId, Math.max(0, newBalance));
  }

  // Create notification
  await createNotification({
    userId: txn.userId,
    type: txn.type === "transfer_in" ? "transfer" : "payment",
    title: isCreditType(txn.type) ? "Money Received" : "Payment Sent",
    body: `${txn.description} - ${formatCurrency(txn.amount, txn.currency)}`,
    read: false,
  });

  return newTxn;
}

function isCreditType(type: string): boolean {
  return ["transfer_in", "topup", "reward"].includes(type);
}

// ============ NOTIFICATION SERVICES ============

export function subscribeNotifications(userId: string, callback: (notifs: Notification[]) => void) {
  const q = query(
    collection(db, "notifications"),
    where("userId", "==", userId),
    orderBy("createdAt", "desc"),
    limit(50)
  );
  return onSnapshot(q, (snap) => {
    const notifs = snap.docs.map((d) => ({ ...d.data(), id: d.id } as Notification));
    callback(notifs);
  });
}

async function createNotification(notif: Omit<Notification, "id" | "createdAt">) {
  const ref = doc(collection(db, "notifications"));
  await setDoc(ref, {
    ...notif,
    id: ref.id,
    createdAt: new Date().toISOString(),
  });
}

export async function markNotificationRead(notifId: string) {
  await updateDoc(doc(db, "notifications", notifId), { read: true });
}

export async function markAllNotificationsRead(userId: string) {
  const q = query(collection(db, "notifications"), where("userId", "==", userId), where("read", "==", false));
  const snap = await getDocs(q);
  const batch = writeBatch(db);
  snap.docs.forEach((d) => batch.update(d.ref, { read: true }));
  await batch.commit();
}

// ============ SAVINGS GOAL SERVICES ============

export function subscribeSavingsGoals(userId: string, callback: (goals: SavingsGoal[]) => void) {
  const q = query(collection(db, "savingsGoals"), where("userId", "==", userId), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => {
    const goals = snap.docs.map((d) => d.data() as SavingsGoal);
    callback(goals);
  });
}

export async function createSavingsGoal(goal: Omit<SavingsGoal, "id" | "createdAt" | "updatedAt">) {
  const ref = doc(collection(db, "savingsGoals"));
  const newGoal: SavingsGoal = {
    ...goal,
    id: ref.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await setDoc(ref, newGoal);
  return newGoal;
}

export async function addToSavingsGoal(goalId: string, amount: number) {
  const goalDoc = await getDoc(doc(db, "savingsGoals", goalId));
  if (goalDoc.exists()) {
    const goal = goalDoc.data() as SavingsGoal;
    const newAmount = goal.currentAmount + amount;
    await updateDoc(doc(db, "savingsGoals", goalId), {
      currentAmount: newAmount,
      status: newAmount >= goal.targetAmount ? "completed" : goal.status,
      updatedAt: new Date().toISOString(),
    });
  }
}

// ============ INVESTMENT SERVICES ============

export function subscribeInvestments(userId: string, callback: (inv: Investment[]) => void) {
  const q = query(collection(db, "investments"), where("userId", "==", userId));
  return onSnapshot(q, (snap) => {
    const invs = snap.docs.map((d) => d.data() as Investment);
    callback(invs);
  });
}

export async function createInvestment(inv: Omit<Investment, "id" | "createdAt" | "updatedAt">) {
  const ref = doc(collection(db, "investments"));
  const newInv: Investment = {
    ...inv,
    id: ref.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await setDoc(ref, newInv);
  return newInv;
}

// ============ SPLIT BILL SERVICES ============

export function subscribeSplitBills(userId: string, callback: (bills: SplitBill[]) => void) {
  const q = query(collection(db, "splitBills"), where("createdBy", "==", userId), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => {
    const bills = snap.docs.map((d) => d.data() as SplitBill);
    callback(bills);
  });
}

export async function createSplitBill(bill: Omit<SplitBill, "id" | "createdAt" | "updatedAt">) {
  const ref = doc(collection(db, "splitBills"));
  const newBill: SplitBill = {
    ...bill,
    id: ref.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await setDoc(ref, newBill);
  return newBill;
}

// ============ BILL REMINDER SERVICES ============

export function subscribeBillReminders(userId: string, callback: (bills: BillReminder[]) => void) {
  const q = query(collection(db, "billReminders"), where("userId", "==", userId), orderBy("dueDate", "asc"));
  return onSnapshot(q, (snap) => {
    const bills = snap.docs.map((d) => d.data() as BillReminder);
    callback(bills);
  });
}

// ============ PROFILE SERVICES ============

export async function updateUserProfile(uid: string, data: Partial<UserProfile>) {
  await updateDoc(doc(db, "users", uid), {
    ...data,
    updatedAt: new Date().toISOString(),
  });
}

// ============ USER SEARCH (for split bill / transfer) ============

export async function searchUsers(query: string): Promise<UserProfile[]> {
  // Search by email or name prefix (Firestore doesn't support full-text search natively)
  // This uses a simple approach - in production you'd use Algolia or similar
  const usersRef = collection(db, "users");
  const snap = await getDocs(query(usersRef, limit(20)));
  return snap.docs
    .map((d) => d.data() as UserProfile)
    .filter(
      (u) =>
        u.email.toLowerCase().includes(query.toLowerCase()) ||
        u.fullName.toLowerCase().includes(query.toLowerCase())
    );
}

// ============ UTILITY ============

export function formatCurrency(amount: number, currency: string = "IDR"): string {
  if (currency === "IDR") {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
  }
  return new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: 2 }).format(amount);
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat("en-US").format(num);
}

export function generateRefId(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "SP-";
  for (let i = 0; i < 7; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}