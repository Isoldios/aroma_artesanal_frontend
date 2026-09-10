import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import api, { mensajeDeError } from '../lib/api';
import { useCart, stockDe } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import ProductCard from '../components/ProductCard';
import { precio as fmtPrecio, porcentajeDescuento } from '../lib/format';
import { alFallarImagen, IMAGEN_PLACEHOLDER } from '../lib/placeholder';
import './ProductoDetalle.css';

const ProductoDetalle = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { agregarAlCarrito } = useCart();
  const { exito, error: avisarError } = useToast();

  const [producto, setProducto] = useState(null);
  const [relacionados, setRelacionados] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [imagenActiva, setImagenActiva] = useState(0);
  const [color, setColor] = useState('');
  const [cantidad, setCantidad] = useState(1);

  useEffect(() => {
    let vivo = true;
    setCargando(true);
    setError('');
    setColor('');
    setCantidad(1);
    setImagenActiva(0);

    api
      .get(`/productos/${id}`)
      .then(({ data }) => {
        if (!vivo) return;
        setProducto(data);
        // Si sólo hay un color disponible, lo preseleccionamos.
        const conStock = (data.stockPorColor || []).filter((v) => v.cantidad > 0);
        if (data.tieneColores && conStock.length === 1) setColor(conStock[0].nombre);
        return api.get(`/productos/${id}/relacionados`);
      })
      .then((res) => {
        if (vivo && res) setRelacionados(res.data || []);
      })
      .catch((e) => vivo && setError(mensajeDeError(e)))
      .finally(() => vivo && setCargando(false));

    return () => {
      vivo = false;
    };
  }, [id]);

  if (cargando) {
    return (
      <div className="contenedor pdet__cargando">
        <div className="esqueleto pdet__cargando-img" />
        <div className="pdet__cargando-texto">
          <div className="esqueleto" style={{ height: 12, width: '30%' }} />
          <div className="esqueleto" style={{ height: 34, width: '80%' }} />
          <div className="esqueleto" style={{ height: 22, width: '40%' }} />
          <div className="esqueleto" style={{ height: 90, width: '100%' }} />
          <div className="esqueleto" style={{ height: 46, width: '100%' }} />
        </div>
      </div>
    );
  }

  if (error || !producto) {
    return (
      <div className="contenedor estado-vacio">
        <h2>No encontramos esta pieza</h2>
        <p className="texto-suave">{error || 'Puede que ya no esté disponible.'}</p>
        <Link to="/tienda" className="btn btn-primario btn-sm">Volver a la tienda</Link>
      </div>
    );
  }

  const galeria = producto.imagenes?.length ? producto.imagenes : [producto.imagen].filter(Boolean);
  const imagenes = galeria.length ? galeria : [IMAGEN_PLACEHOLDER];

  const totalStock = stockDe(producto, '');
  const disponible = producto.tieneColores ? stockDe(producto, color) : totalStock;
  const agotado = totalStock <= 0;
  const descuento = porcentajeDescuento(producto.precio, producto.precioAnterior);
  const tope = producto.tieneColores && color ? disponible : totalStock;

  const agregar = () => {
    const { ok, motivo } = agregarAlCarrito(producto, producto.tieneColores ? color : '', cantidad);
    if (ok) exito(`${cantidad} × ${producto.nombre} en el carrito.`);
    else avisarError(motivo);
  };

  const comprarAhora = () => {
    const { ok, motivo } = agregarAlCarrito(producto, producto.tieneColores ? color : '', cantidad);
    if (ok) navigate('/carrito');
    else avisarError(motivo);
  };

  return (
    <div className="pdet">
      <div className="contenedor">
        <nav className="miga" aria-label="Ruta de navegación">
          <Link to="/">Inicio</Link>
          <span aria-hidden="true">/</span>
          <Link to="/tienda">Tienda</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/tienda?categoria=${encodeURIComponent(producto.categoria)}`}>{producto.categoria}</Link>
        </nav>

        <div className="pdet__grid">
          {/* ---------- Galería ---------- */}
          <div className="pdet__galeria">
            <div className="pdet__principal">
              <img
                src={imagenes[imagenActiva]}
                alt={producto.nombre}
                onError={alFallarImagen}
                key={imagenActiva}
              />
              {descuento > 0 && !agotado && (
                <span className="etiqueta etiqueta-oro pdet__descuento">-{descuento}%</span>
              )}
            </div>

            {imagenes.length > 1 && (
              <div className="pdet__miniaturas" role="group" aria-label="Fotos del producto">
                {imagenes.map((src, i) => (
                  <button
                    key={src + i}
                    className={`pdet__mini ${i === imagenActiva ? 'activa' : ''}`}
                    onClick={() => setImagenActiva(i)}
                    aria-label={`Ver foto ${i + 1}`}
                    aria-pressed={i === imagenActiva}
                  >
                    <img src={src} alt="" onError={alFallarImagen} loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ---------- Información ---------- */}
          <div className="pdet__info">
            <span className="eyebrow">{producto.marca}</span>
            <h1>{producto.nombre}</h1>

            <div className="pdet__precio">
              {descuento > 0 && <s>{fmtPrecio(producto.precioAnterior)}</s>}
              <strong>{fmtPrecio(producto.precio)}</strong>
            </div>

            <div className="pdet__stock">
              {agotado ? (
                <span className="etiqueta etiqueta-gris">Sin stock por el momento</span>
              ) : totalStock <= 3 ? (
                <span className="etiqueta etiqueta-roja">Quedan {totalStock} unidades</span>
              ) : (
                <span className="etiqueta etiqueta-verde">Disponible</span>
              )}
            </div>

            {producto.descripcion && <p className="pdet__descripcion">{producto.descripcion}</p>}

            {/* Colores */}
            {producto.tieneColores && !agotado && (
              <div className="pdet__bloque">
                <span className="campo-label">
                  Color {color && <b className="pdet__color-elegido">· {color}</b>}
                </span>
                <div className="pdet__colores">
                  {producto.stockPorColor.map((v) => {
                    const sin = Number(v.cantidad) <= 0;
                    return (
                      <button
                        key={v.nombre}
                        className={`muestra muestra--grande ${color === v.nombre ? 'activa' : ''} ${sin ? 'sin-stock' : ''}`}
                        style={{ '--muestra-color': v.codigoHex || '#D6C9B8' }}
                        disabled={sin}
                        title={sin ? `${v.nombre} — sin stock` : `${v.nombre} (${v.cantidad} u.)`}
                        onClick={() => { setColor(v.nombre); setCantidad(1); }}
                        aria-pressed={color === v.nombre}
                      >
                        <span className="visualmente-oculto">{v.nombre}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Cantidad + acciones */}
            {!agotado && (
              <div className="pdet__compra">
                <div className="contador" role="group" aria-label="Cantidad">
                  <button onClick={() => setCantidad((c) => Math.max(1, c - 1))} disabled={cantidad <= 1} aria-label="Restar uno">−</button>
                  <span aria-live="polite">{cantidad}</span>
                  <button
                    onClick={() => setCantidad((c) => Math.min(tope || 1, c + 1))}
                    disabled={cantidad >= (tope || 1)}
                    aria-label="Sumar uno"
                  >
                    +
                  </button>
                </div>

                <button className="btn btn-contorno pdet__btn" onClick={agregar} disabled={producto.tieneColores && !color}>
                  Agregar al carrito
                </button>
                <button className="btn btn-primario pdet__btn" onClick={comprarAhora} disabled={producto.tieneColores && !color}>
                  Comprar ahora
                </button>
              </div>
            )}

            {producto.tieneColores && !color && !agotado && (
              <p className="pdet__aviso">Elegí un color para continuar.</p>
            )}

            {/* Ficha técnica */}
            {(producto.material || producto.medidas) && (
              <dl className="pdet__ficha">
                {producto.material && (
                  <>
                    <dt>Material</dt>
                    <dd>{producto.material}</dd>
                  </>
                )}
                {producto.medidas && (
                  <>
                    <dt>Medidas</dt>
                    <dd>{producto.medidas}</dd>
                  </>
                )}
                <dt>Colección</dt>
                <dd>{producto.marca}</dd>
                <dt>Categoría</dt>
                <dd>{producto.categoria}</dd>
              </dl>
            )}

            <div className="pdet__notas">
              <p>Envíos a todo el país · Embalaje reforzado para cerámica y vidrio.</p>
              <p>¿Dudas con una medida? Escribinos y te ayudamos.</p>
            </div>
          </div>
        </div>
      </div>

      {/* ---------- Relacionados ---------- */}
      {relacionados.length > 0 && (
        <section className="seccion pdet__relacionados">
          <div className="contenedor">
            <header className="cabecera-seccion">
              <span className="eyebrow">También te puede gustar</span>
              <h2>Combina con</h2>
            </header>
            <div className="grid-productos">
              {relacionados.map((p) => <ProductCard key={p._id} producto={p} />)}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductoDetalle;
