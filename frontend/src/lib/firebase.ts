import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getAnalytics, isSupported } from 'firebase/analytics';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB_fAIpGeatEi0fFczA1qvxFHfUJpWYcTs",
  authDomain: "ackeva-7dc5d.firebaseapp.com",
  projectId: "ackeva-7dc5d",
  storageBucket: "ackeva-7dc5d.firebasestorage.app",
  messagingSenderId: "154478162821",
  appId: "1:154478162821:web:b2bb459c44d8a134ad0aec",
  measurementId: "G-JXNPY0BHBT"
};

// Initialize Firebase (prevent re-initialization)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Initialize Auth
const auth = getAuth(app);

// Google Auth Provider
const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');

// Initialize Analytics (only in browser)
let analytics: ReturnType<typeof getAnalytics> | null = null;
if (typeof window !== 'undefined') {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  });
}

export { app, auth, googleProvider, analytics };
