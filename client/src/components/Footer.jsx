import { Link } from 'react-router-dom';
import Logo from './Logo';
import './Footer.css';

const ANIO = new Date().getFullYear();

const Footer = () => (
  <footer className="pie">
    <div className="cenefa" aria-hidden="true" />

    <div className="pie__cuerpo azulejo-fondo">
      <div className="contenedor pie__grid">
        <div className="pie__marca">
          <Logo tono="claro" />
          <p>
            Piezas de decoración elegidas una por una. Cerámica, velas y textiles
            que traen la calma del Mediterráneo a tu casa.
          </p>
          <div className="pie__redes">
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram de Felipa Home &amp; Deco">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
              </svg>
            </a>
            <a href="https://wa.me/5491100000000" target="_blank" rel="noreferrer" aria-label="WhatsApp de Felipa Home &amp; Deco">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 11.5a8.4 8.4 0 0 1-12.6 7.3L3 20.5l1.8-5.3A8.4 8.4 0 1 1 21 11.5Z" />
              </svg>
            </a>
          </div>
        </div>

        <nav className="pie__col" aria-label="Tienda">
          <h4>Tienda</h4>
          <Link to="/tienda">Todas las piezas</Link>
          <Link to="/tienda?categoria=Velas">Velas</Link>
          <Link to="/tienda?categoria=Difusores%20y%20Aromas">Difusores y aromas</Link>
          <Link to="/tienda?categoria=Cer%C3%A1mica%20y%20Vajilla">Cerámica y vajilla</Link>
          <Link to="/tienda?categoria=Textiles">Textiles</Link>
        </nav>

        <nav className="pie__col" aria-label="Tu cuenta">
          <h4>Tu cuenta</h4>
          <Link to="/login">Ingresar</Link>
          <Link to="/mis-compras">Mis pedidos</Link>
          <Link to="/completar-perfil">Mis datos</Link>
          <Link to="/carrito">Carrito</Link>
        </nav>

        <div className="pie__col">
          <h4>Contacto</h4>
          <a href="mailto:hola@felipahome.com.ar">hola@felipahome.com.ar</a>
          <a href="https://wa.me/5491100000000" target="_blank" rel="noreferrer">+54 9 11 0000 0000</a>
          <span>Buenos Aires, Argentina</span>
          <span className="pie__horario">Lun a Vie · 10 a 18 h</span>
        </div>
      </div>

      <div className="contenedor pie__legal">
        <span>© {ANIO} Felipa Home &amp; Deco. Todos los derechos reservados.</span>
        <span className="pie__legal-sep" aria-hidden="true">◆</span>
        <span>Hecho con cariño en Argentina</span>
      </div>
    </div>
  </footer>
);

export default Footer;
