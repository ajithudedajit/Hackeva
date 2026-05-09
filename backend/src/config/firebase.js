const admin = require('firebase-admin');

// Initialize Firebase Admin SDK
// In production, use a service account JSON file. For development,
// we initialize with just the project ID (sufficient for ID token verification
// when using the Firebase Auth emulator or when the token is from the same project).
if (!admin.apps.length) {
  admin.initializeApp({
    projectId: 'ackeva-7dc5d',
  });
}

module.exports = admin;
