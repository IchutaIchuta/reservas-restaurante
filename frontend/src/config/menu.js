import {
  Armchair,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  ChartColumn,
  ClipboardList,
  House,
  Phone,
  Settings,
  ShieldCheck,
  Users,
  UtensilsCrossed,
} from 'lucide-react'

export const NOMBRES_ROL = {
  ADMIN: 'Administrador',
  RECEPCION: 'Recepción',
  CLIENTE: 'Cliente',
}

// Todas las páginas internas. El menú y la protección de rutas salen de esta lista.
//  - roles: quién puede entrar a la URL
//  - menu:  quién la ve en su menú (si no se indica, los mismos de "roles")
//  - publica: también se puede abrir sin sesión (App.jsx la monta aparte)
// El ADMIN puede entrar a todo lo de Recepción (CLAUDE.md, sección 4),
// pero en su menú ve sus propias opciones.
export const PAGINAS = [
  { ruta: '/inicio', texto: 'Inicio', icono: House, roles: ['CLIENTE', 'RECEPCION', 'ADMIN'] },

  // CLIENTE
  { ruta: '/carta', texto: 'Carta', icono: BookOpen, roles: ['CLIENTE'], publica: true },
  { ruta: '/reservas/nueva', texto: 'Nueva reserva', icono: CalendarPlus, roles: ['CLIENTE'] },
  { ruta: '/mis-reservas', texto: 'Mis reservas', icono: CalendarDays, roles: ['CLIENTE'] },

  // RECEPCION (y ADMIN)
  { ruta: '/reservas-del-dia', texto: 'Reservas del día', icono: ClipboardList, roles: ['RECEPCION', 'ADMIN'], menu: ['RECEPCION'] },
  { ruta: '/reservas/telefonica', texto: 'Nueva reserva telefónica', icono: Phone, roles: ['RECEPCION', 'ADMIN'], menu: ['RECEPCION'] },
  { ruta: '/carta/disponibilidad', texto: 'Carta (disponibilidad)', icono: UtensilsCrossed, roles: ['RECEPCION', 'ADMIN'], menu: ['RECEPCION'] },

  // ADMIN
  { ruta: '/reservas', texto: 'Reservas', icono: ClipboardList, roles: ['ADMIN'] },
  { ruta: '/mesas', texto: 'Mesas', icono: Armchair, roles: ['ADMIN'] },
  { ruta: '/carta/gestion', texto: 'Carta', icono: UtensilsCrossed, roles: ['ADMIN'] },
  { ruta: '/usuarios', texto: 'Usuarios', icono: Users, roles: ['ADMIN'] },
  { ruta: '/log-accesos', texto: 'Log de accesos', icono: ShieldCheck, roles: ['ADMIN'] },
  { ruta: '/reportes', texto: 'Reportes', icono: ChartColumn, roles: ['ADMIN'] },
  { ruta: '/configuracion', texto: 'Configuración', icono: Settings, roles: ['ADMIN'] },
]

// Páginas que aparecen en el menú de un rol
export function paginasDelMenu(rol) {
  return PAGINAS.filter((pagina) => (pagina.menu ?? pagina.roles).includes(rol))
}
