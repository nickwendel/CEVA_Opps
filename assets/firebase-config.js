// Firebase web app config. The app uses the same Firebase project as the current CEVA tools ("ceva-tools"):
// one sign-in, one Firestore database, one people list and one set of user groups.
// These values identify the project; they are not secrets. Access is controlled by sign-in and the security rules.
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDAEk97tIQATIVyOjKT2NtnOJ6ixuw5AbA",
  authDomain: "ceva-tools.firebaseapp.com",
  projectId: "ceva-tools",
  storageBucket: "ceva-tools.firebasestorage.app",
  messagingSenderId: "645599802031",
  appId: "1:645599802031:web:1b7dcee50f3ae87941da5a"
};
// Where the current tools live. Until a tool is moved into the app, its sub tab opens the page there.
export const LEGACY_BASE = "https://nickwendel.github.io/ceva-tools/";
