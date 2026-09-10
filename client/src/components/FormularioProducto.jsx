import { useEffect, useMemo, useState } from 'react';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

import { storage } from '../lib/firebase';
import api, { mensajeDeError } from '../lib/api';
import { useToast } from '../context/ToastContext';
import Modal from './Modal';
import { precio as fmtPrecio } from '../lib/format';
import { alFallarImagen } from '../lib/placeholder';
import './FormularioProducto.css';

const VACIO = {
  nombre: '',
  marca: '',
  categoria: '',
  precio: '',
  precioAnterior: '',
  descripcion: '',
  material: '',
  medidas: '',
  imagen: '',
  imagenes: [],
  stock: '',
  tieneColores: false,
  stockPorColor: [],
  destacado: false,
  activo: true,
};

const MAX_MB = 5;
const TIPOS_OK = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

const FormularioProducto = ({ abierto, productoEditar, alCerrar, alGuardar }) => {
  const { error: avisarError, exito } = useToast();

  const [form, setForm] = useState(VACIO);
  const [listas, setListas] = useState({ marcas: [], categorias: [], colores: [] });
  const [progreso, setProgreso] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [variante, setVariante] = useState({ nombre: '', cantidad: '' });

  const editando = Boolean(productoEditar?._id);

  useEffect(() => {
    if (!abierto) return;
    Promise.all([
      api.get('/auxiliares/marcas'),
      api.get('/auxiliares/categorias'),
      api.get('/auxiliares/colores'),
    ])
      .then(([m, c, col]) =>
        setListas({ marcas: m.data || [], categorias: c.data || [], colores: col.data || [] })
      )
      .catch(() => avisarError('No pudimos cargar las listas de colecciones y categorías.'));
  }, [abierto, avisarError]);

  useEffect(() => {
    if (productoEditar) {
      setForm({
        ...VACIO,
        ...productoEditar,
        precioAnterior: productoEditar.precioAnterior ?? '',
        imagenes: productoEditar.imagenes?.length
          ? productoEditar.imagenes
          : [productoEditar.imagen].filter(Boolean),
        stockPorColor: productoEditar.stockPorColor || [],
      });
    } else {
      setForm(VACIO);
    }
    setVariante({ nombre: '', cantidad: '' });
    setProgreso(null);
  }, [productoEditar, abierto]);

  const stockTotal = useMemo(() => {
    if (form.tieneColores) {
      return form.stockPorColor.reduce((a, v) => a + Number(v.cantidad || 0), 0);
    }
    return Number(form.stock) || 0;
  }, [form.tieneColores, form.stockPorColor, form.stock]);

  const cambiar = (e) => {
    const { name, type, checked, value } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  /* ---------- Imágenes ---------- */
  const subirImagenes = async (e) => {
    const archivos = Array.from(e.target.files || []);
    if (!archivos.length) return;

    // Validación previa: antes se subía cualquier cosa de cualquier peso.
    for (const a of archivos) {
      if (!TIPOS_OK.includes(a.type)) {
        avisarError(`"${a.name}" no es una imagen válida (usá JPG, PNG o WebP).`);
        return;
      }
      if (a.size > MAX_MB * 1024 * 1024) {
        avisarError(`"${a.name}" pesa más de ${MAX_MB} MB. Comprimila antes de subirla.`);
        return;
      }
    }

    try {
      const urls = [];
      for (const [i, archivo] of archivos.entries()) {
        const nombreLimpio = archivo.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const destino = ref(storage, `productos/${Date.now()}-${nombreLimpio}`);
        const tarea = uploadBytesResumable(destino, archivo);

        await new Promise((resolver, rechazar) => {
          tarea.on(
            'state_changed',
            (snap) => {
              const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
              setProgreso({ actual: i + 1, total: archivos.length, pct });
            },
            rechazar,
            resolver
          );
        });

        urls.push(await getDownloadURL(destino));
      }

      setForm((f) => {
        const galeria = [...f.imagenes, ...urls];
        return { ...f, imagenes: galeria, imagen: f.imagen || galeria[0] };
      });
      exito(`${urls.length} imagen(es) subida(s).`);
    } catch (err) {
      console.error(err);
      avisarError('No pudimos subir la imagen. Revisá las reglas de Firebase Storage.');
    } finally {
      setProgreso(null);
      e.target.value = '';
    }
  };

  const quitarImagen = (url) => {
    setForm((f) => {
      const galeria = f.imagenes.filter((i) => i !== url);
      return { ...f, imagenes: galeria, imagen: f.imagen === url ? galeria[0] || '' : f.imagen };
    });
  };

  const hacerPortada = (url) => setForm((f) => ({ ...f, imagen: url }));

  /* ---------- Variantes ---------- */
  const agregarVariante = () => {
    const nombre = variante.nombre.trim();
    const cantidad = Number(variante.cantidad);

    if (!nombre) return avisarError('Elegí un color.');
    if (!Number.isFinite(cantidad) || cantidad < 0) return avisarError('Ingresá una cantidad válida.');
    if (form.stockPorColor.some((v) => v.nombre === nombre)) {
      return avisarError('Ese color ya está en la lista. Editá la cantidad ahí.');
    }

    const hex = listas.colores.find((c) => c.nombre === nombre)?.codigoHex || '';
    setForm((f) => ({ ...f, stockPorColor: [...f.stockPorColor, { nombre, cantidad, codigoHex: hex }] }));
    setVariante({ nombre: '', cantidad: '' });
    return undefined;
  };

  /* Antes había que borrar y volver a agregar el color para cambiar el stock. */
  const editarVariante = (nombre, cantidad) => {
    setForm((f) => ({
      ...f,
      stockPorColor: f.stockPorColor.map((v) =>
        v.nombre === nombre ? { ...v, cantidad: Math.max(0, Number(cantidad) || 0) } : v
      ),
    }));
  };

  const quitarVariante = (nombre) => {
    setForm((f) => ({ ...f, stockPorColor: f.stockPorColor.filter((v) => v.nombre !== nombre) }));
  };

  /* ---------- Guardar ---------- */
  const enviar = async (e) => {
    e.preventDefault();

    if (form.tieneColores && form.stockPorColor.length === 0) {
      return avisarError('Activaste las variantes de color pero no agregaste ninguna.');
    }
    if (form.precioAnterior && Number(form.precioAnterior) <= Number(form.precio)) {
      return avisarError('El precio anterior debe ser mayor al precio actual.');
    }

    setGuardando(true);
    try {
      const carga = {
        ...form,
        precio: Number(form.precio),
        precioAnterior: form.precioAnterior ? Number(form.precioAnterior) : null,
        stock: form.tieneColores ? stockTotal : Number(form.stock) || 0,
      };
      await alGuardar(carga);
    } catch (err) {
      avisarError(mensajeDeError(err));
    } finally {
      setGuardando(false);
    }
    return undefined;
  };

  const coloresDisponibles = listas.colores.filter(
    (c) => !form.stockPorColor.some((v) => v.nombre === c.nombre)
  );

  return (
    <Modal abierto={abierto} alCerrar={alCerrar} titulo={editando ? 'Editar producto' : 'Nuevo producto'} ancho={720}>
      <form className="fprod" onSubmit={enviar}>
        {/* --- Datos básicos --- */}
        <fieldset className="fprod__grupo">
          <legend>Datos de la pieza</legend>

          <div className="campo">
            <label className="campo-label" htmlFor="f-nombre">Nombre *</label>
            <input id="f-nombre" name="nombre" className="input" required maxLength={140}
              value={form.nombre} onChange={cambiar} placeholder="Vela Busto Griego" />
          </div>

          <div className="fprod__fila">
            <div className="campo">
              <label className="campo-label" htmlFor="f-marca">Colección *</label>
              <select id="f-marca" name="marca" className="select" required value={form.marca} onChange={cambiar}>
                <option value="">— Elegir —</option>
                {listas.marcas.map((m) => <option key={m._id} value={m.nombre}>{m.nombre}</option>)}
              </select>
            </div>

            <div className="campo">
              <label className="campo-label" htmlFor="f-cat">Categoría *</label>
              <select id="f-cat" name="categoria" className="select" required value={form.categoria} onChange={cambiar}>
                <option value="">— Elegir —</option>
                {listas.categorias.map((c) => <option key={c._id} value={c.nombre}>{c.nombre}</option>)}
              </select>
            </div>
          </div>

          <div className="fprod__fila">
            <div className="campo">
              <label className="campo-label" htmlFor="f-precio">Precio *</label>
              <input id="f-precio" name="precio" className="input" type="number" min="0" step="1" required
                value={form.precio} onChange={cambiar} />
            </div>

            <div className="campo">
              <label className="campo-label" htmlFor="f-precio-ant">Precio anterior (oferta)</label>
              <input id="f-precio-ant" name="precioAnterior" className="input" type="number" min="0" step="1"
                value={form.precioAnterior} onChange={cambiar} placeholder="Opcional" />
            </div>
          </div>

          <div className="fprod__fila">
            <div className="campo">
              <label className="campo-label" htmlFor="f-material">Material</label>
              <input id="f-material" name="material" className="input" value={form.material} onChange={cambiar}
                placeholder="Cerámica esmaltada" />
            </div>
            <div className="campo">
              <label className="campo-label" htmlFor="f-medidas">Medidas</label>
              <input id="f-medidas" name="medidas" className="input" value={form.medidas} onChange={cambiar}
                placeholder="12 × 12 × 15 cm" />
            </div>
          </div>

          <div className="campo">
            <label className="campo-label" htmlFor="f-desc">Descripción</label>
            <textarea id="f-desc" name="descripcion" className="textarea" rows="3"
              value={form.descripcion} onChange={cambiar}
              placeholder="Contá de dónde viene la pieza y cómo se usa." />
          </div>
        </fieldset>

        {/* --- Imágenes --- */}
        <fieldset className="fprod__grupo">
          <legend>Imágenes</legend>

          <label className="fprod__dropzone">
            <input type="file" accept="image/*" multiple onChange={subirImagenes} disabled={Boolean(progreso)} />
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" />
            </svg>
            <span>{progreso ? `Subiendo ${progreso.actual}/${progreso.total}…` : 'Elegir imágenes'}</span>
            <small>JPG, PNG o WebP · hasta {MAX_MB} MB cada una</small>
          </label>

          {progreso && (
            <div className="fprod__barra" role="progressbar" aria-valuenow={progreso.pct} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${progreso.pct}%` }} />
            </div>
          )}

          {form.imagenes.length > 0 && (
            <div className="fprod__galeria">
              {form.imagenes.map((url) => (
                <div key={url} className={`fprod__thumb ${form.imagen === url ? 'portada' : ''}`}>
                  <img src={url} alt="" onError={alFallarImagen} />
                  {form.imagen === url && <span className="fprod__badge">Portada</span>}
                  <div className="fprod__thumb-acciones">
                    {form.imagen !== url && (
                      <button type="button" onClick={() => hacerPortada(url)} title="Usar como portada">★</button>
                    )}
                    <button type="button" onClick={() => quitarImagen(url)} title="Quitar">×</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </fieldset>

        {/* --- Stock --- */}
        <fieldset className="fprod__grupo">
          <legend>Stock</legend>

          <label className="fprod__switch">
            <input type="checkbox" name="tieneColores" checked={form.tieneColores} onChange={cambiar} />
            <span className="fprod__switch-pista" aria-hidden="true"><i /></span>
            <span>Esta pieza viene en varios colores</span>
          </label>

          {!form.tieneColores ? (
            <div className="campo">
              <label className="campo-label" htmlFor="f-stock">Unidades disponibles *</label>
              <input id="f-stock" name="stock" className="input" type="number" min="0" step="1"
                required={!form.tieneColores} value={form.stock} onChange={cambiar} />
            </div>
          ) : (
            <div className="fprod__variantes">
              <div className="fprod__variante-nueva">
                <select className="select" value={variante.nombre}
                  onChange={(e) => setVariante((v) => ({ ...v, nombre: e.target.value }))}>
                  <option value="">— Color —</option>
                  {coloresDisponibles.map((c) => <option key={c._id} value={c.nombre}>{c.nombre}</option>)}
                </select>
                <input className="input" type="number" min="0" placeholder="Cant." value={variante.cantidad}
                  onChange={(e) => setVariante((v) => ({ ...v, cantidad: e.target.value }))} />
                <button type="button" className="btn btn-contorno btn-sm" onClick={agregarVariante}>Agregar</button>
              </div>

              {form.stockPorColor.length > 0 && (
                <ul className="fprod__lista-variantes">
                  {form.stockPorColor.map((v) => (
                    <li key={v.nombre}>
                      <span className="fprod__punto" style={{ background: v.codigoHex || '#D6C9B8' }} aria-hidden="true" />
                      <span className="fprod__variante-nombre">{v.nombre}</span>
                      <input className="input" type="number" min="0" value={v.cantidad}
                        onChange={(e) => editarVariante(v.nombre, e.target.value)}
                        aria-label={`Stock de ${v.nombre}`} />
                      <button type="button" onClick={() => quitarVariante(v.nombre)} aria-label={`Quitar ${v.nombre}`}>×</button>
                    </li>
                  ))}
                </ul>
              )}

              <p className="fprod__total-stock">Stock total calculado: <strong>{stockTotal} u.</strong></p>
            </div>
          )}
        </fieldset>

        {/* --- Visibilidad --- */}
        <fieldset className="fprod__grupo">
          <legend>Publicación</legend>
          <div className="fprod__fila">
            <label className="fprod__switch">
              <input type="checkbox" name="activo" checked={form.activo} onChange={cambiar} />
              <span className="fprod__switch-pista" aria-hidden="true"><i /></span>
              <span>Visible en la tienda</span>
            </label>
            <label className="fprod__switch">
              <input type="checkbox" name="destacado" checked={form.destacado} onChange={cambiar} />
              <span className="fprod__switch-pista" aria-hidden="true"><i /></span>
              <span>Destacar en el inicio</span>
            </label>
          </div>
        </fieldset>

        {/* --- Vista previa del precio --- */}
        {form.precio !== '' && (
          <p className="fprod__preview">
            Se mostrará como <strong>{fmtPrecio(form.precio)}</strong>
            {form.precioAnterior && Number(form.precioAnterior) > Number(form.precio) && (
              <> · antes <s>{fmtPrecio(form.precioAnterior)}</s></>
            )}
          </p>
        )}

        <div className="fprod__acciones">
          <button type="button" className="btn btn-fantasma" onClick={alCerrar}>Cancelar</button>
          <button type="submit" className="btn btn-primario" disabled={guardando || Boolean(progreso)}>
            {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear producto'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default FormularioProducto;
