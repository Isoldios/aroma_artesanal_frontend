import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useAuth, traducirErrorAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Logo from '../components/Logo';
import './Login.css';

const VACIO = { nombre: '', email: '', password: '', telefono: '', direccion: '' };

const LoginPage = () => {
  const { login, registrarse, loginGoogle, recuperarPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { exito } = useToast();

  const [modo, setModo] = useState('ingreso'); // ingreso | registro | recuperar
  const [form, setForm] = useState(VACIO);
  const [error, setError] = useState('');
  const [verPassword, setVerPassword] = useState(false);
  const [enviando, setEnviando] = useState(false);

  // Vuelve a donde el usuario estaba antes de que lo mandáramos a iniciar sesión.
  const destino = location.state?.volverA || '/';

  const cambiar = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);

    try {
      if (modo === 'recuperar') {
        await recuperarPassword(form.email);
        exito('Te enviamos un correo para restablecer tu contraseña.');
        setModo('ingreso');
      } else if (modo === 'registro') {
        await registrarse(form.email, form.password, {
          nombre: form.nombre,
          telefono: form.telefono,
          direccion: form.direccion,
        });
        exito('¡Bienvenida a Felipa!');
        navigate(destino, { replace: true });
      } else {
        await login(form.email, form.password);
        navigate(destino, { replace: true });
      }
    } catch (err) {
      setError(traducirErrorAuth(err));
    } finally {
      setEnviando(false);
    }
  };

  const conGoogle = async () => {
    setError('');
    setEnviando(true);
    try {
      await loginGoogle();
      navigate(destino, { replace: true });
    } catch (err) {
      setError(traducirErrorAuth(err));
    } finally {
      setEnviando(false);
    }
  };

  const titulos = {
    ingreso: { h: 'Bienvenida de vuelta', p: 'Ingresá para ver tus pedidos y comprar más rápido.' },
    registro: { h: 'Creá tu cuenta', p: 'Guardamos tus datos para que el próximo pedido sea en un clic.' },
    recuperar: { h: 'Recuperar contraseña', p: 'Te enviamos un enlace para crear una nueva.' },
  };

  return (
    <div className="auth">
      {/* Panel de marca */}
      <aside className="auth__marca azulejo-fondo">
        <div className="auth__marca-inner">
          <Logo tono="claro" />
          <blockquote>
            «Las cosas lindas hacen que la casa se sienta casa.»
          </blockquote>
          <div className="filete" aria-hidden="true"><span className="filete-rombo" /></div>
        </div>
      </aside>

      {/* Formulario */}
      <main className="auth__panel">
        <div className="auth__caja">
          <header className="auth__cabecera">
            <span className="eyebrow">Felipa Home &amp; Deco</span>
            <h1>{titulos[modo].h}</h1>
            <p className="texto-suave">{titulos[modo].p}</p>
          </header>

          {error && <div className="mensaje mensaje-error">{error}</div>}

          <form className="auth__form" onSubmit={enviar} noValidate>
            {modo === 'registro' && (
              <>
                <div className="campo">
                  <label className="campo-label" htmlFor="nombre">Nombre completo</label>
                  <input id="nombre" className="input" type="text" required autoComplete="name"
                    value={form.nombre} onChange={cambiar('nombre')} />
                </div>

                <div className="auth__fila">
                  <div className="campo">
                    <label className="campo-label" htmlFor="telefono">Teléfono</label>
                    <input id="telefono" className="input" type="tel" required autoComplete="tel"
                      placeholder="11 2345 6789" value={form.telefono} onChange={cambiar('telefono')} />
                  </div>
                  <div className="campo">
                    <label className="campo-label" htmlFor="direccion">Dirección</label>
                    <input id="direccion" className="input" type="text" required autoComplete="street-address"
                      value={form.direccion} onChange={cambiar('direccion')} />
                  </div>
                </div>
              </>
            )}

            <div className="campo">
              <label className="campo-label" htmlFor="email">Email</label>
              <input id="email" className="input" type="email" required autoComplete="email"
                value={form.email} onChange={cambiar('email')} />
            </div>

            {modo !== 'recuperar' && (
              <div className="campo">
                <label className="campo-label" htmlFor="password">Contraseña</label>
                <div className="auth__password">
                  <input
                    id="password"
                    className="input"
                    type={verPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={modo === 'registro' ? 'new-password' : 'current-password'}
                    value={form.password}
                    onChange={cambiar('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setVerPassword((v) => !v)}
                    aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {verPassword ? (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                        <path d="M17.9 17.9A10 10 0 0 1 12 20C5 20 1 12 1 12a19 19 0 0 1 5.1-6M9.9 4.2A10 10 0 0 1 12 4c7 0 11 8 11 8a19 19 0 0 1-2.2 3.2M1 1l22 22M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                      </svg>
                    ) : (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" /><circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
                {modo === 'ingreso' && (
                  <button type="button" className="auth__olvide" onClick={() => setModo('recuperar')}>
                    Olvidé mi contraseña
                  </button>
                )}
              </div>
            )}

            <button type="submit" className="btn btn-primario btn-bloque" disabled={enviando}>
              {enviando
                ? 'Un momento…'
                : modo === 'registro'
                ? 'Crear cuenta'
                : modo === 'recuperar'
                ? 'Enviar enlace'
                : 'Ingresar'}
            </button>
          </form>

          {modo !== 'recuperar' && (
            <>
              <div className="auth__separador"><span>o continuá con</span></div>

              <button className="btn btn-fantasma btn-bloque" onClick={conGoogle} disabled={enviando}>
                <svg width="17" height="17" viewBox="0 0 18 18" aria-hidden="true">
                  <path d="M17.64 9.2c0-.637-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4" />
                  <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.715H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853" />
                  <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05" />
                  <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335" />
                </svg>
                Google
              </button>
            </>
          )}

          <p className="auth__pie">
            {modo === 'ingreso' && (
              <>¿No tenés cuenta? <button onClick={() => { setModo('registro'); setError(''); }}>Registrate</button></>
            )}
            {modo === 'registro' && (
              <>¿Ya tenés cuenta? <button onClick={() => { setModo('ingreso'); setError(''); }}>Ingresá</button></>
            )}
            {modo === 'recuperar' && (
              <>¿Te acordaste? <button onClick={() => { setModo('ingreso'); setError(''); }}>Volver al ingreso</button></>
            )}
          </p>

          <Link to="/" className="auth__volver">← Volver a la tienda</Link>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;
