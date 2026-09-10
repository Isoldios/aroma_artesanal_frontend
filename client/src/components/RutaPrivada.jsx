import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';

/**
 * Protege rutas. Antes /mis-compras y /completar-perfil eran públicas: si no
 * había sesión quedaban cargando para siempre sin decir nada.
 *
 * `soloAdmin` reemplaza al viejo RutaPrivadaAdmin que vivía dentro de App.jsx.
 */
const RutaPrivada = ({ children, soloAdmin = false }) => {
  const { user, esAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="pantalla-carga">
        <Logo variante="marca" />
        <div className="girador" role="status" aria-label="Cargando" />
      </div>
    );
  }

  // Se guarda la ruta para volver acá después de iniciar sesión.
  if (!user) return <Navigate to="/login" state={{ volverA: location.pathname }} replace />;

  if (soloAdmin && !esAdmin) return <Navigate to="/" replace />;

  return children;
};

export default RutaPrivada;
