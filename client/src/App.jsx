import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';

import NavBar from './components/NavBar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import RutaPrivada from './components/RutaPrivada';
import Logo from './components/Logo';

import Home from './pages/Home';

/*
 * Las pantallas pesadas (panel admin, carrito, ficha) se cargan bajo demanda.
 * Antes todo el sitio venía en un único bundle: quien sólo miraba el catálogo
 * descargaba igual el formulario de productos y el gestor de ventas.
 */
const Tienda = lazy(() => import('./pages/Tienda'));
const ProductoDetalle = lazy(() => import('./pages/ProductoDetalle'));
const CartPage = lazy(() => import('./pages/CartPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const CompletarPerfil = lazy(() => import('./pages/CompletarPerfil'));
const MisCompras = lazy(() => import('./pages/MisCompras'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const Nosotros = lazy(() => import('./pages/Nosotros'));
const NoEncontrada = lazy(() => import('./pages/NoEncontrada'));

const Cargando = () => (
  <div className="pantalla-carga">
    <Logo variante="marca" />
    <div className="girador" role="status" aria-label="Cargando" />
  </div>
);

/** El pie no se muestra en el panel ni en el login: ahí sólo estorba. */
const Layout = ({ children }) => {
  const { pathname } = useLocation();
  const sinPie = pathname.startsWith('/admin') || pathname === '/login';

  return (
    <div className="app-layout">
      <NavBar />
      <main className="app-main" id="contenido">
        {children}
      </main>
      {!sinPie && <Footer />}
    </div>
  );
};

const App = () => (
  <BrowserRouter>
    <ScrollToTop />

    <a href="#contenido" className="visualmente-oculto">Saltar al contenido</a>

    <Layout>
      <Suspense fallback={<Cargando />}>
        <Routes>
          {/* Públicas */}
          <Route path="/" element={<Home />} />
          <Route path="/tienda" element={<Tienda />} />
          <Route path="/producto/:id" element={<ProductoDetalle />} />
          <Route path="/nosotros" element={<Nosotros />} />
          <Route path="/carrito" element={<CartPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Requieren sesión */}
          <Route
            path="/completar-perfil"
            element={<RutaPrivada><CompletarPerfil /></RutaPrivada>}
          />
          <Route
            path="/mis-compras"
            element={<RutaPrivada><MisCompras /></RutaPrivada>}
          />

          {/* Sólo administradores */}
          <Route
            path="/admin"
            element={<RutaPrivada soloAdmin><AdminPanel /></RutaPrivada>}
          />

          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </Suspense>
    </Layout>
  </BrowserRouter>
);

export default App;
