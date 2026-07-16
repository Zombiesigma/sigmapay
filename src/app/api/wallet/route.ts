import { NextResponse } from "next/server";
import { db } from "@/config/firebase";
import { doc, getDoc, collection, query, where, getDocs, updateDoc, setDoc } from "firebase/firestore";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, type, name, currency } = body;

    if (!userId || !type || !name) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const ref = doc(collection(db, "wallets"));
    const now = new Date().toISOString();
    await setDoc(ref, {
      userId,
      type,
      name,
      currency: currency || "IDR",
      balance: 0,
      isDefault: false,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json({ id: ref.id, status: "created" });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { walletId, userId, action } = body;

    if (!walletId || !userId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const walletDoc = await getDoc(doc(db, "wallets", walletId));
    if (!walletDoc.exists() || walletDoc.data().userId !== userId) {
      return NextResponse.json({ error: "Wallet not found or unauthorized" }, { status: 404 });
    }

    if (action === "setDefault") {
      // Unset all other defaults
      const q = query(collection(db, "wallets"), where("userId", "==", userId), where("isDefault", "==", true));
      const snap = await getDocs(q);
      for (const d of snap.docs) {
        await updateDoc(d.ref, { isDefault: false });
      }
      await updateDoc(doc(db, "wallets", walletId), { isDefault: true, updatedAt: new Date().toISOString() });
      return NextResponse.json({ status: "updated" });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}