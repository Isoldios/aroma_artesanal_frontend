// Se movió desde /client/firebase.js a /src/lib/ para que todo el código de la
// app viva dentro de src y los imports dejen de ser "../../firebase".
import { initializeApp } from 'firebase/app';
import { getStorage } from 'firebase/storage';
import { getAuth, setPersistence, browserLocalPersistence } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Aviso temprano y claro si falta el .env, en vez de un error críptico de Firebase.
if (!firebaseConfig.apiKey) {
  console.error(
    '⚠️ Faltan las variables VITE_FIREBASE_* en el archivo .env del cliente. ' +
      'Copiá .env.example como .env y completalo.'
  );
}

const app = initializeApp(firebaseConfig);

export const storage = getStorage(app);
export const auth = getAuth(app);

// Mantiene la sesión abierta al recargar la página.
setPersistence(auth, browserLocalPersistence).catch(() => {});

export default app;
