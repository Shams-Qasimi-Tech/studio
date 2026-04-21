// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDN3-1XKWmf3gbEB5UJsXVOFiruaCX8SZs",
  authDomain: "studio-6009579241-9c03f.firebaseapp.com",
  databaseURL: "https://studio-6009579241-9c03f-default-rtdb.firebaseio.com",
  projectId: "studio-6009579241-9c03f",
  storageBucket: "studio-6009579241-9c03f.firebasestorage.app",
  messagingSenderId: "314085660836",
  appId: "1:314085660836:web:b3aaeead48e775ae6f2e31"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

import { getFirestore } from "firebase/firestore";
import app from "./firebase";

const db = getFirestore(app);