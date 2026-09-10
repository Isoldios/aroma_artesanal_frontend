import { useCallback, useEffect, useState } from 'react';

import api, { mensajeDeError } from '../lib/api';
import { useToast } from '../context/ToastContext';
import Modal from './Modal';
import { precio as fmtPrecio, fecha as fmtFecha, telefonoWhatsapp } from '../lib/format';
import { alFallarImagen, IMAGEN_PLACEHOLDER } from '../lib/placeholder';
import './AdminVentas.css';

const ESTADOS = ['Pendiente', 'Pagado', 'Enviado', 'Entregado', 'Cancelado'];

const AdminVentas = () => {
  const { exito, error: avisarError, confirmar } = useToast();

  const [ordenes, setOrdenes] = useState([]);
  const [meta, setMeta] = useState({ total: 0, paginas: 1, pagina: 1, resumen: { facturado: 0, cantidad: 0 } });
  const [cargando, setCargando] = useState(true);

  const [busqueda, setBusqueda] = useState('');
  const [debounced, setDebounced] = useState('');
  const [estado, setEstado] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [pagina, setPagina] = useState(1);

  const [seleccionada, setSeleccionada] = useState(null);

  /* Debounce de la búsqueda: ahora filtra el servidor, no el navegador.
     Antes se traían TODAS las órdenes y se filtraban en memoria. */
  useEffect(() => {
    const id = setTimeout(() => {
      setDebounced(busqueda);
      setPagina(1);
    }, 400);
    return () => clearTimeout(id);
  }, [busqueda]);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const { data } = await api.get('/ordenes/admin', {
        params: { buscar: debounced, estado, desde, hasta, pagina, limite: 15 },
      });
      setOrdenes(data.datos || []);
      setMeta({
        total: data.total || 0,
        paginas: data.paginas || 1,
        pagina: data.pagina || 1,
        resumen: data.resumen || { facturado: 0, cantidad: 0 },
      });
    } catch (e) {
      avisarError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }, [debounced, estado, desde, hasta, pagina, avisarError]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cambiarEstado = async (orden, nuevo) => {
    if (nuevo === 'Cancelado') {
      const ok = await confirmar({
        titulo: `¿Cancelar el pedido ${orden.numero}?`,
        mensaje: 'El stock de las piezas va a volver al inventario automáticamente.',
        confirmarTexto: 'Cancelar pedido',
        peligroso: true,
      });
      if (!ok) return;
    }

    try {
      const { data } = await api.put(`/ordenes/${orden._id}`, { estado: nuevo });
      setOrdenes((prev) => prev.map((o) => (o._id === orden._id ? { ...o, estado: data.estado } : o)));
      if (seleccionada?._id === orden._id) setSeleccionada((s) => ({ ...s, estado: data.estado }));
      exito(`${orden.numero} → ${nuevo}`);
    } catch (e) {
      // Puede fallar al reactivar una orden si ya no hay stock.
      avisarError(mensajeDeError(e));
    }
  };

  const limpiar = () => {
    setBusqueda('');
    setEstado('');
    setDesde('');
    setHasta('');
    setPagina(1);
  };

  const hayFiltros = busqueda || estado || desde || hasta;

  return (
    <div className="ventas">
      {/* ---------- Métricas ---------- */}
      <div className="ventas__metricas">
        <div className="metrica">
          <span className="metrica__label">Pedidos totales</span>
          <strong>{meta.resumen.cantidad}</strong>
        </div>
        <div className="metrica">
          <span className="metrica__label">Facturado</span>
          <strong>{fmtPrecio(meta.resumen.facturado)}</strong>
        </div>
        <div className="metrica">
          <span className="metrica__label">En esta vista</span>
          <strong>{meta.total}</strong>
        </div>
      </div>

      {/* ---------- Filtros ---------- */}
      <div className="ventas__barra">
        <input
          className="input"
          type="search"
          placeholder="Buscar por número, cliente, email o teléfono…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label="Buscar pedidos"
        />

        <select className="select" value={estado} onChange={(e) => { setEstado(e.target.value); setPagina(1); }} aria-label="Filtrar por estado">
          <option value="">Todos los estados</option>
          {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>

        <input className="input" type="date" value={desde} onChange={(e) => { setDesde(e.target.value); setPagina(1); }} aria-label="Desde" />
        <input className="input" type="date" value={hasta} onChange={(e) => { setHasta(e.target.value); setPagina(1); }} aria-label="Hasta" />

        {hayFiltros && <button className="btn btn-fantasma btn-sm" onClick={limpiar}>Limpiar</button>}
      </div>

      {/* ---------- Lista ---------- */}
      {cargando ? (
        <div className="ventas__lista">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="esqueleto" style={{ height: 72, borderRadius: 6 }} />
          ))}
        </div>
      ) : ordenes.length === 0 ? (
        <div className="estado-vacio">
          <h3>No hay pedidos con esos filtros</h3>
          {hayFiltros && <button className="btn btn-contorno btn-sm" onClick={limpiar}>Ver todos</button>}
        </div>
      ) : (
        <div className="ventas__lista">
          {ordenes.map((o) => (
            <article key={o._id} className={`vorden estado-${o.estado.toLowerCase()}`}>
              <div className="vorden__id">
                <strong>{o.numero || `#${o._id.slice(-6).toUpperCase()}`}</strong>
                <small>{fmtFecha(o.fecha)}</small>
              </div>

              <div className="vorden__cliente">
                <span>{o.datosEnvio?.nombre}</span>
                <small>{o.datosEnvio?.email}</small>
              </div>

              <div className="vorden__total">{fmtPrecio(o.total)}</div>

              <select
                className={`select vorden__estado estado-${o.estado.toLowerCase()}`}
                value={o.estado}
                onChange={(e) => cambiarEstado(o, e.target.value)}
                aria-label={`Estado del pedido ${o.numero}`}
              >
                {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
              </select>

              <button className="btn btn-fantasma btn-sm" onClick={() => setSeleccionada(o)}>
                Ver detalle
              </button>
            </article>
          ))}
        </div>
      )}

      {/* ---------- Paginación ---------- */}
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

      {/* ---------- Detalle ---------- */}
      <Modal
        abierto={Boolean(seleccionada)}
        alCerrar={() => setSeleccionada(null)}
        titulo={seleccionada ? `Pedido ${seleccionada.numero || ''}` : ''}
        ancho={640}
      >
        {seleccionada && (
          <div className="vdetalle">
            <div className="vdetalle__cliente">
              <div>
                <span className="campo-label">Cliente</span>
                <p><strong>{seleccionada.datosEnvio?.nombre}</strong></p>
                <p>{seleccionada.datosEnvio?.email}</p>
              </div>
              <div>
                <span className="campo-label">Envío</span>
                <p>{seleccionada.datosEnvio?.direccion}</p>
                <p>{seleccionada.datosEnvio?.localidad} {seleccionada.datosEnvio?.codigoPostal}</p>
              </div>
            </div>

            <a
              className="btn btn-contorno btn-sm btn-bloque"
              href={`https://wa.me/${telefonoWhatsapp(seleccionada.datosEnvio?.telefono)}`}
              target="_blank"
              rel="noreferrer"
            >
              Escribir por WhatsApp a {seleccionada.datosEnvio?.telefono}
            </a>

            {seleccionada.datosEnvio?.notas && (
              <div className="mensaje mensaje-info">Nota del cliente: {seleccionada.datosEnvio.notas}</div>
            )}

            <div className="vdetalle__items">
              {seleccionada.productos.map((p, i) => (
                <div key={i} className="vdetalle__item">
                  <img src={p.imagen || IMAGEN_PLACEHOLDER} alt="" onError={alFallarImagen} loading="lazy" />
                  <div>
                    <strong>{p.nombre}</strong>
                    <small>{p.marca} · {p.categoria}{p.color && ` · ${p.color}`}</small>
                  </div>
                  <span className="vdetalle__cant">{p.cantidad} u.</span>
                  <span className="vdetalle__precio">{fmtPrecio(p.precio * p.cantidad)}</span>
                </div>
              ))}
            </div>

            <div className="vdetalle__total">
              <span>Total del pedido</span>
              <strong>{fmtPrecio(seleccionada.total)}</strong>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminVentas;
