import { NextResponse } from "next/server";
import { db } from "@/config/firebase";
import { doc, updateDoc } from "firebase/firestore";

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { userId, ...updateData } = body;

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    // Remove sensitive fields that shouldn't be updated directly
    const { uid, createdAt, ...safeData } = updateData as Record<string, unknown>;

    await updateDoc(doc(db, "users", userId), {
      ...safeData,
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({ status: "updated" });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}