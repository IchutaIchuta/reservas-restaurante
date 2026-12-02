// PENDIENTE → CONFIRMADA → ASISTIO / NO_ASISTIO.
// RECHAZADA la decide Recepción; CANCELADA la decide el cliente.
export enum EstadoReserva {
  PENDIENTE = 'PENDIENTE',
  CONFIRMADA = 'CONFIRMADA',
  RECHAZADA = 'RECHAZADA',
  CANCELADA = 'CANCELADA',
  ASISTIO = 'ASISTIO',
  NO_ASISTIO = 'NO_ASISTIO',
}

// ONLINE = la hizo el cliente; TELEFONO = la registró Recepción
export enum OrigenReserva {
  ONLINE = 'ONLINE',
  TELEFONO = 'TELEFONO',
}

// Estados que "cuentan" como reserva vigente
export const ESTADOS_VIGENTES = [EstadoReserva.PENDIENTE, EstadoReserva.CONFIRMADA];
