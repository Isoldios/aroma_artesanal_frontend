import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import api from '../lib/api';
import ProductCard, { ProductCardEsqueleto } from '../components/ProductCard';
import './Home.css';

/* Iconos de las promesas de la marca */
const IconoEnvio = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" />
  </svg>
);
const IconoMano = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8" />
    <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
  </svg>
);
const IconoRegalo = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="8" width="18" height="4" /><path d="M12 8v13M5 12v9h14v-9" />
    <path d="M12 8H7.5a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8zM12 8h4.5a2.5 2.5 0 0 0 0-5C13 3 12 8 12 8z" />
  </svg>
);

const PROMESAS = [
  { icono: <IconoMano />, titulo: 'Elegidas a mano', texto: 'Cada pieza pasa por nuestras manos antes de llegar a las tuyas.' },
  { icono: <IconoEnvio />, titulo: 'Envíos a todo el país', texto: 'Embalaje reforzado para que la cerámica viaje segura.' },
  { icono: <IconoRegalo />, titulo: 'Listo para regalar', texto: 'Packaging de lino y tarjeta escrita a mano, sin cargo.' },
];

const Home = () => {
  const [destacados, setDestacados] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vivo = true;

    (async () => {
      try {
        const [resProd, resCat] = await Promise.all([
          api.get('/productos', { params: { destacado: 'true', limite: 8, soloConStock: 'true' } }),
          api.get('/auxiliares/categorias'),
        ]);
        if (!vivo) return;

        // Si todavía nadie marcó productos como destacados, mostramos los últimos.
        let items = resProd.data?.datos || [];
        if (items.length === 0) {
          const resUltimos = await api.get('/productos', { params: { limite: 8, orden: 'recientes' } });
          items = resUltimos.data?.datos || [];
        }

        if (!vivo) return;
        setDestacados(items);
        setCategorias((resCat.data || []).slice(0, 6));
      } catch (error) {
        console.error('No se pudo cargar el inicio:', error);
      } finally {
        if (vivo) setCargando(false);
      }
    })();

    return () => {
      vivo = false;
    };
  }, []);

  return (
    <>
      {/* ---------------- HERO ---------------- */}
      <section className="hero">
        <div className="hero__textura azulejo-claro" aria-hidden="true" />

        <div className="contenedor hero__inner">
          <span className="eyebrow hero__eyebrow">Decoración mediterránea</span>

          <h1 className="hero__titulo">
            La calma del <em>Mediterráneo</em>
            <br />
            en tu casa
          </h1>

          <p className="hero__bajada">
            Cerámica de cal, velas de cera de soja, lino lavado y ramas de olivo.
            Piezas sencillas y honestas para habitar todos los días.
          </p>

          <div className="hero__acciones">
            <Link to="/tienda" className="btn btn-primario">Ver la colección</Link>
            <Link to="/nosotros" className="btn btn-fantasma">Nuestra historia</Link>
          </div>

          <div className="filete hero__filete" aria-hidden="true">
            <span className="filete-rombo" />
          </div>
        </div>
      </section>

      {/* ---------------- PROMESAS ---------------- */}
      <section className="promesas">
        <div className="contenedor promesas__grid">
          {PROMESAS.map((p) => (
            <div key={p.titulo} className="promesa">
              <span className="promesa__icono">{p.icono}</span>
              <div>
                <h4>{p.titulo}</h4>
                <p>{p.texto}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- CATEGORÍAS ---------------- */}
      {categorias.length > 0 && (
        <section className="seccion">
          <div className="contenedor">
            <header className="cabecera-seccion">
              <span className="eyebrow">Explorá</span>
              <h2>Por categoría</h2>
              <div className="filete" aria-hidden="true"><span className="filete-rombo" /></div>
            </header>

            <div className="categorias-grid">
              {categorias.map((c) => (
                <Link
                  key={c._id}
                  to={`/tienda?categoria=${encodeURIComponent(c.nombre)}`}
                  className="categoria-tile"
                  style={c.imagen ? { backgroundImage: `url(${c.imagen})` } : undefined}
                >
                  {!c.imagen && <span className="categoria-tile__patron azulejo-claro" aria-hidden="true" />}
                  <span className="categoria-tile__nombre">{c.nombre}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------------- DESTACADOS ---------------- */}
      <section className="seccion destacados">
        <div className="contenedor">
          <header className="cabecera-seccion">
            <span className="eyebrow">Selección</span>
            <h2>Nuestras favoritas</h2>
            <p className="texto-suave">
              Las piezas que más nos enamoran de esta temporada.
            </p>
          </header>

          <div className="grid-productos">
            {cargando
              ? Array.from({ length: 4 }).map((_, i) => <ProductCardEsqueleto key={i} />)
              : destacados.map((p) => <ProductCard key={p._id} producto={p} />)}
          </div>

          {!cargando && destacados.length === 0 && (
            <p className="texto-suave" style={{ textAlign: 'center' }}>
              Todavía no hay productos cargados en la tienda.
            </p>
          )}

          <div className="destacados__cta">
            <Link to="/tienda" className="btn btn-contorno">Ver todas las piezas</Link>
          </div>
        </div>
      </section>

      {/* ---------------- FRANJA DE MARCA ---------------- */}
      <section className="franja azulejo-fondo">
        <div className="contenedor-angosto franja__inner">
          <span className="eyebrow franja__eyebrow">Felipa Home &amp; Deco</span>
          <blockquote>
            «Una casa linda no es la que tiene más cosas,
            sino la que tiene las cosas justas.»
          </blockquote>
          <div className="filete franja__filete" aria-hidden="true"><span className="filete-rombo" /></div>
          <Link to="/tienda" className="btn btn-oro">Empezá por acá</Link>
        </div>
      </section>
    </>
  );
};

export default Home;
