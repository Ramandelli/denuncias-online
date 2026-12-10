import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "SUA_FIREBASE_API_KEY",
  authDomain: "cianortealerta.firebaseapp.com",
  projectId: "cianortealerta",
  storageBucket: "cianortealerta.firebasestorage.app",
  messagingSenderId: "1090258065464",
  appId: "1:1090258065464:web:9f1dd07c3b19403ad1aecd",
  measurementId: "G-WCZDNR5Q59"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
const auth = getAuth(app);

// Initialize other Firebase services
const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };