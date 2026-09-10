import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import './Toast.css';

/**
 * Sistema de avisos.
 * Reemplaza los `alert()` y `window.confirm()` nativos, que bloquean el hilo,
 * no se pueden estilar y rompen por completo la estética de la tienda.
 */
const ToastContext = createContext(null);

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast debe usarse dentro de <ToastProvider>');
  return ctx;
};

const ICONOS = {
  exito: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  ),
  error: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><path d="M15 9l-6 6M9 9l6 6" />
    </svg>
  ),
  info: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" />
    </svg>
  ),
};

export const ToastProvider = ({ children }) => {
  const [avisos, setAvisos] = useState([]);
  const [confirmacion, setConfirmacion] = useState(null);

  const cerrar = useCallback((id) => {
    setAvisos((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const mostrar = useCallback(
    (mensaje, tipo = 'info', duracion = 4000) => {
      const id = `${Date.now()}-${Math.random()}`;
      setAvisos((prev) => [...prev.slice(-3), { id, mensaje, tipo }]);
      if (duracion) setTimeout(() => cerrar(id), duracion);
      return id;
    },
    [cerrar]
  );

  /** Confirmación con promesa: `if (await confirmar({...})) { ... }` */
  const confirmar = useCallback(
    ({ titulo, mensaje, confirmarTexto = 'Confirmar', peligroso = false }) =>
      new Promise((resolve) => {
        setConfirmacion({
          titulo,
          mensaje,
          confirmarTexto,
          peligroso,
          resolver: (valor) => {
            setConfirmacion(null);
            resolve(valor);
          },
        });
      }),
    []
  );

  const valor = useMemo(
    () => ({
      toast: mostrar,
      exito: (m, d) => mostrar(m, 'exito', d),
      error: (m, d) => mostrar(m, 'error', d ?? 5500),
      info: (m, d) => mostrar(m, 'info', d),
      confirmar,
    }),
    [mostrar, confirmar]
  );

  return (
    <ToastContext.Provider value={valor}>
      {children}

      <div className="toasts" role="status" aria-live="polite">
        {avisos.map((a) => (
          <div key={a.id} className={`toast toast--${a.tipo}`}>
            <span className="toast__icono">{ICONOS[a.tipo]}</span>
            <p className="toast__texto">{a.mensaje}</p>
            <button className="toast__cerrar" onClick={() => cerrar(a.id)} aria-label="Cerrar aviso">
              ×
            </button>
          </div>
        ))}
      </div>

      {confirmacion && (
        <div className="confirm-overlay" role="dialog" aria-modal="true" onClick={() => confirmacion.resolver(false)}>
          <div className="confirm-caja" onClick={(e) => e.stopPropagation()}>
            <h3>{confirmacion.titulo}</h3>
            {confirmacion.mensaje && <p>{confirmacion.mensaje}</p>}
            <div className="confirm-acciones">
              <button className="btn btn-fantasma btn-sm" onClick={() => confirmacion.resolver(false)}>
                Cancelar
              </button>
              <button
                className={`btn btn-sm ${confirmacion.peligroso ? 'btn-peligro' : 'btn-primario'}`}
                onClick={() => confirmacion.resolver(true)}
                autoFocus
              >
                {confirmacion.confirmarTexto}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};
