/**
 * Placeholder local en SVG.
 * El proyecto usaba `via.placeholder.com`, un servicio que ya no resuelve DNS:
 * todas las imágenes faltantes quedaban rotas. Esto no depende de la red.
 */
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <rect width="600" height="600" fill="#F4EDE3"/>
  <g fill="none" stroke="#1B3A73" stroke-width="2" opacity=".22">
    <path d="M300 232c11 16 11 36 0 52-11-16-11-36 0-52ZM300 368c-11-16-11-36 0-52 11 16 11 36 0 52ZM232 300c16-11 36-11 52 0-16 11-36 11-52 0ZM368 300c-16 11-36 11-52 0 16-11 36-11 52 0Z"/>
    <circle cx="300" cy="300" r="7"/>
  </g>
  <text x="300" y="420" text-anchor="middle" font-family="Georgia, serif" font-size="22" letter-spacing="6" fill="#C0A062">FELIPA</text>
</svg>`;

export const IMAGEN_PLACEHOLDER = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

/** Usar en <img onError={alFallarImagen} /> */
export const alFallarImagen = (e) => {
  if (e.target.dataset.fallback === '1') return; // evita loop infinito
  e.target.dataset.fallback = '1';
  e.target.src = IMAGEN_PLACEHOLDER;
};
