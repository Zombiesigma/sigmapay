import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyA5g9EmxUj_kt1L3Ym2FOV3dfiZEDW8aZs",
  authDomain: "sigmapay.firebaseapp.com",
  projectId: "sigmapay",
  storageBucket: "sigmapay.firebasestorage.app",
  messagingSenderId: "912240705633",
  appId: "1:912240705633:web:1546b059467f88d0e42a20",
  measurementId: "G-K4E0VX0S12"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;