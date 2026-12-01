import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './contexto/AuthContext.jsx'
import RutaProtegida from './componentes/RutaProtegida.jsx'
import Inicio from './paginas/Inicio.jsx'
import Login from './paginas/Login.jsx'
import Registro from './paginas/Registro.jsx'
import OlvideContrasena from './paginas/OlvideContrasena.jsx'
import Restablecer from './paginas/Restablecer.jsx'
import Bienvenido from './paginas/Bienvenido.jsx'

export default function App() {
  const { usuario } = useAuth()

  // Si ya hay sesión, las páginas de login/registro llevan a /bienvenido
  const soloSinSesion = (pagina) => (usuario ? <Navigate to="/bienvenido" replace /> : pagina)

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/bienvenido" replace />} />
      <Route path="/estado" element={<Inicio />} />

      <Route path="/login" element={soloSinSesion(<Login />)} />
      <Route path="/registro" element={soloSinSesion(<Registro />)} />
      <Route path="/olvide-contrasena" element={<OlvideContrasena />} />
      <Route path="/restablecer" element={<Restablecer />} />

      <Route
        path="/bienvenido"
        element={
          <RutaProtegida>
            <Bienvenido />
          </RutaProtegida>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
