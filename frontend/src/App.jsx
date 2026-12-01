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

// Páginas que ya existen; las demás muestran "Próximamente"
const COMPONENTES = {
  '/inicio': <Inicio />,
  '/usuarios': <Usuarios />,
  '/configuracion': <Configuracion />,
  '/mesas': <Mesas />,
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

      {/* Internas: requieren sesión y se muestran dentro del layout */}
      <Route
        element={
          <RutaProtegida>
            <Layout />
          </RutaProtegida>
        }
      >
        {PAGINAS.map((pagina) => (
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
