import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { mensajeDeError } from '../lib/api';
import { precio as fmtPrecio } from '../lib/format';
import { alFallarImagen, IMAGEN_PLACEHOLDER } from '../lib/placeholder';
import './Cart.css';

/** Número del negocio. Se configura en el .env del cliente. */
const WHATSAPP = (import.meta.env.VITE_WHATSAPP || '5491100000000').replace(/\D/g, '');

/** Arma el mensaje de WhatsApp a partir de la orden YA confirmada por el backend. */
const armarMensaje = (orden) => {
  const grupos = {};
  orden.productos.forEach((p) => {
    const cat = p.categoria || 'Varios';
    (grupos[cat] ||= []).push(p);
  });

  let m = `Hola! Soy *${orden.datosEnvio.nombre}*.\n`;
  m += `Confirmé el pedido *${orden.numero}* en la web.\n\n`;
  m += `*DETALLE*\n`;

  Object.keys(grupos)
    .sort()
    .forEach((cat) => {
      m += `\n_${cat}_\n`;
      grupos[cat].forEach((p) => {
        const variante = p.color ? ` (${p.color})` : '';
        m += `  • ${p.cantidad}x ${p.nombre}${variante} — ${fmtPrecio(p.precio * p.cantidad)}\n`;
      });
    });

  m += `\n*TOTAL: ${fmtPrecio(orden.total)}*\n`;
  m += `\nEnvío a: ${orden.datosEnvio.direccion}`;
  if (orden.datosEnvio.localidad) m += `, ${orden.datosEnvio.localidad}`;
  if (orden.datosEnvio.notas) m += `\nNota: ${orden.datosEnvio.notas}`;

  return m;
};

const CartPage = () => {
  const {
    carrito,
    aumentarCantidad,
    disminuirCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
    totalCompra,
    cantidadTotal,
    itemsParaOrden,
  } = useCart();

  const { user, userData, perfilCompleto } = useAuth();
  const { exito, error: avisarError, confirmar } = useToast();
  const navigate = useNavigate();

  const [procesando, setProcesando] = useState(false);
  const [notas, setNotas] = useState('');

  const finalizar = async () => {
    if (!user) {
      avisarError('Iniciá sesión para finalizar tu pedido.');
      navigate('/login', { state: { volverA: '/carrito' } });
      return;
    }

    if (!perfilCompleto) {
      avisarError('Necesitamos tus datos de envío antes de continuar.');
      navigate('/completar-perfil', { state: { volverA: '/carrito' } });
      return;
    }

    setProcesando(true);
    try {
      /*
       * Sólo se envían productoId, cantidad y color.
       * El backend busca los precios reales, valida el stock, lo descuenta de
       * forma atómica y calcula el total. Antes el navegador mandaba el total.
       */
      const { data: orden } = await api.post('/ordenes', {
        items: itemsParaOrden(),
        notas,
      });

      vaciarCarrito();
      exito(`¡Listo! Tu pedido ${orden.numero} quedó registrado.`);

      window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(armarMensaje(orden))}`, '_blank', 'noopener');
      navigate('/mis-compras');
    } catch (e) {
      // El backend devuelve 409 con el detalle exacto (ej: "Sólo quedan 2 u. de ...")
      avisarError(mensajeDeError(e));
    } finally {
      setProcesando(false);
    }
  };

  const vaciar = async () => {
    const ok = await confirmar({
      titulo: '¿Vaciar el carrito?',
      mensaje: 'Se van a quitar todas las piezas que agregaste.',
      confirmarTexto: 'Vaciar',
      peligroso: true,
    });
    if (ok) vaciarCarrito();
  };

  if (carrito.length === 0) {
    return (
      <div className="contenedor estado-vacio carrito-vacio">
        <svg width="58" height="58" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4H6Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
        <h2>Tu carrito está vacío</h2>
        <p className="texto-suave">Todavía no elegiste ninguna pieza.</p>
        <Link to="/tienda" className="btn btn-primario">Ver la colección</Link>
      </div>
    );
  }

  return (
    <div className="carrito">
      <div className="contenedor">
        <header className="carrito__cabecera">
          <span className="eyebrow">Tu selección</span>
          <h1>Carrito</h1>
          <p className="texto-suave">
            {cantidadTotal} {cantidadTotal === 1 ? 'pieza' : 'piezas'}
          </p>
        </header>

        <div className="carrito__layout">
          {/* ---------- Lista ---------- */}
          <section className="carrito__lista" aria-label="Productos en el carrito">
            {carrito.map((p) => (
              <article key={p.cartItemId} className="litem">
                <Link to={`/producto/${p._id}`} className="litem__img">
                  <img src={p.imagen || IMAGEN_PLACEHOLDER} alt={p.nombre} onError={alFallarImagen} loading="lazy" />
                </Link>

                <div className="litem__info">
                  <span className="litem__coleccion">{p.marca}</span>
                  <h3><Link to={`/producto/${p._id}`}>{p.nombre}</Link></h3>
                  {p.colorSeleccionado && <span className="litem__variante">Color: {p.colorSeleccionado}</span>}
                  <span className="litem__unitario">{fmtPrecio(p.precio)} c/u</span>
                </div>

                <div className="litem__contador">
                  <div className="contador">
                    <button onClick={() => disminuirCantidad(p.cartItemId)} aria-label={`Restar una unidad de ${p.nombre}`}>−</button>
                    <span>{p.cantidad}</span>
                    <button
                      onClick={() => aumentarCantidad(p.cartItemId)}
                      disabled={p.cantidad >= (p.stockDisponible || 99)}
                      aria-label={`Sumar una unidad de ${p.nombre}`}
                    >
                      +
                    </button>
                  </div>
                  {p.cantidad >= (p.stockDisponible || 99) && (
                    <small className="litem__tope">Máximo disponible</small>
                  )}
                </div>

                <div className="litem__subtotal">{fmtPrecio(p.precio * p.cantidad)}</div>

                <button
                  className="litem__borrar"
                  onClick={() => eliminarDelCarrito(p.cartItemId)}
                  aria-label={`Quitar ${p.nombre} del carrito`}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                  </svg>
                </button>
              </article>
            ))}

            <div className="carrito__acciones-lista">
              <Link to="/tienda" className="enlace-sutil">← Seguir comprando</Link>
              <button className="btn btn-peligro btn-sm" onClick={vaciar}>Vaciar carrito</button>
            </div>
          </section>

          {/* ---------- Resumen ---------- */}
          <aside className="resumen" aria-label="Resumen del pedido">
            <h2>Resumen</h2>

            <div className="resumen__fila">
              <span>Subtotal</span>
              <span>{fmtPrecio(totalCompra)}</span>
            </div>
            <div className="resumen__fila">
              <span>Envío</span>
              <span className="texto-suave">A coordinar</span>
            </div>

            <div className="resumen__total">
              <span>Total</span>
              <strong>{fmtPrecio(totalCompra)}</strong>
            </div>

            <div className="campo resumen__notas">
              <label className="campo-label" htmlFor="notas">Nota para el pedido (opcional)</label>
              <textarea
                id="notas"
                className="textarea"
                rows="3"
                maxLength={500}
                placeholder="Ej: es un regalo, incluir tarjeta"
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
              />
            </div>

            {user && perfilCompleto && (
              <div className="resumen__envio">
                <span className="campo-label">Enviamos a</span>
                <p><strong>{userData.nombre}</strong></p>
                <p>{userData.direccion}{userData.localidad ? `, ${userData.localidad}` : ''}</p>
                <p>{userData.telefono}</p>
                <Link to="/completar-perfil" className="enlace-sutil">Cambiar datos</Link>
              </div>
            )}

            {user && !perfilCompleto && (
              <div className="mensaje mensaje-info">
                Falta completar tus datos de envío para poder finalizar.
              </div>
            )}

            {!user && (
              <div className="mensaje mensaje-info">
                Iniciá sesión para confirmar tu pedido.
              </div>
            )}

            <button className="btn btn-primario btn-bloque" onClick={finalizar} disabled={procesando}>
              {procesando ? 'Confirmando…' : 'Finalizar pedido'}
            </button>

            <p className="resumen__aclaracion">
              Al confirmar reservamos el stock y se abre WhatsApp para coordinar
              el pago y el envío.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
