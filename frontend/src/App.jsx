import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './contexto/AuthContext.jsx'
import { PAGINAS } from './config/menu.js'
import RutaProtegida from './componentes/RutaProtegida.jsx'
import Layout from './componentes/Layout.jsx'
import EstadoSistema from './paginas/EstadoSistema.jsx'
import Login from './paginas/Login.jsx'
import Registro from './paginas/Registro.jsx'
import OlvideContrasena from './paginas/OlvideContrasena.jsx'
import Restablecer from './paginas/Restablecer.jsx'
import Inicio from './paginas/Inicio.jsx'
import Proximamente from './paginas/Proximamente.jsx'
import Usuarios from './paginas/usuarios/Usuarios.jsx'
import Configuracion from './paginas/Configuracion.jsx'
import Mesas from './paginas/mesas/Mesas.jsx'
import CartaGestion from './paginas/carta/CartaGestion.jsx'
import CartaDisponibilidad from './paginas/carta/CartaDisponibilidad.jsx'
import CartaCliente from './paginas/carta/CartaCliente.jsx'
import CartaPublica from './paginas/carta/CartaPublica.jsx'
import NuevaReserva from './paginas/reservas/NuevaReserva.jsx'
import MisReservas from './paginas/reservas/MisReservas.jsx'
import BandejaReservas from './paginas/reservas/recepcion/BandejaReservas.jsx'
import ReservaTelefonica from './paginas/reservas/recepcion/ReservaTelefonica.jsx'
import LogAccesos from './paginas/log-accesos/LogAccesos.jsx'

// Reportes usa Recharts (librería pesada): se descarga solo al abrir la página
const Reportes = lazy(() => import('./paginas/reportes/Reportes.jsx'))

const Cargando = () => <p className="text-sm text-texto-suave">Cargando...</p>

// Páginas que ya existen; las demás muestran "Próximamente"
const COMPONENTES = {
  '/inicio': <Inicio />,
  '/usuarios': <Usuarios />,
  '/log-accesos': <LogAccesos />,
  '/configuracion': <Configuracion />,
  '/mesas': <Mesas />,
  '/carta/gestion': <CartaGestion />,
  '/carta/disponibilidad': <CartaDisponibilidad />,
  '/reservas/nueva': <NuevaReserva />,
  '/mis-reservas': <MisReservas />,
  '/reservas-del-dia': <BandejaReservas />,
  '/reservas': <BandejaReservas />,
  '/reservas/telefonica': <ReservaTelefonica />,
  '/reportes': (
    <Suspense fallback={<Cargando />}>
      <Reportes />
    </Suspense>
  ),
}

// /carta es pública: sin sesión se ve la página suelta; con sesión, dentro del layout
function CartaSegunSesion() {
  const { usuario, verificando } = useAuth()
  if (verificando) return null
  return usuario ? <Layout /> : <CartaPublica />
}

export default function App() {
  const { usuario, verificando } = useAuth()

  // Si ya hay sesión, login y registro llevan al inicio
  const soloSinSesion = (pagina) => {
    if (verificando) return null
    return usuario ? <Navigate to="/inicio" replace /> : pagina
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/inicio" replace />} />
      <Route path="/estado" element={<EstadoSistema />} />

      {/* Públicas */}
      <Route path="/login" element={soloSinSesion(<Login />)} />
      <Route path="/registro" element={soloSinSesion(<Registro />)} />
      <Route path="/olvide-contrasena" element={<OlvideContrasena />} />
      <Route path="/restablecer" element={<Restablecer />} />
      <Route path="/carta" element={<CartaSegunSesion />}>
        <Route index element={<CartaCliente />} />
      </Route>

      {/* Internas: requieren sesión y se muestran dentro del layout */}
      <Route
        element={
          <RutaProtegida>
            <Layout />
          </RutaProtegida>
        }
      >
        {PAGINAS.filter((pagina) => !pagina.publica).map((pagina) => (
          <Route
            key={pagina.ruta}
            path={pagina.ruta}
            element={
              <RutaProtegida roles={pagina.roles}>
                {COMPONENTES[pagina.ruta] ?? <Proximamente titulo={pagina.texto} icono={pagina.icono} />}
              </RutaProtegida>
            }
          />
        ))}
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
