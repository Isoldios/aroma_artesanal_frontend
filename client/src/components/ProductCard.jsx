import { useState } from 'react';
import { Link } from 'react-router-dom';

import { useCart, stockDe } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { precio as fmtPrecio, porcentajeDescuento } from '../lib/format';
import { alFallarImagen, IMAGEN_PLACEHOLDER } from '../lib/placeholder';
import './ProductCard.css';

const ProductCard = ({ producto }) => {
  const { agregarAlCarrito } = useCart();
  const { exito, error } = useToast();
  const [color, setColor] = useState('');

  const disponible = stockDe(producto, producto.tieneColores ? color : '');
  const totalStock = stockDe(producto, '');
  const agotado = totalStock <= 0;
  const ultimasUnidades = !agotado && totalStock <= 3;
  const descuento = porcentajeDescuento(producto.precio, producto.precioAnterior);

  const agregar = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const { ok, motivo } = agregarAlCarrito(producto, producto.tieneColores ? color : '');
    if (ok) exito(`${producto.nombre} se agregó al carrito.`);
    else error(motivo);
  };

  return (
    <article className="pcard">
      <Link to={`/producto/${producto._id}`} className="pcard__media" aria-label={producto.nombre}>
        <img
          src={producto.imagen || IMAGEN_PLACEHOLDER}
          alt={producto.nombre}
          className="pcard__img"
          loading="lazy"
          decoding="async"
          onError={alFallarImagen}
        />

        {/* Segunda foto de la galería al pasar el mouse */}
        {producto.imagenes?.[1] && (
          <img
            src={producto.imagenes[1]}
            alt=""
            aria-hidden="true"
            className="pcard__img pcard__img--hover"
            loading="lazy"
            onError={alFallarImagen}
          />
        )}

        <div className="pcard__marcas">
          {agotado && <span className="etiqueta etiqueta-gris">Agotado</span>}
          {!agotado && descuento > 0 && <span className="etiqueta etiqueta-oro">-{descuento}%</span>}
          {!agotado && ultimasUnidades && <span className="etiqueta etiqueta-roja">Últimas unidades</span>}
        </div>

        <span className="pcard__ver">Ver pieza</span>
      </Link>

      <div className="pcard__cuerpo">
        <span className="pcard__coleccion">{producto.marca}</span>

        <h3 className="pcard__titulo">
          <Link to={`/producto/${producto._id}`}>{producto.nombre}</Link>
        </h3>

        {producto.material && <p className="pcard__material">{producto.material}</p>}

        <div className="pcard__precio">
          {descuento > 0 && <s>{fmtPrecio(producto.precioAnterior)}</s>}
          <strong>{fmtPrecio(producto.precio)}</strong>
        </div>

        {/* Selector de color como muestras, no como <select> */}
        {producto.tieneColores && !agotado && (
          <div className="pcard__colores" role="group" aria-label="Elegí un color">
            {producto.stockPorColor.map((v) => {
              const sinStock = Number(v.cantidad) <= 0;
              return (
                <button
                  key={v.nombre}
                  type="button"
                  className={`muestra ${color === v.nombre ? 'activa' : ''} ${sinStock ? 'sin-stock' : ''}`}
                  style={{ '--muestra-color': v.codigoHex || '#D6C9B8' }}
                  disabled={sinStock}
                  title={sinStock ? `${v.nombre} — sin stock` : `${v.nombre} (${v.cantidad} u.)`}
                  onClick={() => setColor(color === v.nombre ? '' : v.nombre)}
                  aria-pressed={color === v.nombre}
                >
                  <span className="visualmente-oculto">{v.nombre}</span>
                </button>
              );
            })}
            {color && <span className="pcard__color-nombre">{color}</span>}
          </div>
        )}

        <button
          className="btn btn-contorno btn-sm btn-bloque pcard__btn"
          onClick={agregar}
          disabled={agotado || (producto.tieneColores && color && disponible <= 0)}
        >
          {agotado ? 'Sin stock' : 'Agregar al carrito'}
        </button>
      </div>
    </article>
  );
};

/** Placeholder animado mientras cargan los productos. */
export const ProductCardEsqueleto = () => (
  <div className="pcard pcard--esqueleto">
    <div className="esqueleto pcard__media" />
    <div className="pcard__cuerpo">
      <div className="esqueleto" style={{ height: 10, width: '35%' }} />
      <div className="esqueleto" style={{ height: 18, width: '85%' }} />
      <div className="esqueleto" style={{ height: 16, width: '45%' }} />
      <div className="esqueleto" style={{ height: 38, width: '100%', marginTop: 8 }} />
    </div>
  </div>
);

export default ProductCard;
