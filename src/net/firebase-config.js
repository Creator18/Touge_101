// Firebase web config for driver accounts (names + passwords, saves in Firestore).
// Paste the object from Firebase console → Project settings → Your apps → Web app.
// These keys are public by design; the Firestore rules (FIREBASE.md) guard the saves.
// (set to null to turn accounts off: the name prompt then works as before, saves stay in the browser)
export const FIREBASE = {
  apiKey: "AIzaSyCOWSYtDk1cBNEOtwGs110OiddUDYCgGaM",
  authDomain: "touge101.firebaseapp.com",
  projectId: "touge101",
  storageBucket: "touge101.firebasestorage.app",
  messagingSenderId: "757141456583",
  appId: "1:757141456583:web:db80b9023dad54f1cf20e2",
};
