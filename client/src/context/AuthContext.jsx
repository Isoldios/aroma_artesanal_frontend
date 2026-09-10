import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';

import { auth } from '../lib/firebase';
import api from '../lib/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
};

/** Traduce los códigos de Firebase a mensajes que entienda una persona. */
export const traducirErrorAuth = (error) => {
  const mapa = {
    'auth/invalid-credential': 'El email o la contraseña no son correctos.',
    'auth/invalid-email': 'El email no tiene un formato válido.',
    'auth/user-not-found': 'No existe una cuenta con ese email.',
    'auth/wrong-password': 'La contraseña es incorrecta.',
    'auth/email-already-in-use': 'Ya existe una cuenta con ese email.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/too-many-requests': 'Demasiados intentos. Esperá unos minutos.',
    'auth/popup-closed-by-user': 'Cerraste la ventana antes de completar el ingreso.',
    'auth/popup-blocked': 'El navegador bloqueó la ventana emergente.',
    'auth/network-request-failed': 'No hay conexión con el servidor.',
  };
  return mapa[error?.code] || 'No pudimos completar la operación. Probá de nuevo.';
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);        // sesión de Firebase
  const [userData, setUserData] = useState(null); // documento de MongoDB
  const [loading, setLoading] = useState(true);

  /**
   * Crea o recupera el usuario en nuestra base.
   * El backend toma el uid y el email DEL TOKEN, no de este body: acá sólo
   * mandamos los datos de contacto que el usuario cargó en el formulario.
   */
  const sincronizarUsuario = useCallback(async (datosExtra = {}) => {
    try {
      const utiles = Object.fromEntries(
        Object.entries(datosExtra).filter(([, v]) => v !== undefined && v !== null && v !== '')
      );
      const { data } = await api.post('/usuarios/sync', utiles);
      setUserData(data);
      return data;
    } catch (error) {
      console.error('Error sincronizando el usuario:', error);
      setUserData(null);
      return null;
    }
  }, []);

  const registrarse = useCallback(
    async (email, password, datos = {}) => {
      const { user: creado } = await createUserWithEmailAndPassword(auth, email, password);
      if (datos.nombre) {
        await updateProfile(creado, { displayName: datos.nombre }).catch(() => {});
      }
      // onAuthStateChanged también sincroniza, pero acá pasamos los datos del form.
      return sincronizarUsuario(datos);
    },
    [sincronizarUsuario]
  );

  const login = useCallback((email, password) => signInWithEmailAndPassword(auth, email, password), []);

  const loginGoogle = useCallback(() => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    return signInWithPopup(auth, provider);
  }, []);

  const recuperarPassword = useCallback((email) => sendPasswordResetEmail(auth, email), []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setUserData(null);
  }, []);

  /** Actualiza el perfil propio (PUT /usuarios/me). */
  const actualizarPerfil = useCallback(async (datos) => {
    const { data } = await api.put('/usuarios/me', datos);
    setUserData(data);
    return data;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (actual) => {
      setUser(actual);
      if (actual) {
        await sincronizarUsuario();
      } else {
        setUserData(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [sincronizarUsuario]);

  const valor = useMemo(
    () => ({
      user,
      userData,
      loading,
      esAdmin: userData?.rol === 'admin',
      perfilCompleto: Boolean(userData?.nombre && userData?.telefono && userData?.direccion),
      registrarse,
      login,
      loginGoogle,
      recuperarPassword,
      logout,
      sincronizarUsuario,
      actualizarPerfil,
    }),
    [
      user,
      userData,
      loading,
      registrarse,
      login,
      loginGoogle,
      recuperarPassword,
      logout,
      sincronizarUsuario,
      actualizarPerfil,
    ]
  );

  /*
   * Antes se hacía `{!loading && children}`: mientras Firebase resolvía la
   * sesión la pantalla quedaba completamente en blanco, sin logo ni feedback.
   * Ahora se renderiza siempre y cada pantalla decide qué mostrar mientras carga.
   */
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
};
