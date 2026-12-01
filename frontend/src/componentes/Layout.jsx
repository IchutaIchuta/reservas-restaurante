import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../contexto/AuthContext.jsx'
import { useConfiguracion } from '../contexto/ConfiguracionContext.jsx'
import { NOMBRES_ROL, paginasDelMenu } from '../config/menu.js'
import ModalConfirmar from './ModalConfirmar.jsx'

// Estructura de las páginas internas:
//  - PC: menú lateral fijo a la izquierda
//  - Celular: barra superior con botón de menú que abre el panel lateral
export default function Layout() {
  const { usuario, cerrarSesion } = useAuth()
  const { configuracion } = useConfiguracion()
  const navigate = useNavigate()
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [confirmarSalida, setConfirmarSalida] = useState(false)

  async function salir() {
    await cerrarSesion()
    navigate('/login')
  }

  return (
    <div className="min-h-screen md:flex">
      {/* Barra superior (solo celular) */}
      <header className="md:hidden sticky top-0 z-30 flex items-center gap-3 border-b border-borde bg-white px-4 py-3">
        <button
          onClick={() => setMenuAbierto(true)}
          className="rounded-md p-1 text-texto-suave hover:bg-slate-100"
          aria-label="Abrir menú"
        >
          <Menu size={20} />
        </button>
        <span className="font-semibold truncate">{configuracion.nombreRestaurante}</span>
      </header>

      {/* Fondo detrás del menú abierto (solo celular) */}
      {menuAbierto && (
        <div className="md:hidden fixed inset-0 z-40 bg-slate-900/40" onClick={() => setMenuAbierto(false)} />
      )}

      {/* Menú lateral */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-borde bg-white
          transition-transform duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0
          ${menuAbierto ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-borde px-5 py-4">
          <span className="font-semibold leading-tight">{configuracion.nombreRestaurante}</span>
          <button
            onClick={() => setMenuAbierto(false)}
            className="md:hidden rounded-md p-1 text-texto-suave hover:bg-slate-100"
            aria-label="Cerrar menú"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {paginasDelMenu(usuario.rol).map(({ ruta, texto, icono: Icono }) => (
            <NavLink
              key={ruta}
              to={ruta}
              end
              onClick={() => setMenuAbierto(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-acento-suave font-medium text-acento'
                    : 'text-texto-suave hover:bg-slate-50 hover:text-texto'
                }`
              }
            >
              <Icono size={18} strokeWidth={1.75} />
              {texto}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-borde p-4">
          <p className="text-sm font-medium truncate">{usuario.nombreCompleto}</p>
          <p className="text-xs text-texto-suave mb-3">{NOMBRES_ROL[usuario.rol]}</p>
          <button onClick={() => setConfirmarSalida(true)} className="boton-secundario w-full">
            <LogOut size={18} strokeWidth={1.75} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Contenido de la página actual */}
      <main className="flex-1 min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <Outlet />
      </main>

      <ModalConfirmar
        abierto={confirmarSalida}
        titulo="Cerrar sesión"
        mensaje="¿Seguro que quieres cerrar sesión?"
        textoConfirmar="Cerrar sesión"
        onConfirmar={salir}
        onCancelar={() => setConfirmarSalida(false)}
      />
    </div>
  )
}
