import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyAEp3lnZWIafMerKrivOwvIqKLyRPV6F8Y',
  authDomain: 'napas-8f45a.firebaseapp.com',
  projectId: 'napas-8f45a',
  storageBucket: 'napas-8f45a.firebasestorage.app',
  messagingSenderId: '572294081317',
  appId: '1:572294081317:web:f39830ae9be0332bfc88cc',
  measurementId: 'G-GCZKYR6VP3',
};

export const firebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);