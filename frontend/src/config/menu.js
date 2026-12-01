// Nombre que se muestra arriba del menú.
// En el Módulo 3 se leerá de la configuración del restaurante.
export const NOMBRE_RESTAURANTE = 'Reservas Restaurante'

export const NOMBRES_ROL = {
  ADMIN: 'Administrador',
  RECEPCION: 'Recepción',
  CLIENTE: 'Cliente',
}

// Todas las páginas de la app: el menú y la protección de rutas salen de esta lista.
// "roles" indica quién la ve en el menú y quién puede entrar a la URL.
export const PAGINAS = [
  { ruta: '/inicio', texto: 'Inicio', icono: '🏠', roles: ['CLIENTE', 'RECEPCION', 'ADMIN'] },

  // CLIENTE
  { ruta: '/carta', texto: 'Carta', icono: '📖', roles: ['CLIENTE'] },
  { ruta: '/reservas/nueva', texto: 'Nueva reserva', icono: '➕', roles: ['CLIENTE'] },
  { ruta: '/mis-reservas', texto: 'Mis reservas', icono: '📅', roles: ['CLIENTE'] },

  // RECEPCION
  { ruta: '/reservas-del-dia', texto: 'Reservas del día', icono: '📋', roles: ['RECEPCION'] },
  { ruta: '/reservas/telefonica', texto: 'Nueva reserva telefónica', icono: '📞', roles: ['RECEPCION'] },
  { ruta: '/carta/disponibilidad', texto: 'Carta (disponibilidad)', icono: '🍽️', roles: ['RECEPCION'] },

  // ADMIN
  { ruta: '/reservas', texto: 'Reservas', icono: '📋', roles: ['ADMIN'] },
  { ruta: '/mesas', texto: 'Mesas', icono: '🪑', roles: ['ADMIN'] },
  { ruta: '/carta/gestion', texto: 'Carta (categorías y platos)', icono: '🍽️', roles: ['ADMIN'] },
  { ruta: '/usuarios', texto: 'Usuarios', icono: '👥', roles: ['ADMIN'] },
  { ruta: '/log-accesos', texto: 'Log de accesos', icono: '🔐', roles: ['ADMIN'] },
  { ruta: '/reportes', texto: 'Reportes', icono: '📊', roles: ['ADMIN'] },
  { ruta: '/configuracion', texto: 'Configuración', icono: '⚙️', roles: ['ADMIN'] },
]

export function paginasDelRol(rol) {
  return PAGINAS.filter((pagina) => pagina.roles.includes(rol))
}
