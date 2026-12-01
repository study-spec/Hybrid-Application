// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAEp3lnZWIafMerKrivOwvIqKLyRPV6F8Y",
  authDomain: "napas-8f45a.firebaseapp.com",
  projectId: "napas-8f45a",
  storageBucket: "napas-8f45a.firebasestorage.app",
  messagingSenderId: "572294081317",
  appId: "1:572294081317:web:f39830ae9be0332bfc88cc",
  measurementId: "G-GCZKYR6VP3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);