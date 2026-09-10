import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';

import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import './NavBar.css';

const ENLACES = [
  { to: '/', texto: 'Inicio', exacto: true },
  { to: '/tienda', texto: 'Tienda' },
  { to: '/tienda?categoria=Velas', texto: 'Velas' },
  { to: '/tienda?categoria=Cer%C3%A1mica%20y%20Vajilla', texto: 'Cerámica' },
  { to: '/nosotros', texto: 'Nosotros' },
];

const NavBar = () => {
  const { cantidadTotal } = useCart();
  const { user, userData, esAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [menuAbierto, setMenuAbierto] = useState(false);
  const [buscarAbierto, setBuscarAbierto] = useState(false);
  const [termino, setTermino] = useState('');
  const [conScroll, setConScroll] = useState(false);

  /* Sombra + compactado al hacer scroll */
  useEffect(() => {
    const alScrollear = () => setConScroll(window.scrollY > 12);
    alScrollear();
    window.addEventListener('scroll', alScrollear, { passive: true });
    return () => window.removeEventListener('scroll', alScrollear);
  }, []);

  /* Cierra el menú al navegar (antes quedaba abierto tapando la página) */
  useEffect(() => {
    setMenuAbierto(false);
    setBuscarAbierto(false);
  }, [location.pathname, location.search]);

  /* Bloquea el scroll del fondo con el drawer abierto */
  useEffect(() => {
    document.body.style.overflow = menuAbierto ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuAbierto]);

  /* Escape cierra el drawer */
  useEffect(() => {
    const alTeclear = (e) => e.key === 'Escape' && setMenuAbierto(false);
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, []);

  const buscar = (e) => {
    e.preventDefault();
    const q = termino.trim();
    navigate(q ? `/tienda?buscar=${encodeURIComponent(q)}` : '/tienda');
    setTermino('');
    setBuscarAbierto(false);
  };

  const nombreCorto = userData?.nombre?.split(' ')[0] || 'Cuenta';

  return (
    <>
      {/* Franja superior con la promesa de marca */}
      <div className="barra-anuncio">
        <div className="contenedor barra-anuncio__inner">
          <span>Envíos a todo el país</span>
          <span className="barra-anuncio__punto" aria-hidden="true">◆</span>
          <span>Piezas seleccionadas a mano</span>
          <span className="barra-anuncio__punto barra-anuncio__punto--oculto" aria-hidden="true">◆</span>
          <span className="barra-anuncio__oculto">Retiro sin cargo en Buenos Aires</span>
        </div>
      </div>

      <header className={`nav ${conScroll ? 'nav--scroll' : ''}`}>
        <div className="contenedor nav__inner">
          <button
            className="nav__hamburguesa"
            onClick={() => setMenuAbierto(true)}
            aria-label="Abrir menú de navegación"
            aria-expanded={menuAbierto}
          >
            <span /><span /><span />
          </button>

          <Link to="/" className="nav__logo" aria-label="Felipa Home & Deco — Inicio">
            <Logo variante={conScroll ? 'compacto' : 'compacto'} />
          </Link>

          <nav className="nav__enlaces" aria-label="Navegación principal">
            {ENLACES.map((e) => (
              <NavLink
                key={e.to}
                to={e.to}
                end={e.exacto}
                className={({ isActive }) =>
                  `nav__enlace ${isActive && e.to === location.pathname + location.search ? 'activo' : ''}`
                }
              >
                {e.texto}
              </NavLink>
            ))}
          </nav>

          <div className="nav__acciones">
            <button
              className="nav__icono"
              onClick={() => setBuscarAbierto((v) => !v)}
              aria-label="Buscar productos"
              aria-expanded={buscarAbierto}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
              </svg>
            </button>

            {user ? (
              <div className="nav__cuenta">
                <button className="nav__icono nav__icono--texto" aria-haspopup="true">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
                  </svg>
                  <span className="nav__cuenta-nombre">{nombreCorto}</span>
                </button>

                <div className="nav__menu-cuenta">
                  <Link to="/mis-compras">Mis pedidos</Link>
                  <Link to="/completar-perfil">Mis datos</Link>
                  {esAdmin && <Link to="/admin" className="nav__menu-admin">Panel de administración</Link>}
                  <button onClick={logout}>Cerrar sesión</button>
                </div>
              </div>
            ) : (
              <Link to="/login" className="nav__icono nav__icono--texto">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
                </svg>
                <span className="nav__cuenta-nombre">Ingresar</span>
              </Link>
            )}

            <Link to="/carrito" className="nav__carrito" aria-label={`Carrito, ${cantidadTotal} productos`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4H6Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              {cantidadTotal > 0 && <span className="nav__contador">{cantidadTotal}</span>}
            </Link>
          </div>
        </div>

        {buscarAbierto && (
          <div className="nav__buscador">
            <form className="contenedor nav__buscador-form" onSubmit={buscar} role="search">
              <input
                className="input"
                type="search"
                placeholder="Buscar velas, floreros, textiles…"
                value={termino}
                onChange={(e) => setTermino(e.target.value)}
                aria-label="Buscar productos"
                autoFocus
              />
              <button type="submit" className="btn btn-primario btn-sm">Buscar</button>
            </form>
          </div>
        )}
      </header>

      {/* --- Drawer mobile --- */}
      <div
        className={`drawer-fondo ${menuAbierto ? 'visible' : ''}`}
        onClick={() => setMenuAbierto(false)}
        aria-hidden="true"
      />

      <aside className={`drawer ${menuAbierto ? 'abierto' : ''}`} aria-label="Menú">
        <div className="drawer__cabecera">
          <Logo variante="compacto" />
          <button className="drawer__cerrar" onClick={() => setMenuAbierto(false)} aria-label="Cerrar menú">×</button>
        </div>

        <nav className="drawer__enlaces">
          {ENLACES.map((e) => (
            <Link key={e.to} to={e.to}>{e.texto}</Link>
          ))}
        </nav>

        <div className="drawer__pie">
          {user ? (
            <>
              <Link to="/mis-compras" className="btn btn-contorno btn-bloque btn-sm">Mis pedidos</Link>
              <Link to="/completar-perfil" className="btn btn-fantasma btn-bloque btn-sm">Mis datos</Link>
              {esAdmin && <Link to="/admin" className="btn btn-oro btn-bloque btn-sm">Panel admin</Link>}
              <button className="btn btn-fantasma btn-bloque btn-sm" onClick={logout}>Cerrar sesión</button>
            </>
          ) : (
            <Link to="/login" className="btn btn-primario btn-bloque btn-sm">Ingresar</Link>
          )}
        </div>
      </aside>
    </>
  );
};

export default NavBar;
