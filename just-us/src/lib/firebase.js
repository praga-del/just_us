import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyAWTNkBVP6-GQDUeggYOMcJThTC3dxwO0E",
  authDomain: "braga-479ea.firebaseapp.com",
  projectId: "braga-479ea",
  storageBucket: "braga-479ea.firebasestorage.app",
  messagingSenderId: "79876829002",
  appId: "1:79876829002:web:40eab90b9a93b3b0641bb3",
  measurementId: "G-FV2NR9XM05"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const storage = getStorage(app);
