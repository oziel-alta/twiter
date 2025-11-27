
// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-analytics.js";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  onAuthStateChanged,
  signOut 
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDDrgwe5fz4azZXpNAaXY25-FygyXeg6-I",
  authDomain: "twiter-1dfa7.firebaseapp.com",
  projectId: "twiter-1dfa7",
  storageBucket: "twiter-1dfa7.firebasestorage.app",
  messagingSenderId: "866924169098",
  appId: "1:866924169098:web:772bd64ccfad4688be2a73",
  measurementId: "G-D12BW5PWPX"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

// Exportar para usar en otros archivos
export { auth, provider, signInWithPopup, onAuthStateChanged, signOut };
