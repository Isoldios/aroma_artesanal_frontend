import { useCallback, useEffect, useState } from 'react';

import api, { mensajeDeError } from '../lib/api';
import { useToast } from '../context/ToastContext';
import GestorAuxiliares from '../components/GestorAuxiliares';
import FormularioProducto from '../components/FormularioProducto';
import AdminVentas from '../components/AdminVentas';
import Logo from '../components/Logo';
import { precio as fmtPrecio } from '../lib/format';
import { alFallarImagen, IMAGEN_PLACEHOLDER } from '../lib/placeholder';
import './AdminPanel.css';

const AdminPanel = () => {
  const { exito, error: avisarError, confirmar } = useToast();

  const [tab, setTab] = useState('productos');

  const [productos, setProductos] = useState([]);
  const [meta, setMeta] = useState({ total: 0, paginas: 1, pagina: 1 });
  const [cargando, setCargando] = useState(true);

  const [formAbierto, setFormAbierto] = useState(false);
  const [auxAbierto, setAuxAbierto] = useState(false);
  const [productoEditar, setProductoEditar] = useState(null);

  const [busqueda, setBusqueda] = useState('');
  const [debounced, setDebounced] = useState('');
  const [categoria, setCategoria] = useState('');
  const [marca, setMarca] = useState('');
  const [pagina, setPagina] = useState(1);

  const [listas, setListas] = useState({ marcas: [], categorias: [] });

  useEffect(() => {
    const id = setTimeout(() => { setDebounced(busqueda); setPagina(1); }, 400);
    return () => clearTimeout(id);
  }, [busqueda]);

  const cargarProductos = useCallback(async () => {
    setCargando(true);
    try {
      // incluirInactivos: el admin también ve lo despublicado.
      const { data } = await api.get('/productos', {
        params: { buscar: debounced, categoria, marca, pagina, limite: 20, incluirInactivos: 'true' },
      });
      setProductos(data.datos || []);
      setMeta({ total: data.total || 0, paginas: data.paginas || 1, pagina: data.pagina || 1 });
    } catch (e) {
      avisarError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }, [debounced, categoria, marca, pagina, avisarError]);

  useEffect(() => { cargarProductos(); }, [cargarProductos]);

  useEffect(() => {
    Promise.all([api.get('/auxiliares/marcas'), api.get('/auxiliares/categorias')])
      .then(([m, c]) => setListas({ marcas: m.data || [], categorias: c.data || [] }))
      .catch(() => {});
  }, []);

  const guardar = async (producto) => {
    if (producto._id) {
      await api.put(`/productos/${producto._id}`, producto);
      exito('Producto actualizado.');
    } else {
      await api.post('/productos', producto);
      exito('Producto creado.');
    }
    setFormAbierto(false);
    setProductoEditar(null);
    cargarProductos();
  };

  const eliminar = async (prod) => {
    const ok = await confirmar({
      titulo: `¿Eliminar "${prod.nombre}"?`,
      mensaje: 'También se borran sus imágenes del almacenamiento. Esta acción no se puede deshacer.',
      confirmarTexto: 'Eliminar',
      peligroso: true,
    });
    if (!ok) return;

    try {
      await api.delete(`/productos/${prod._id}`);
      exito('Producto eliminado.');
      cargarProductos();
    } catch (e) {
      avisarError(mensajeDeError(e));
    }
  };

  /* Publicar/despublicar y destacar sin abrir el formulario completo. */
  const alternar = async (prod, campo) => {
    try {
      const { data } = await api.patch(`/productos/${prod._id}/alternar/${campo}`);
      setProductos((prev) => prev.map((p) => (p._id === prod._id ? { ...p, [campo]: data[campo] } : p)));
    } catch (e) {
      avisarError(mensajeDeError(e));
    }
  };

  const abrirNuevo = () => { setProductoEditar(null); setFormAbierto(true); };
  const abrirEditar = (prod) => { setProductoEditar(prod); setFormAbierto(true); };

  const hayFiltros = busqueda || categoria || marca;

  return (
    <div className="admin">
      <header className="admin__cabecera">
        <div className="contenedor admin__cabecera-inner">
          <div className="admin__titulo">
            <Logo variante="compacto" tono="claro" />
            <span className="admin__etiqueta">Panel de administración</span>
          </div>

          <nav className="admin__tabs" aria-label="Secciones del panel">
            <button className={tab === 'productos' ? 'activo' : ''} onClick={() => setTab('productos')}>
              Productos
            </button>
            <button className={tab === 'ventas' ? 'activo' : ''} onClick={() => setTab('ventas')}>
              Ventas
            </button>
          </nav>
        </div>
      </header>

      <div className="contenedor admin__cuerpo">
        {tab === 'ventas' && <div className="aparecer"><AdminVentas /></div>}

        {tab === 'productos' && (
          <div className="aparecer">
            <div className="admin__acciones">
              <button className="btn btn-primario btn-sm" onClick={abrirNuevo}>+ Nuevo producto</button>
              <button className="btn btn-fantasma btn-sm" onClick={() => setAuxAbierto((v) => !v)}>
                {auxAbierto ? 'Ocultar' : 'Colecciones, categorías y colores'}
              </button>
            </div>

            {auxAbierto && (
              <div className="admin__aux aparecer">
                <GestorAuxiliares />
              </div>
            )}

            <div className="admin__filtros">
              <input
                className="input"
                type="search"
                placeholder="Buscar por nombre, material…"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                aria-label="Buscar productos"
              />
              <select className="select" value={marca} onChange={(e) => { setMarca(e.target.value); setPagina(1); }} aria-label="Filtrar por colección">
                <option value="">Todas las colecciones</option>
                {listas.marcas.map((m) => <option key={m._id} value={m.nombre}>{m.nombre}</option>)}
              </select>
              <select className="select" value={categoria} onChange={(e) => { setCategoria(e.target.value); setPagina(1); }} aria-label="Filtrar por categoría">
                <option value="">Todas las categorías</option>
                {listas.categorias.map((c) => <option key={c._id} value={c.nombre}>{c.nombre}</option>)}
              </select>
              {hayFiltros && (
                <button className="btn btn-fantasma btn-sm" onClick={() => { setBusqueda(''); setCategoria(''); setMarca(''); }}>
                  Limpiar
                </button>
              )}
            </div>

            <p className="admin__conteo texto-suave">
              {cargando ? 'Cargando…' : `${meta.total} producto(s)`}
            </p>

            <div className="admin__tabla">
              <div className="admin__thead" aria-hidden="true">
                <span>Producto</span>
                <span>Clasificación</span>
                <span>Precio</span>
                <span>Stock</span>
                <span>Estado</span>
                <span>Acciones</span>
              </div>

              {cargando ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="esqueleto" style={{ height: 66, margin: '6px 0', borderRadius: 6 }} />
                ))
              ) : productos.length === 0 ? (
                <div className="estado-vacio">
                  <h3>No hay productos</h3>
                  <button className="btn btn-primario btn-sm" onClick={abrirNuevo}>Cargar el primero</button>
                </div>
              ) : (
                productos.map((prod) => {
                  const stock = prod.tieneColores
                    ? (prod.stockPorColor || []).reduce((a, v) => a + Number(v.cantidad || 0), 0)
                    : prod.stock;
                  const clase = stock === 0 ? 'sin' : stock < 5 ? 'bajo' : 'ok';

                  return (
                    <div key={prod._id} className={`afila ${!prod.activo ? 'afila--inactiva' : ''}`}>
                      <div className="afila__producto">
                        <img src={prod.imagen || IMAGEN_PLACEHOLDER} alt="" onError={alFallarImagen} loading="lazy" />
                        <div>
                          <strong>{prod.nombre}</strong>
                          {prod.tieneColores && (
                            <small>{prod.stockPorColor.length} variantes de color</small>
                          )}
                        </div>
                      </div>

                      <div className="afila__clasif" data-label="Clasificación">
                        <span>{prod.marca}</span>
                        <small>{prod.categoria}</small>
                      </div>

                      <div className="afila__precio" data-label="Precio">{fmtPrecio(prod.precio)}</div>

                      <div data-label="Stock">
                        <span className={`stock stock--${clase}`}>{stock} u.</span>
                      </div>

                      <div className="afila__estado" data-label="Estado">
                        <button
                          className={`pastilla ${prod.activo ? 'on' : ''}`}
                          onClick={() => alternar(prod, 'activo')}
                          title={prod.activo ? 'Visible en la tienda' : 'Oculto'}
                        >
                          {prod.activo ? 'Publicado' : 'Oculto'}
                        </button>
                        <button
                          className={`pastilla pastilla--oro ${prod.destacado ? 'on' : ''}`}
                          onClick={() => alternar(prod, 'destacado')}
                          title={prod.destacado ? 'Aparece en el inicio' : 'No destacado'}
                        >
                          ★
                        </button>
                      </div>

                      <div className="afila__acciones" data-label="Acciones">
                        <button onClick={() => abrirEditar(prod)} aria-label={`Editar ${prod.nombre}`} title="Editar">✎</button>
                        <button onClick={() => eliminar(prod)} aria-label={`Eliminar ${prod.nombre}`} title="Eliminar" className="borrar">×</button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {meta.paginas > 1 && (
              <div className="paginacion">
                <button className="btn btn-fantasma btn-sm" disabled={meta.pagina <= 1} onClick={() => setPagina((p) => p - 1)}>
                  Anterior
                </button>
                <span className="texto-suave">Página {meta.pagina} de {meta.paginas}</span>
                <button className="btn btn-fantasma btn-sm" disabled={meta.pagina >= meta.paginas} onClick={() => setPagina((p) => p + 1)}>
                  Siguiente
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <FormularioProducto
        abierto={formAbierto}
        productoEditar={productoEditar}
        alCerrar={() => { setFormAbierto(false); setProductoEditar(null); }}
        alGuardar={guardar}
      />
    </div>
  );
};

export default AdminPanel;
