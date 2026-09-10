import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import api, { mensajeDeError } from '../lib/api';
import ProductCard, { ProductCardEsqueleto } from '../components/ProductCard';
import { precio as fmtPrecio } from '../lib/format';
import './Tienda.css';

const ORDENES = [
  { valor: 'recientes', texto: 'Más recientes' },
  { valor: 'precio-asc', texto: 'Precio: menor a mayor' },
  { valor: 'precio-desc', texto: 'Precio: mayor a menor' },
  { valor: 'nombre-asc', texto: 'Nombre: A–Z' },
];

const POR_PAGINA = 12;

const Tienda = () => {
  const [params, setParams] = useSearchParams();

  const [productos, setProductos] = useState([]);
  const [meta, setMeta] = useState({ total: 0, paginas: 1, pagina: 1 });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [categorias, setCategorias] = useState([]);
  const [colecciones, setColecciones] = useState([]);
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);

  // Texto del buscador con debounce, para no pegarle a la API en cada tecla.
  const [textoLocal, setTextoLocal] = useState(params.get('buscar') || '');
  const primeraCarga = useRef(true);

  const filtros = useMemo(
    () => ({
      buscar: params.get('buscar') || '',
      categoria: params.get('categoria') || '',
      marca: params.get('marca') || '',
      min: params.get('min') || '',
      max: params.get('max') || '',
      orden: params.get('orden') || 'recientes',
      pagina: Number(params.get('pagina')) || 1,
    }),
    [params]
  );

  /** Actualiza la URL. Los filtros viven en la query string, así el usuario
   *  puede compartir o guardar el enlace de una búsqueda concreta. */
  const setFiltro = useCallback(
    (cambios, reiniciarPagina = true) => {
      setParams(
        (prev) => {
          const nuevos = new URLSearchParams(prev);
          Object.entries(cambios).forEach(([k, v]) => {
            if (v === '' || v === null || v === undefined) nuevos.delete(k);
            else nuevos.set(k, String(v));
          });
          if (reiniciarPagina && !('pagina' in cambios)) nuevos.delete('pagina');
          return nuevos;
        },
        { replace: true }
      );
    },
    [setParams]
  );

  /* Listas de filtros (una sola vez) */
  useEffect(() => {
    Promise.all([api.get('/auxiliares/categorias'), api.get('/auxiliares/marcas')])
      .then(([cat, col]) => {
        setCategorias(cat.data || []);
        setColecciones(col.data || []);
      })
      .catch(() => {});
  }, []);

  /* Debounce del buscador */
  useEffect(() => {
    if (primeraCarga.current) {
      primeraCarga.current = false;
      return undefined;
    }
    const id = setTimeout(() => {
      if (textoLocal !== filtros.buscar) setFiltro({ buscar: textoLocal });
    }, 420);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textoLocal]);

  /* Carga de productos. AbortController evita que una respuesta vieja
     pise a una nueva si el usuario cambia de filtro rápido. */
  useEffect(() => {
    const controlador = new AbortController();
    setCargando(true);
    setError('');

    api
      .get('/productos', {
        params: { ...filtros, limite: POR_PAGINA },
        signal: controlador.signal,
      })
      .then(({ data }) => {
        setProductos(data.datos || []);
        setMeta({ total: data.total || 0, paginas: data.paginas || 1, pagina: data.pagina || 1 });
      })
      .catch((e) => {
        if (e.code === 'ERR_CANCELED') return;
        setError(mensajeDeError(e));
        setProductos([]);
      })
      .finally(() => {
        if (!controlador.signal.aborted) setCargando(false);
      });

    return () => controlador.abort();
  }, [filtros]);

  const hayFiltros = Boolean(
    filtros.buscar || filtros.categoria || filtros.marca || filtros.min || filtros.max
  );

  const limpiar = () => {
    setTextoLocal('');
    setParams({}, { replace: true });
  };

  const irAPagina = (n) => {
    setFiltro({ pagina: n }, false);
    window.scrollTo({ top: 260, behavior: 'smooth' });
  };

  return (
    <div className="tienda">
      <header className="tienda__hero azulejo-claro">
        <div className="contenedor tienda__hero-inner">
          <span className="eyebrow">Catálogo</span>
          <h1>{filtros.categoria || filtros.marca || 'Todas las piezas'}</h1>
          <div className="filete" aria-hidden="true"><span className="filete-rombo" /></div>
        </div>
      </header>

      <div className="contenedor tienda__layout">
        {/* ---------- Filtros ---------- */}
        <aside className={`filtros ${filtrosAbiertos ? 'abierto' : ''}`} aria-label="Filtros">
          <div className="filtros__cabecera">
            <h2>Filtrar</h2>
            <button className="filtros__cerrar" onClick={() => setFiltrosAbiertos(false)} aria-label="Cerrar filtros">×</button>
          </div>

          <div className="campo">
            <label className="campo-label" htmlFor="buscar">Buscar</label>
            <input
              id="buscar"
              className="input"
              type="search"
              placeholder="Vela, florero, mantel…"
              value={textoLocal}
              onChange={(e) => setTextoLocal(e.target.value)}
            />
          </div>

          <div className="campo">
            <label className="campo-label" htmlFor="f-categoria">Categoría</label>
            <select
              id="f-categoria"
              className="select"
              value={filtros.categoria}
              onChange={(e) => setFiltro({ categoria: e.target.value })}
            >
              <option value="">Todas</option>
              {categorias.map((c) => (
                <option key={c._id} value={c.nombre}>{c.nombre}</option>
              ))}
            </select>
          </div>

          <div className="campo">
            <label className="campo-label" htmlFor="f-coleccion">Colección</label>
            <select
              id="f-coleccion"
              className="select"
              value={filtros.marca}
              onChange={(e) => setFiltro({ marca: e.target.value })}
            >
              <option value="">Todas</option>
              {colecciones.map((m) => (
                <option key={m._id} value={m.nombre}>{m.nombre}</option>
              ))}
            </select>
          </div>

          <div className="campo">
            <span className="campo-label">Precio</span>
            <div className="filtros__precio">
              <input
                className="input"
                type="number"
                min="0"
                placeholder="Desde"
                value={filtros.min}
                onChange={(e) => setFiltro({ min: e.target.value })}
                aria-label="Precio mínimo"
              />
              <span aria-hidden="true">—</span>
              <input
                className="input"
                type="number"
                min="0"
                placeholder="Hasta"
                value={filtros.max}
                onChange={(e) => setFiltro({ max: e.target.value })}
                aria-label="Precio máximo"
              />
            </div>
          </div>

          {hayFiltros && (
            <button className="btn btn-fantasma btn-sm btn-bloque" onClick={limpiar}>
              Limpiar filtros
            </button>
          )}
        </aside>

        {/* ---------- Resultados ---------- */}
        <main className="tienda__resultados">
          <div className="tienda__barra">
            <button className="btn btn-fantasma btn-sm tienda__btn-filtros" onClick={() => setFiltrosAbiertos(true)}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M4 6h16M7 12h10M10 18h4" />
              </svg>
              Filtrar
            </button>

            <span className="tienda__conteo texto-suave">
              {cargando ? 'Buscando…' : `${meta.total} ${meta.total === 1 ? 'pieza' : 'piezas'}`}
            </span>

            <select
              className="select tienda__orden"
              value={filtros.orden}
              onChange={(e) => setFiltro({ orden: e.target.value })}
              aria-label="Ordenar resultados"
            >
              {ORDENES.map((o) => (
                <option key={o.valor} value={o.valor}>{o.texto}</option>
              ))}
            </select>
          </div>

          {/* Chips de filtros activos */}
          {hayFiltros && !cargando && (
            <div className="tienda__chips">
              {filtros.buscar && (
                <button className="chip" onClick={() => { setTextoLocal(''); setFiltro({ buscar: '' }); }}>
                  «{filtros.buscar}» <span aria-hidden="true">×</span>
                </button>
              )}
              {filtros.categoria && (
                <button className="chip" onClick={() => setFiltro({ categoria: '' })}>
                  {filtros.categoria} <span aria-hidden="true">×</span>
                </button>
              )}
              {filtros.marca && (
                <button className="chip" onClick={() => setFiltro({ marca: '' })}>
                  {filtros.marca} <span aria-hidden="true">×</span>
                </button>
              )}
              {(filtros.min || filtros.max) && (
                <button className="chip" onClick={() => setFiltro({ min: '', max: '' })}>
                  {filtros.min ? fmtPrecio(filtros.min) : '$ 0'} – {filtros.max ? fmtPrecio(filtros.max) : '∞'}{' '}
                  <span aria-hidden="true">×</span>
                </button>
              )}
            </div>
          )}

          {error && <div className="mensaje mensaje-error">{error}</div>}

          {cargando ? (
            <div className="grid-productos">
              {Array.from({ length: 6 }).map((_, i) => <ProductCardEsqueleto key={i} />)}
            </div>
          ) : productos.length > 0 ? (
            <div className="grid-productos">
              {productos.map((p) => <ProductCard key={p._id} producto={p} />)}
            </div>
          ) : (
            <div className="estado-vacio">
              <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
              </svg>
              <h3>No encontramos piezas con esos filtros</h3>
              <p className="texto-suave">Probá con otras palabras o mirá el catálogo completo.</p>
              <button className="btn btn-contorno btn-sm" onClick={limpiar}>Ver todo</button>
            </div>
          )}

          {/* ---------- Paginación ---------- */}
          {meta.paginas > 1 && !cargando && (
            <nav className="paginacion" aria-label="Paginación">
              <button
                className="btn btn-fantasma btn-sm"
                disabled={meta.pagina <= 1}
                onClick={() => irAPagina(meta.pagina - 1)}
              >
                Anterior
              </button>

              <div className="paginacion__numeros">
                {Array.from({ length: meta.paginas }, (_, i) => i + 1)
                  // Muestra sólo las páginas cercanas a la actual
                  .filter((n) => n === 1 || n === meta.paginas || Math.abs(n - meta.pagina) <= 1)
                  .map((n, idx, arr) => (
                    <span key={n} className="paginacion__item">
                      {idx > 0 && n - arr[idx - 1] > 1 && <span className="paginacion__puntos">…</span>}
                      <button
                        className={`paginacion__num ${n === meta.pagina ? 'activo' : ''}`}
                        onClick={() => irAPagina(n)}
                        aria-current={n === meta.pagina ? 'page' : undefined}
                      >
                        {n}
                      </button>
                    </span>
                  ))}
              </div>

              <button
                className="btn btn-fantasma btn-sm"
                disabled={meta.pagina >= meta.paginas}
                onClick={() => irAPagina(meta.pagina + 1)}
              >
                Siguiente
              </button>
            </nav>
          )}
        </main>
      </div>

      {filtrosAbiertos && (
        <div className="filtros__fondo" onClick={() => setFiltrosAbiertos(false)} aria-hidden="true" />
      )}
    </div>
  );
};

export default Tienda;
