/** Helpers de formato. Antes los precios se mostraban como "$25000" sin separadores. */

const formateadorMoneda = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export const precio = (valor) => {
  const n = Number(valor);
  if (!Number.isFinite(n)) return '$ 0';
  return formateadorMoneda.format(n).replace(/\s/g, ' ');
};

const formateadorFecha = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

export const fecha = (valor) => {
  if (!valor) return '';
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? '' : formateadorFecha.format(d);
};

export const fechaCorta = (valor) => {
  if (!valor) return '';
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('es-AR');
};

/** Descuento en % entre precioAnterior y precio. Devuelve 0 si no aplica. */
export const porcentajeDescuento = (precioActual, precioAnterior) => {
  if (!precioAnterior || precioAnterior <= precioActual) return 0;
  return Math.round(((precioAnterior - precioActual) / precioAnterior) * 100);
};

/** Normaliza un teléfono argentino a formato wa.me (sólo dígitos, con 54). */
export const telefonoWhatsapp = (tel = '') => {
  const soloDigitos = String(tel).replace(/\D/g, '');
  if (!soloDigitos) return '';
  if (soloDigitos.startsWith('54')) return soloDigitos;
  if (soloDigitos.startsWith('0')) return `54${soloDigitos.slice(1)}`;
  return `54${soloDigitos}`;
};
