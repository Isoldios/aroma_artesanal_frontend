import axios from 'axios';
import { auth } from './firebase';

/**
 * Instancia dedicada de axios.
 *
 * Antes se usaba el axios GLOBAL con un interceptor que adjuntaba el token de
 * Firebase a *todas* las peticiones salientes — incluidas las que fueran a
 * dominios de terceros. Ahora el token sólo viaja a nuestra propia API.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

/* --- Request: adjunta el token de Firebase --- */
api.interceptors.request.use(
  async (config) => {
    const user = auth.currentUser;
    if (user) {
      try {
        // getIdToken() renueva solo si está por expirar.
        const token = await user.getIdToken();
        config.headers.Authorization = `Bearer ${token}`;
      } catch {
        // Sin token: la request sale como anónima y el backend decidirá.
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/* --- Response: normaliza los errores a un mensaje legible en español --- */
api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    let mensaje = 'Ocurrió un error inesperado. Probá de nuevo.';

    if (error.code === 'ECONNABORTED') {
      mensaje = 'La solicitud tardó demasiado. Revisá tu conexión.';
    } else if (!error.response) {
      mensaje = 'No pudimos conectarnos con el servidor.';
    } else {
      const { status, data } = error.response;
      if (typeof data === 'string' && data) mensaje = data;
      if (data?.msg) mensaje = data.msg;
      if (data?.detalles?.length) {
        const primeros = data.detalles
          .map((d) => (typeof d === 'string' ? d : d.mensaje))
          .filter(Boolean);
        if (primeros.length) mensaje = primeros.join(' · ');
      }
      if (status === 401 && !data?.msg) mensaje = 'Tu sesión expiró. Iniciá sesión de nuevo.';
      if (status === 403 && !data?.msg) mensaje = 'No tenés permisos para esta acción.';
      if (status === 429) mensaje = 'Demasiados intentos. Esperá un momento.';
    }

    error.mensaje = mensaje;
    return Promise.reject(error);
  }
);

/** Atajo para leer el mensaje ya normalizado desde un catch. */
export const mensajeDeError = (error) =>
  error?.mensaje || error?.message || 'Ocurrió un error inesperado.';

export default api;
