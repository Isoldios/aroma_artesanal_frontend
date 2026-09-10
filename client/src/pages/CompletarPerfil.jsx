import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { mensajeDeError } from '../lib/api';
import './Login.css';

const CompletarPerfil = () => {
  const { user, userData, actualizarPerfil, perfilCompleto } = useAuth();
  const { exito, error: avisarError } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    nombre: '',
    telefono: '',
    direccion: '',
    localidad: '',
    codigoPostal: '',
  });
  const [guardando, setGuardando] = useState(false);

  const yaEstaba = perfilCompleto;
  const destino = location.state?.volverA || (yaEstaba ? '/mis-compras' : '/carrito');

  useEffect(() => {
    if (!userData) return;
    setForm({
      nombre: userData.nombre || user?.displayName || '',
      telefono: userData.telefono || '',
      direccion: userData.direccion || '',
      localidad: userData.localidad || '',
      codigoPostal: userData.codigoPostal || '',
    });
  }, [userData, user]);

  const cambiar = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  const enviar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      // PUT /usuarios/me: el backend edita SIEMPRE el perfil del token.
      await actualizarPerfil(form);
      exito('Tus datos quedaron guardados.');
      navigate(destino);
    } catch (err) {
      avisarError(mensajeDeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="perfil contenedor">
      <div className="perfil__caja">
        <header className="perfil__cabecera">
          <span className="eyebrow">Tus datos</span>
          <h1>{yaEstaba ? 'Editar mis datos' : 'Casi listo'}</h1>
          <p className="texto-suave">
            {yaEstaba
              ? 'Actualizá tu información de contacto y envío.'
              : 'Necesitamos estos datos para preparar y enviar tu pedido.'}
          </p>
        </header>

        <form className="auth__form" onSubmit={enviar}>
          <div className="campo">
            <label className="campo-label" htmlFor="p-nombre">Nombre completo</label>
            <input id="p-nombre" className="input" type="text" required autoComplete="name"
              value={form.nombre} onChange={cambiar('nombre')} />
          </div>

          <div className="campo">
            <label className="campo-label" htmlFor="p-email">Email</label>
            {/* El email viene de Firebase y no se edita desde acá: es la
                identidad de la cuenta. */}
            <input id="p-email" className="input" type="email" value={userData?.email || ''} disabled />
          </div>

          <div className="campo">
            <label className="campo-label" htmlFor="p-telefono">Teléfono / WhatsApp</label>
            <input id="p-telefono" className="input" type="tel" required autoComplete="tel"
              placeholder="11 2345 6789" value={form.telefono} onChange={cambiar('telefono')} />
          </div>

          <div className="campo">
            <label className="campo-label" htmlFor="p-direccion">Dirección de envío</label>
            <input id="p-direccion" className="input" type="text" required autoComplete="street-address"
              placeholder="Calle, número, piso y depto" value={form.direccion} onChange={cambiar('direccion')} />
          </div>

          <div className="auth__fila">
            <div className="campo">
              <label className="campo-label" htmlFor="p-localidad">Localidad</label>
              <input id="p-localidad" className="input" type="text" autoComplete="address-level2"
                value={form.localidad} onChange={cambiar('localidad')} />
            </div>
            <div className="campo">
              <label className="campo-label" htmlFor="p-cp">Código postal</label>
              <input id="p-cp" className="input" type="text" autoComplete="postal-code"
                value={form.codigoPostal} onChange={cambiar('codigoPostal')} />
            </div>
          </div>

          <button type="submit" className="btn btn-primario btn-bloque" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar y continuar'}
          </button>
        </form>

        <Link to="/" className="auth__volver">← Volver a la tienda</Link>
      </div>
    </div>
  );
};

export default CompletarPerfil;
