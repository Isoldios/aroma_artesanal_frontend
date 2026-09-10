import { useCallback, useEffect, useState } from 'react';

import api, { mensajeDeError } from '../lib/api';
import { useToast } from '../context/ToastContext';
import './GestorAuxiliares.css';

const TIPOS = [
  { clave: 'marcas', titulo: 'Colecciones', singular: 'colección', placeholder: 'Mediterránea' },
  { clave: 'categorias', titulo: 'Categorías', singular: 'categoría', placeholder: 'Velas' },
  { clave: 'colores', titulo: 'Colores', singular: 'color', placeholder: 'Azul Cobalto' },
];

const GestorAuxiliares = () => {
  const { exito, error: avisarError, confirmar } = useToast();

  const [datos, setDatos] = useState({ marcas: [], categorias: [], colores: [] });
  const [nuevos, setNuevos] = useState({ marcas: '', categorias: '', colores: '' });
  const [hexNuevo, setHexNuevo] = useState('#1B3A73');
  const [editando, setEditando] = useState(null); // { tipo, id, nombre }
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    try {
      const [m, c, col] = await Promise.all([
        api.get('/auxiliares/marcas'),
        api.get('/auxiliares/categorias'),
        api.get('/auxiliares/colores'),
      ]);
      setDatos({ marcas: m.data || [], categorias: c.data || [], colores: col.data || [] });
    } catch (e) {
      avisarError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }, [avisarError]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const crear = async (tipo) => {
    const nombre = nuevos[tipo].trim();
    if (!nombre) return;

    try {
      const cuerpo = tipo === 'colores' ? { nombre, codigoHex: hexNuevo } : { nombre };
      await api.post(`/auxiliares/${tipo}`, cuerpo);
      setNuevos((n) => ({ ...n, [tipo]: '' }));
      exito(`"${nombre}" se agregó.`);
      cargar();
    } catch (e) {
      avisarError(mensajeDeError(e));
    }
  };

  /* Renombrar propaga el cambio a los productos que ya usan ese nombre. */
  const guardarEdicion = async () => {
    const nombre = editando.nombre.trim();
    if (!nombre) return;

    try {
      await api.put(`/auxiliares/${editando.tipo}/${editando.id}`, { nombre });
      setEditando(null);
      exito('Cambio guardado. Los productos se actualizaron.');
      cargar();
    } catch (e) {
      avisarError(mensajeDeError(e));
    }
  };

  const eliminar = async (tipo, item, singular) => {
    const ok = await confirmar({
      titulo: `¿Eliminar "${item.nombre}"?`,
      mensaje: `Si hay productos usando esta ${singular}, el sistema no va a permitir borrarla.`,
      confirmarTexto: 'Eliminar',
      peligroso: true,
    });
    if (!ok) return;

    try {
      await api.delete(`/auxiliares/${tipo}/${item._id}`);
      exito(`"${item.nombre}" eliminado.`);
      cargar();
    } catch (e) {
      // El backend responde 409 si el elemento está en uso.
      avisarError(mensajeDeError(e));
    }
  };

  const cambiarHex = async (item, hex) => {
    try {
      await api.put(`/auxiliares/colores/${item._id}`, { codigoHex: hex });
      setDatos((d) => ({
        ...d,
        colores: d.colores.map((c) => (c._id === item._id ? { ...c, codigoHex: hex } : c)),
      }));
    } catch (e) {
      avisarError(mensajeDeError(e));
    }
  };

  return (
    <div className="aux">
      {TIPOS.map(({ clave, titulo, singular, placeholder }) => (
        <section key={clave} className="aux__card">
          <header className="aux__cabecera">
            <h3>{titulo}</h3>
            <span className="aux__conteo">{datos[clave].length}</span>
          </header>

          <div className="aux__lista">
            {cargando && <div className="esqueleto" style={{ height: 30 }} />}

            {!cargando && datos[clave].length === 0 && (
              <p className="aux__vacio">Todavía no hay {titulo.toLowerCase()}.</p>
            )}

            {datos[clave].map((item) => {
              const enEdicion = editando?.tipo === clave && editando?.id === item._id;

              return (
                <div key={item._id} className="aux__item">
                  {clave === 'colores' && (
                    <input
                      type="color"
                      className="aux__color"
                      value={item.codigoHex || '#1B3A73'}
                      onChange={(e) => cambiarHex(item, e.target.value)}
                      aria-label={`Color de ${item.nombre}`}
                      title="Cambiar el tono que se muestra en la tienda"
                    />
                  )}

                  {enEdicion ? (
                    <input
                      className="input aux__input-edicion"
                      value={editando.nombre}
                      onChange={(e) => setEditando((x) => ({ ...x, nombre: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') guardarEdicion();
                        if (e.key === 'Escape') setEditando(null);
                      }}
                      autoFocus
                    />
                  ) : (
                    <span className="aux__nombre">{item.nombre}</span>
                  )}

                  <div className="aux__acciones">
                    {enEdicion ? (
                      <>
                        <button onClick={guardarEdicion} title="Guardar" className="aux__ok">✓</button>
                        <button onClick={() => setEditando(null)} title="Cancelar">×</button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => setEditando({ tipo: clave, id: item._id, nombre: item.nombre })}
                          title="Renombrar"
                          aria-label={`Renombrar ${item.nombre}`}
                        >
                          ✎
                        </button>
                        <button
                          onClick={() => eliminar(clave, item, singular)}
                          title="Eliminar"
                          aria-label={`Eliminar ${item.nombre}`}
                          className="aux__borrar"
                        >
                          ×
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="aux__nuevo">
            {clave === 'colores' && (
              <input
                type="color"
                className="aux__color"
                value={hexNuevo}
                onChange={(e) => setHexNuevo(e.target.value)}
                aria-label="Tono del nuevo color"
              />
            )}
            <input
              className="input"
              placeholder={placeholder}
              value={nuevos[clave]}
              onChange={(e) => setNuevos((n) => ({ ...n, [clave]: e.target.value }))}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), crear(clave))}
              aria-label={`Nueva ${singular}`}
            />
            <button className="btn btn-contorno btn-sm" onClick={() => crear(clave)}>+</button>
          </div>
        </section>
      ))}
    </div>
  );
};

export default GestorAuxiliares;
