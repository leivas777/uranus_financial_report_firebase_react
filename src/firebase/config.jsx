import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions";

const firebaseConfig = {
  apiKey: "AIzaSyCwA2biO8dRLX4rlghTKIUhLY8Ipg2yGsU",
  authDomain: "uranusfirebase.firebaseapp.com",
  projectId: "uranusfirebase",
  storageBucket: "uranusfirebase.firebasestorage.app",
  messagingSenderId: "958959480619",
  appId: "1:958959480619:web:da0ae09b063ce9a1781f6e",
  measurementId: "G-0VSK07N6DC",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const functions = getFunctions(app, 'us-central1');

export { db, auth, analytics, storage, functions };
