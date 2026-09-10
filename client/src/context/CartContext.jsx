import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const CLAVE_STORAGE = 'felipa:carrito:v2';

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart debe usarse dentro de <CartProvider>');
  return ctx;
};

/** Identificador único de línea: un mismo producto en dos colores son dos líneas. */
const idDeLinea = (productoId, color) => (color ? `${productoId}::${color}` : String(productoId));

/** Stock disponible de un producto, contemplando variantes. */
export const stockDe = (producto, color) => {
  if (!producto) return 0;
  if (producto.tieneColores) {
    if (!color) {
      return (producto.stockPorColor || []).reduce((a, v) => a + Number(v.cantidad || 0), 0);
    }
    const variante = (producto.stockPorColor || []).find((v) => v.nombre === color);
    return Number(variante?.cantidad || 0);
  }
  return Number(producto.stock || 0);
};

const leerStorage = () => {
  try {
    const guardado = localStorage.getItem(CLAVE_STORAGE);
    const parseado = guardado ? JSON.parse(guardado) : [];
    return Array.isArray(parseado) ? parseado : [];
  } catch {
    return [];
  }
};

export const CartProvider = ({ children }) => {
  const [carrito, setCarrito] = useState(leerStorage);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_STORAGE, JSON.stringify(carrito));
    } catch {
      // modo incógnito con storage lleno: se ignora
    }
  }, [carrito]);

  /* Sincroniza el carrito entre pestañas abiertas del mismo navegador. */
  useEffect(() => {
    const alCambiar = (e) => {
      if (e.key !== CLAVE_STORAGE) return;
      setCarrito(leerStorage());
    };
    window.addEventListener('storage', alCambiar);
    return () => window.removeEventListener('storage', alCambiar);
  }, []);

  /**
   * Agrega al carrito respetando el stock.
   * Devuelve { ok, motivo } para que la UI muestre el aviso adecuado.
   * Antes se podían agregar 50 unidades de un producto con stock 2.
   */
  const agregarAlCarrito = useCallback((producto, color = '', cantidad = 1) => {
    if (!producto?._id) return { ok: false, motivo: 'Producto inválido.' };

    if (producto.tieneColores && !color) {
      return { ok: false, motivo: 'Elegí un color antes de agregar.' };
    }

    const disponible = stockDe(producto, color);
    if (disponible <= 0) {
      return { ok: false, motivo: 'Este producto está sin stock.' };
    }

    const cartItemId = idDeLinea(producto._id, color);
    let resultado = { ok: true };

    setCarrito((prev) => {
      const existente = prev.find((i) => i.cartItemId === cartItemId);
      const yaEnCarrito = existente?.cantidad || 0;

      if (yaEnCarrito + cantidad > disponible) {
        resultado = {
          ok: false,
          motivo:
            yaEnCarrito > 0
              ? `Ya tenés ${yaEnCarrito} en el carrito y sólo hay ${disponible} disponibles.`
              : `Sólo quedan ${disponible} unidades.`,
        };
        return prev;
      }

      if (existente) {
        return prev.map((i) =>
          i.cartItemId === cartItemId ? { ...i, cantidad: i.cantidad + cantidad } : i
        );
      }

      // Se guarda sólo lo necesario para pintar el carrito. El precio real
      // lo recalcula el backend al crear la orden.
      return [
        ...prev,
        {
          cartItemId,
          _id: producto._id,
          nombre: producto.nombre,
          marca: producto.marca,
          categoria: producto.categoria,
          precio: producto.precio,
          imagen: producto.imagen,
          colorSeleccionado: color,
          stockDisponible: disponible,
          cantidad,
        },
      ];
    });

    return resultado;
  }, []);

  const cambiarCantidad = useCallback((cartItemId, nuevaCantidad) => {
    setCarrito((prev) => {
      const item = prev.find((i) => i.cartItemId === cartItemId);
      if (!item) return prev; // 👈 antes esto tiraba "cannot read property of undefined"

      if (nuevaCantidad <= 0) return prev.filter((i) => i.cartItemId !== cartItemId);

      const tope = item.stockDisponible || 99;
      return prev.map((i) =>
        i.cartItemId === cartItemId ? { ...i, cantidad: Math.min(nuevaCantidad, tope) } : i
      );
    });
  }, []);

  const aumentarCantidad = useCallback(
    (cartItemId) => {
      setCarrito((prev) => {
        const item = prev.find((i) => i.cartItemId === cartItemId);
        if (!item) return prev;
        const tope = item.stockDisponible || 99;
        if (item.cantidad >= tope) return prev;
        return prev.map((i) => (i.cartItemId === cartItemId ? { ...i, cantidad: i.cantidad + 1 } : i));
      });
    },
    []
  );

  const disminuirCantidad = useCallback(
    (cartItemId) => {
      setCarrito((prev) => {
        const item = prev.find((i) => i.cartItemId === cartItemId);
        if (!item) return prev;
        if (item.cantidad <= 1) return prev.filter((i) => i.cartItemId !== cartItemId);
        return prev.map((i) => (i.cartItemId === cartItemId ? { ...i, cantidad: i.cantidad - 1 } : i));
      });
    },
    []
  );

  const eliminarDelCarrito = useCallback((cartItemId) => {
    setCarrito((prev) => prev.filter((i) => i.cartItemId !== cartItemId));
  }, []);

  const vaciarCarrito = useCallback(() => setCarrito([]), []);

  /** Payload mínimo que espera el backend: sin precios ni totales. */
  const itemsParaOrden = useCallback(
    () =>
      carrito.map((i) => ({
        productoId: i._id,
        cantidad: i.cantidad,
        color: i.colorSeleccionado || '',
      })),
    [carrito]
  );

  const { totalCompra, cantidadTotal } = useMemo(
    () => ({
      totalCompra: carrito.reduce((acc, i) => acc + Number(i.precio || 0) * i.cantidad, 0),
      cantidadTotal: carrito.reduce((acc, i) => acc + i.cantidad, 0),
    }),
    [carrito]
  );

  const valor = useMemo(
    () => ({
      carrito,
      abierto,
      abrirCarrito: () => setAbierto(true),
      cerrarCarrito: () => setAbierto(false),
      agregarAlCarrito,
      aumentarCantidad,
      disminuirCantidad,
      cambiarCantidad,
      eliminarDelCarrito,
      vaciarCarrito,
      itemsParaOrden,
      totalCompra,
      cantidadTotal,
    }),
    [
      carrito,
      abierto,
      agregarAlCarrito,
      aumentarCantidad,
      disminuirCantidad,
      cambiarCantidad,
      eliminarDelCarrito,
      vaciarCarrito,
      itemsParaOrden,
      totalCompra,
      cantidadTotal,
    ]
  );

  return <CartContext.Provider value={valor}>{children}</CartContext.Provider>;
};
