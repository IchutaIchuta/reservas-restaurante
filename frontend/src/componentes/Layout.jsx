import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexto/AuthContext.jsx'
import { NOMBRE_RESTAURANTE, NOMBRES_ROL, paginasDelRol } from '../config/menu.js'
import ModalConfirmar from './ModalConfirmar.jsx'

// Estructura de las páginas internas:
//  - PC: menú lateral fijo a la izquierda
//  - Celular: barra superior con botón hamburguesa que abre el menú
export default function Layout() {
  const { usuario, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [confirmarSalida, setConfirmarSalida] = useState(false)

  async function salir() {
    await cerrarSesion()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gray-100 md:flex">
      {/* Barra superior (solo celular) */}
      <header className="md:hidden sticky top-0 z-30 flex items-center gap-3 bg-gray-900 px-4 py-3 text-white">
        <button
          onClick={() => setMenuAbierto(true)}
          className="text-2xl leading-none"
          aria-label="Abrir menú"
        >
          ☰
        </button>
        <span className="font-semibold">{NOMBRE_RESTAURANTE}</span>
      </header>

      {/* Fondo oscuro detrás del menú (solo celular) */}
      {menuAbierto && (
        <div className="md:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setMenuAbierto(false)} />
      )}

      {/* Menú lateral */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-gray-900 text-gray-100 flex flex-col
          transition-transform duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0
          ${menuAbierto ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-gray-800">
          <span className="text-lg font-bold text-orange-400">{NOMBRE_RESTAURANTE}</span>
          <button
            onClick={() => setMenuAbierto(false)}
            className="md:hidden text-2xl leading-none text-gray-400"
            aria-label="Cerrar menú"
          >
            ×
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {paginasDelRol(usuario.rol).map((pagina) => (
            <NavLink
              key={pagina.ruta}
              to={pagina.ruta}
              end
              onClick={() => setMenuAbierto(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                  isActive ? 'bg-orange-600 text-white' : 'text-gray-300 hover:bg-gray-800'
                }`
              }
            >
              <span className="w-5 text-center">{pagina.icono}</span>
              {pagina.texto}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-gray-800 p-4">
          <p className="font-medium truncate">{usuario.nombreCompleto}</p>
          <p className="text-xs text-gray-400 mb-3">{NOMBRES_ROL[usuario.rol]}</p>
          <button
            onClick={() => setConfirmarSalida(true)}
            className="w-full rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-200 hover:bg-gray-800"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Contenido de la página actual */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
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
