# Felipa Home &amp; Deco — Cliente

Tienda online. React 19 + Vite + React Router + Firebase (auth y storage).

---

## Puesta en marcha

```bash
cd client
npm install
cp .env.example .env        # completá los valores
npm run dev
```

El backend tiene que estar corriendo y su `ORIGENES_PERMITIDOS` debe incluir
`http://localhost:5173`.

```bash
npm run build     # compila a /dist
npm run lint      # sin errores ni warnings
```

---

## Identidad visual

La estética sale de las referencias de marca: azulejo mediterráneo, cal,
travertino, lino y olivo.

| Rol | Token | Valor |
|---|---|---|
| Cobalto (isologo) | `--azul-700` | `#1B3A73` |
| Azul profundo | `--azul-900` | `#0E2044` |
| Azul porcelana | `--azul-400` | `#7A9BC9` |
| Oro viejo | `--oro-500` | `#C0A062` |
| Cal | `--cal` | `#FFFDFA` |
| Crema | `--crema` | `#FBF7F1` |
| Arena / travertino | `--arena` | `#F4EDE3` |
| Lino | `--lino` | `#E9DFD1` |
| Tinta | `--carbon` | `#2C2823` |

**Tipografía:** Cormorant Garamond para títulos y precios; Jost para textos y
para las versalitas con tracking amplio (`.eyebrow`), que replican el
letterspacing de la etiqueta impresa.

**Recursos de marca:**
- `components/Logo.jsx` — isologo en SVG con la roseta de azulejo y las ramas
  de olivo. Variantes `completo`, `compacto` y `marca`; tonos `oscuro` y `claro`.
- `.azulejo-fondo` / `.azulejo-claro` — patrón de azulejo repetible, en SVG
  embebido (no hay peticiones extra).
- `.cenefa` — franja de rombos que separa secciones.
- `.filete` — línea · rombo dorado · línea, el ornamento del logo.

Todo el sistema vive en `src/index.css`. Cambiando esas variables cambia la
tienda entera.

---

## Estructura

```
src/
  lib/          firebase, instancia de axios, formatos, placeholder
  context/      Auth, Cart, Toast
  components/   Logo, NavBar, Footer, ProductCard, Modal,
                FormularioProducto, GestorAuxiliares, AdminVentas,
                RutaPrivada, ScrollToTop
  pages/        Home, Tienda, ProductoDetalle, CartPage, LoginPage,
                CompletarPerfil, MisCompras, AdminPanel, Nosotros, NoEncontrada
```

### Rutas

| Ruta | Acceso |
|---|---|
| `/` | Pública — landing |
| `/tienda` | Pública — catálogo con filtros en la URL |
| `/producto/:id` | Pública — ficha |
| `/nosotros` | Pública |
| `/carrito` | Pública (pide sesión al confirmar) |
| `/login` | Pública |
| `/completar-perfil` | Sesión |
| `/mis-compras` | Sesión |
| `/admin` | Admin |

---

## Correcciones sobre la versión anterior

**Bugs visibles**

- **`App.css` con el boilerplate de Vite.** Tenía `#root { max-width: 1280px;
  text-align: center }` limitando todo el layout, y una clase `.logo` que
  colisionaba con la del navbar: le aplicaba `height: 6em`, `padding: 1.5em` y
  una animación de rotación infinita. El archivo se eliminó.
- **`via.placeholder.com` ya no resuelve DNS.** Toda imagen faltante quedaba
  rota. Reemplazado por un SVG local (`lib/placeholder.js`).
- **`disminuirCantidad` rompía la app** si el ítem no estaba en el carrito:
  leía `.cantidad` de `undefined`.
- **Pantalla en blanco al cargar.** `AuthProvider` hacía `{!loading && children}`,
  así que hasta que Firebase resolvía la sesión no se veía absolutamente nada.
- **Cualquier URL inexistente** mostraba una página vacía. Ahora hay un 404.
- **El token de Firebase se adjuntaba a todas las peticiones salientes**, incluso
  a dominios de terceros, porque el interceptor se registraba en el axios global.
  Ahora hay una instancia dedicada (`lib/api.js`).

**Funcionalidad nueva**

- Ficha de producto con galería, variantes y relacionados (antes no existía).
- Catálogo con filtros sincronizados a la URL (se pueden compartir), orden,
  rango de precio, búsqueda con debounce y paginación del servidor.
- Control de stock en el carrito: no se puede agregar más de lo disponible.
- Toasts y confirmaciones con la estética de la marca, en lugar de `alert()`
  y `window.confirm()`.
- Precios formateados en pesos (`$ 28.000` en lugar de `$28000`).
- Panel admin: subida múltiple de imágenes con barra de progreso y validación
  de tipo y peso, portada seleccionable, edición del stock por color en línea,
  publicar/destacar con un clic, métricas de ventas y filtrado del lado del
  servidor.
- Navbar con drawer mobile y buscador; carrito sincronizado entre pestañas.

**Rendimiento y accesibilidad**

- Rutas con `lazy` + `Suspense`; React y Firebase en chunks separados.
- Imágenes con `loading="lazy"`, esqueletos de carga, `AbortController` para
  que una respuesta vieja no pise a una nueva.
- Etiquetas `<label>` reales, `aria-label` en los controles de sólo icono,
  foco visible, enlace para saltar al contenido y `prefers-reduced-motion`.

---

## Contrato con la API

El checkout cambió. El carrito ahora manda sólo:

```js
POST /api/ordenes
{ items: [{ productoId, cantidad, color }], notas }
```

Los precios y el total los calcula el servidor. El mensaje de WhatsApp se arma
con la orden **ya confirmada** que devuelve la API, no con el estado local del
navegador.
