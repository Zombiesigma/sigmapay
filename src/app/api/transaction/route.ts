import { NextResponse } from "next/server";
import { auth } from "@/config/firebase";
import { db } from "@/config/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, amount, walletId, type, description, currency, category, merchantName } = body;

    if (!userId || !amount || !walletId || !type) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Verify the user owns the wallet
    const walletDoc = await getDoc(doc(db, "wallets", walletId));
    if (!walletDoc.exists()) {
      return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
    }

    const wallet = walletDoc.data();
    if (wallet.userId !== userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Check sufficient balance for debits
    const isCredit = ["transfer_in", "topup", "reward"].includes(type);
    if (!isCredit && wallet.balance < amount) {
      return NextResponse.json({ error: "Insufficient balance" }, { status: 400 });
    }

    // Create transaction document
    const txnRef = doc(db, "transactions");
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let refId = "SP-";
    for (let i = 0; i < 7; i++) refId += chars.charAt(Math.floor(Math.random() * chars.length));

    const now = new Date().toISOString();
    await updateDoc(txnRef, {
      userId,
      type,
      amount,
      currency: currency || "IDR",
      description: description || "",
      merchantName: merchantName || "",
      category: category || "other",
      walletId,
      walletType: wallet.type,
      status: "completed",
      referenceId: refId,
      createdAt: now,
    });

    // Update wallet balance
    const newBalance = isCredit ? wallet.balance + amount : wallet.balance - amount;
    await updateDoc(doc(db, "wallets", walletId), {
      balance: Math.max(0, newBalance),
      updatedAt: now,
    });

    return NextResponse.json({
      id: txnRef.id,
      referenceId: refId,
      status: "completed",
      newBalance: Math.max(0, newBalance),
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const limit = parseInt(searchParams.get("limit") || "20");
    const type = searchParams.get("type");

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    // This is handled client-side via onSnapshot for real-time updates
    return NextResponse.json({ message: "Use client-side subscription for real-time data" });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}