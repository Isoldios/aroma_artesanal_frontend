import { Link } from 'react-router-dom';
import './Nosotros.css';

const Nosotros = () => (
  <div className="nosotros">
    <section className="nosotros__hero azulejo-claro">
      <div className="contenedor-angosto nosotros__hero-inner">
        <span className="eyebrow">Nuestra historia</span>
        <h1>Felipa</h1>
        <div className="filete" aria-hidden="true"><span className="filete-rombo" /></div>
        <p>
          Empezamos buscando una vela que no oliera a perfume artificial y
          terminamos armando una casa entera.
        </p>
      </div>
    </section>

    <section className="seccion">
      <div className="contenedor-angosto nosotros__texto">
        <p>
          Felipa Home &amp; Deco nace de una obsesión simple: que los objetos de
          todos los días valgan la pena. La taza del café, el mantel de los
          domingos, la vela que se enciende cuando baja el sol.
        </p>
        <p>
          Trabajamos con talleres pequeños que hacen las cosas despacio. Cerámica
          esmaltada a mano, lino lavado, cera de soja y aceites esenciales. Nada
          producido en serie, nada que no usaríamos en nuestra propia casa.
        </p>

        <blockquote className="nosotros__cita">
          «Preferimos una pieza que dure diez años antes que diez que duren un año.»
        </blockquote>

        <p>
          La paleta viene del Mediterráneo: el azul cobalto del azulejo
          portugués, la cal de las paredes encaladas, el verde del olivo y el
          tono cálido del travertino. Es una casa luminosa, tranquila y sin
          estridencias.
        </p>
        <p>
          Cada pedido se prepara a mano, se envuelve en papel y se despacha con
          una tarjeta escrita. Si algo llega mal, lo resolvemos. Así de simple.
        </p>
      </div>
    </section>

    <section className="franja azulejo-fondo">
      <div className="contenedor-angosto franja__inner">
        <span className="eyebrow franja__eyebrow">Empezá tu casa</span>
        <blockquote>«Las cosas lindas hacen que la casa se sienta casa.»</blockquote>
        <Link to="/tienda" className="btn btn-oro">Ver la colección</Link>
      </div>
    </section>
  </div>
);

export default Nosotros;
