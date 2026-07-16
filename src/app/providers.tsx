"use client";

import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { onAuthChange, subscribeWallets, subscribeTransactions, subscribeNotifications, subscribeSavingsGoals, subscribeInvestments, subscribeSplitBills, subscribeBillReminders } from "@/services/firebase";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30000, retry: 1 } },
});

export function Providers({ children }: { children: React.ReactNode }) {
  const { setUser, setAuthenticated, setLoading, setWallets, setTransactions, setNotifications, setSavingsGoals, setInvestments, setSplitBills, setBillReminders, currentUser, isAuthenticated } = useAppStore();

  useEffect(() => {
    const unsubscribe = onAuthChange((user) => {
      setUser(user);
      setAuthenticated(!!user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to real-time data when authenticated
  useEffect(() => {
    if (!currentUser) return;

    const unsubs: (() => void)[] = [];

    unsubs.push(subscribeWallets(currentUser.uid, setWallets));
    unsubs.push(subscribeTransactions(currentUser.uid, setTransactions));
    unsubs.push(subscribeNotifications(currentUser.uid, setNotifications));
    unsubs.push(subscribeSavingsGoals(currentUser.uid, setSavingsGoals));
    unsubs.push(subscribeInvestments(currentUser.uid, setInvestments));
    unsubs.push(subscribeSplitBills(currentUser.uid, setSplitBills));
    unsubs.push(subscribeBillReminders(currentUser.uid, setBillReminders));

    return () => unsubs.forEach((u) => u());
  }, [currentUser]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: "var(--sp-surface-container-lowest)",
            color: "var(--sp-on-surface)",
            border: "1px solid var(--sp-outline-variant)",
            borderRadius: "1rem",
            fontFamily: "Inter, sans-serif",
          },
        }}
      />
    </QueryClientProvider>
  );
}