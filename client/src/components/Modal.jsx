import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import './Modal.css';

/**
 * Modal accesible reutilizable: cierra con Escape y con click en el fondo,
 * bloquea el scroll de la página y devuelve el foco al cerrarse.
 * Los formularios del panel usaban estilos inline sin nada de esto.
 */
const Modal = ({ abierto, alCerrar, titulo, children, ancho = 620 }) => {
  const foco = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;

    foco.current = document.activeElement;
    document.body.style.overflow = 'hidden';

    const alTeclear = (e) => e.key === 'Escape' && alCerrar();
    window.addEventListener('keydown', alTeclear);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', alTeclear);
      foco.current?.focus?.();
    };
  }, [abierto, alCerrar]);

  if (!abierto) return null;

  return createPortal(
    <div className="modal-fondo" onClick={alCerrar} role="presentation">
      <div
        className="modal"
        style={{ maxWidth: ancho }}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal__cabecera">
          <h3>{titulo}</h3>
          <button className="modal__cerrar" onClick={alCerrar} aria-label="Cerrar">×</button>
        </header>
        <div className="modal__cuerpo">{children}</div>
      </div>
    </div>,
    document.body
  );
};

export default Modal;
