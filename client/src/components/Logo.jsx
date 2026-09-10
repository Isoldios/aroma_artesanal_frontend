/**
 * Isologo de Felipa Home & Deco dibujado en SVG.
 *
 * Se reconstruyó a partir de las referencias de marca: roseta de azulejo
 * portugués, ramas de olivo a los costados, tipografía serif con versalitas
 * espaciadas y filete dorado. Al ser vectorial se ve nítido en cualquier
 * tamaño y hereda los colores del tono elegido, así funciona sobre fondo claro
 * y sobre fondo azul sin necesidad de dos archivos.
 */
import './Logo.css';

const PALETAS = {
  oscuro: { azul: '#1B3A73', azulSuave: '#7A9BC9', oro: '#C0A062' },
  claro: { azul: '#FBF7F1', azulSuave: 'rgba(251,247,241,.62)', oro: '#DCC894' },
};

/*
 * Roseta declarada FUERA de Logo. Si se define adentro, React la trata como un
 * componente nuevo en cada render y desmonta/remonta el SVG entero.
 */
const Roseta = ({ size = 54, paleta }) => {
  const { azul, azulSuave, oro } = paleta;

  return (
    <svg
      width={size}
      height={size * 0.62}
      viewBox="0 0 120 74"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {/* rama de olivo izquierda */}
      <g stroke={azulSuave} strokeWidth="2" strokeLinecap="round">
        <path d="M8 52c10-3 18-8 24-14" />
        <path d="M14 44c-1-4 0-7 2-9M22 40c-2-4-1-7 1-9M30 35c-2-4-2-7 0-9" />
      </g>
      {/* rama de olivo derecha */}
      <g stroke={azulSuave} strokeWidth="2" strokeLinecap="round">
        <path d="M112 52c-10-3-18-8-24-14" />
        <path d="M106 44c1-4 0-7-2-9M98 40c2-4 1-7-1-9M90 35c2-4 2-7 0-9" />
      </g>
      {/* roseta central de cuatro pétalos */}
      <g fill={azul}>
        <path d="M60 2c5.5 8 5.5 18 0 26-5.5-8-5.5-18 0-26Z" />
        <path d="M60 64c-5.5-8-5.5-18 0-26 5.5 8 5.5 18 0 26Z" />
        <path d="M34 33c8-5.5 18-5.5 26 0-8 5.5-18 5.5-26 0Z" />
        <path d="M86 33c-8 5.5-18 5.5-26 0 8-5.5 18-5.5 26 0Z" />
      </g>
      {/* pétalos diagonales en azul porcelana */}
      <g fill={azulSuave}>
        <path d="M42 15c8 1 14 7 15 15-8-1-14-7-15-15Z" />
        <path d="M78 15c-8 1-14 7-15 15 8-1 14-7 15-15Z" />
        <path d="M42 51c8-1 14-7 15-15-8 1-14 7-15 15Z" />
        <path d="M78 51c-8-1-14-7-15-15 8 1 14 7 15 15Z" />
      </g>
      <circle cx="60" cy="33" r="3.6" fill={oro} />
    </svg>
  );
};

/**
 * variante: "completo" (roseta + texto) | "compacto" (sólo texto) | "marca" (sólo roseta)
 * tono:     "oscuro" para fondos claros | "claro" para fondos azules
 */
const Logo = ({ variante = 'completo', className = '', tono = 'oscuro' }) => {
  const paleta = PALETAS[tono] || PALETAS.oscuro;

  if (variante === 'marca') return <Roseta size={44} paleta={paleta} />;

  const compacto = variante === 'compacto';

  return (
    <span
      className={`felipa-logo ${compacto ? 'felipa-logo--compacto' : ''} ${className}`.trim()}
      style={{ '--logo-azul': paleta.azul, '--logo-oro': paleta.oro }}
    >
      {!compacto && <Roseta size={54} paleta={paleta} />}

      <span className="felipa-logo__texto">
        <span className="felipa-logo__nombre">FELIPA</span>
        <span className="felipa-logo__filete" aria-hidden="true">
          <i /> <b /> <i />
        </span>
        <span className="felipa-logo__bajada">HOME &amp; DECO</span>
      </span>
    </span>
  );
};

export default Logo;
