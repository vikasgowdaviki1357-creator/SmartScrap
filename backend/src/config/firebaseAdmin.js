
const {
  initializeApp,
  getApps,
  cert,
  applicationDefault,
} = require('firebase-admin/app');

const { getAuth } = require('firebase-admin/auth');

let appInstance = null;

const getFirebaseAdmin = () => {
  if (appInstance) {
    return appInstance;
  }

  // Reuse an already initialized default Firebase app.
  const existingApp = getApps().find(
    (app) => app.name === '[DEFAULT]'
  );

  if (existingApp) {
    appInstance = existingApp;
    return appInstance;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (projectId && clientEmail && rawPrivateKey) {
    const privateKey = rawPrivateKey.replace(/\\n/g, '\n');

    appInstance = initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
      projectId,
    });

    console.log('[FirebaseAdmin] Initialized with service account');
    return appInstance;
  }

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    appInstance = initializeApp({
      credential: applicationDefault(),
      projectId,
    });

    console.log('[FirebaseAdmin] Initialized with application credentials');
    return appInstance;
  }

  throw new Error(
    'Firebase Admin credentials missing. Check backend/.env'
  );
};

const verifyFirebaseIdToken = async (idToken) => {
  const app = getFirebaseAdmin();

  return getAuth(app).verifyIdToken(idToken);
};

module.exports = {
  getFirebaseAdmin,
  verifyFirebaseIdToken,
};
