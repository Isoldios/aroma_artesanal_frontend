import { Link } from 'react-router-dom';
import Logo from '../components/Logo';

/** Antes cualquier URL inexistente mostraba una pantalla en blanco. */
const NoEncontrada = () => (
  <div className="contenedor estado-vacio" style={{ minHeight: '66vh', justifyContent: 'center' }}>
    <Logo variante="marca" />
    <p className="eyebrow" style={{ marginTop: 8 }}>Error 404</p>
    <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)' }}>Esta página no existe</h1>
    <p className="texto-suave">Puede que el enlace esté viejo o que la pieza ya no esté publicada.</p>
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
      <Link to="/" className="btn btn-primario btn-sm">Ir al inicio</Link>
      <Link to="/tienda" className="btn btn-fantasma btn-sm">Ver la tienda</Link>
    </div>
  </div>
);

export default NoEncontrada;
