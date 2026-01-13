// js/firebase-config.js
const firebaseConfig = {
  apiKey: "AIzaSyB5OvWUpipEDqPGWK4iv23WKo1GWPr5V8s",
  authDomain: "love-bug-4fe40.firebaseapp.com",
  projectId: "love-bug-4fe40",
  storageBucket: "love-bug-4fe40.firebasestorage.app",
  messagingSenderId: "348509045040",
  appId: "1:348509045040:web:dbec88d343ef266a9fc8f5"
};appId: "APP_ID"


// Initialize only if not already initialized
let app, db;
if (typeof firebase !== 'undefined') {
    if (!firebase.apps.length) {
        app = firebase.initializeApp(firebaseConfig);
    } else {
        app = firebase.app();
    }
    db = firebase.firestore();
    db.enablePersistence().catch(err => {
        if (err.code == 'failed-precondition') {
             console.warn("Multiple tabs open, persistence disabled");
        } else if (err.code == 'unimplemented') {
             console.warn("Browser doesn't support persistence");
        }
    });
} else {
    console.error("Firebase SDK not loaded");
}

export { db };