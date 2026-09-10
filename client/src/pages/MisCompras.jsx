import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import api, { mensajeDeError } from '../lib/api';
import { precio as fmtPrecio, fecha as fmtFecha } from '../lib/format';
import { alFallarImagen, IMAGEN_PLACEHOLDER } from '../lib/placeholder';
import './MisCompras.css';

const PASOS = ['Pendiente', 'Pagado', 'Enviado', 'Entregado'];

const MisCompras = () => {
  const [ordenes, setOrdenes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [abierta, setAbierta] = useState(null);

  useEffect(() => {
    // GET /ordenes/mias: el backend devuelve sólo las del usuario del token.
    api
      .get('/ordenes/mias')
      .then(({ data }) => setOrdenes(data || []))
      .catch((e) => setError(mensajeDeError(e)))
      .finally(() => setCargando(false));
  }, []);

  if (cargando) {
    return (
      <div className="compras contenedor">
        <div className="esqueleto" style={{ height: 34, width: 220, marginBottom: 28 }} />
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="esqueleto" style={{ height: 130, marginBottom: 16, borderRadius: 6 }} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="contenedor estado-vacio">
        <h2>No pudimos cargar tus pedidos</h2>
        <p className="texto-suave">{error}</p>
      </div>
    );
  }

  if (ordenes.length === 0) {
    return (
      <div className="contenedor estado-vacio" style={{ minHeight: '58vh', justifyContent: 'center' }}>
        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4H6Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
        <h2>Todavía no hiciste pedidos</h2>
        <p className="texto-suave">Cuando compres, vas a poder seguirlos desde acá.</p>
        <Link to="/tienda" className="btn btn-primario">Ver la colección</Link>
      </div>
    );
  }

  return (
    <div className="compras contenedor">
      <header className="compras__cabecera">
        <span className="eyebrow">Tu historial</span>
        <h1>Mis pedidos</h1>
      </header>

      <div className="compras__lista">
        {ordenes.map((o) => {
          const cancelada = o.estado === 'Cancelado';
          const pasoActual = PASOS.indexOf(o.estado);
          const expandida = abierta === o._id;
          const unidades = o.productos.reduce((a, p) => a + p.cantidad, 0);

          return (
            <article key={o._id} className={`orden ${cancelada ? 'orden--cancelada' : ''}`}>
              <button
                className="orden__cabecera"
                onClick={() => setAbierta(expandida ? null : o._id)}
                aria-expanded={expandida}
              >
                <div className="orden__id">
                  <strong>{o.numero || `#${o._id.slice(-6).toUpperCase()}`}</strong>
                  <span className="texto-suave">{fmtFecha(o.fecha)}</span>
                </div>

                <span className={`etiqueta ${cancelada ? 'etiqueta-roja' : o.estado === 'Entregado' ? 'etiqueta-verde' : 'etiqueta-azul'}`}>
                  {o.estado}
                </span>

                <div className="orden__resumen">
                  <span className="texto-suave">{unidades} {unidades === 1 ? 'pieza' : 'piezas'}</span>
                  <strong>{fmtPrecio(o.total)}</strong>
                </div>

                <span className={`orden__flecha ${expandida ? 'abierta' : ''}`} aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </span>
              </button>

              {expandida && (
                <div className="orden__detalle aparecer">
                  {/* Línea de tiempo del estado */}
                  {!cancelada && (
                    <ol className="linea-estado" aria-label="Estado del pedido">
                      {PASOS.map((paso, i) => (
                        <li key={paso} className={i <= pasoActual ? 'hecho' : ''}>
                          <span className="linea-estado__punto" aria-hidden="true" />
                          <span className="linea-estado__texto">{paso}</span>
                        </li>
                      ))}
                    </ol>
                  )}

                  <div className="orden__items">
                    {o.productos.map((p, i) => (
                      <div key={`${p.productoId}-${p.color}-${i}`} className="oitem">
                        <img
                          src={p.imagen || IMAGEN_PLACEHOLDER}
                          alt=""
                          onError={alFallarImagen}
                          loading="lazy"
                        />
                        <div className="oitem__info">
                          <strong>{p.nombre}</strong>
                          <span className="texto-suave">
                            {p.marca}
                            {p.color && ` · ${p.color}`}
                          </span>
                        </div>
                        <span className="oitem__cantidad">{p.cantidad} u.</span>
                        <span className="oitem__precio">{fmtPrecio(p.precio * p.cantidad)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="orden__totales">
                    <div><span>Subtotal</span><span>{fmtPrecio(o.subtotal ?? o.total)}</span></div>
                    {Number(o.envio) > 0 && <div><span>Envío</span><span>{fmtPrecio(o.envio)}</span></div>}
                    <div className="orden__total-final"><span>Total</span><strong>{fmtPrecio(o.total)}</strong></div>
                  </div>

                  <div className="orden__envio">
                    <span className="campo-label">Enviado a</span>
                    <p>{o.datosEnvio?.direccion}{o.datosEnvio?.localidad ? `, ${o.datosEnvio.localidad}` : ''}</p>
                    {o.datosEnvio?.notas && <p className="texto-suave">Nota: {o.datosEnvio.notas}</p>}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};

export default MisCompras;
