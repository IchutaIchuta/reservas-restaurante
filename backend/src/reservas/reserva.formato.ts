import { Reserva } from './reserva.entity.js';
import { EstadoReserva, ESTADOS_VIGENTES } from './reserva.enums.js';
import { duracionLegible } from './reglas-reserva.service.js';
import { aHora, aMinutos, ahora, minutosHasta } from '../comun/zona-horaria.js';

// Parámetros de la configuración que se usan para calcular qué acciones están permitidas
export interface ParametrosAcciones {
  anticipacionCancelacionMin: number;
  toleranciaMin: number;
}

// Minutos antes de la hora reservada desde los que se puede marcar "Asistió"
export const MINUTOS_ANTES_ASISTIO = 30;

export const TEXTO_ESTADO: Record<EstadoReserva, string> = {
  PENDIENTE: 'pendiente',
  CONFIRMADA: 'confirmada',
  RECHAZADA: 'rechazada',
  CANCELADA: 'cancelada',
  ASISTIO: 'con asistencia registrada',
  NO_ASISTIO: 'marcada como no asistida',
};

// "RES-000123"
export function generarCodigo(id: number) {
  return `RES-${String(id).padStart(6, '0')}`;
}

// ---------- Cliente: cancelar ----------

// null = se puede cancelar; si no, el motivo
export function motivoNoCancelable(reserva: Reserva, anticipacionMin: number): string | null {
  if (!ESTADOS_VIGENTES.includes(reserva.estado)) {
    return `No se puede cancelar: la reserva está ${TEXTO_ESTADO[reserva.estado]}`;
  }
  if (minutosHasta(reserva.fecha, reserva.horaInicio) < anticipacionMin) {
    const limite = aMinutos(reserva.horaInicio) - anticipacionMin;
    const cuando = limite >= 0 ? ` (el plazo venció a las ${aHora(limite)})` : '';
    return (
      `Solo se puede cancelar hasta ${duracionLegible(anticipacionMin)} antes de la hora reservada${cuando}. ` +
      'Si no puedes asistir, comunícate con el restaurante.'
    );
  }
  return null;
}

// ---------- Recepción: asistencia y cambio de mesa ----------

// null = se puede marcar; si no, el motivo
export function motivoNoAsistencia(reserva: Reserva, asistio: boolean, toleranciaMin: number): string | null {
  if (reserva.estado !== EstadoReserva.CONFIRMADA) {
    return `Solo se registra la asistencia de reservas confirmadas (esta está ${TEXTO_ESTADO[reserva.estado]})`;
  }
  const actual = ahora();
  if (reserva.fecha !== actual.fecha) {
    return 'La asistencia solo se registra el mismo día de la reserva';
  }
  const inicio = aMinutos(reserva.horaInicio);
  if (asistio && actual.minutos < inicio - MINUTOS_ANTES_ASISTIO) {
    return `"Asistió" se puede marcar desde las ${aHora(inicio - MINUTOS_ANTES_ASISTIO)} (${MINUTOS_ANTES_ASISTIO} min antes de la hora reservada)`;
  }
  if (!asistio && actual.minutos < inicio + toleranciaMin) {
    return (
      `"No asistió" se puede marcar desde las ${aHora(Math.min(inicio + toleranciaMin, 1439))}: ` +
      `hora reservada (${reserva.horaInicio.slice(0, 5)}) + ${toleranciaMin} min de tolerancia`
    );
  }
  return null;
}

export function motivoNoCambiarMesa(reserva: Reserva): string | null {
  if (reserva.estado !== EstadoReserva.CONFIRMADA) {
    return `Solo se cambia la mesa de reservas confirmadas (esta está ${TEXTO_ESTADO[reserva.estado]})`;
  }
  if (minutosHasta(reserva.fecha, reserva.horaInicio) <= 0) {
    return 'La reserva ya empezó; no se puede cambiar de mesa';
  }
  return null;
}

// ---------- Respuesta ----------

// Datos de la reserva para el frontend: horas "HH:MM", mesa y usuario resumidos,
// y qué acciones están permitidas ahora (con el motivo si no lo están)
export function formatearReserva(reserva: Reserva, parametros: ParametrosAcciones) {
  const motivoCancelar = motivoNoCancelable(reserva, parametros.anticipacionCancelacionMin);
  const motivoAsistio = motivoNoAsistencia(reserva, true, parametros.toleranciaMin);
  const motivoNoAsistio = motivoNoAsistencia(reserva, false, parametros.toleranciaMin);
  const motivoCambio = motivoNoCambiarMesa(reserva);

  return {
    id: reserva.id,
    codigo: reserva.codigo,
    fecha: reserva.fecha,
    horaInicio: reserva.horaInicio.slice(0, 5),
    horaFin: reserva.horaFin.slice(0, 5),
    personas: reserva.personas,
    observacion: reserva.observacion,
    estado: reserva.estado,
    origen: reserva.origen,
    motivoRechazo: reserva.motivoRechazo,
    nombreContacto: reserva.nombreContacto,
    celularContacto: reserva.celularContacto,
    mesa: reserva.mesa
      ? { id: reserva.mesa.id, numero: reserva.mesa.numero, ubicacion: reserva.mesa.ubicacion }
      : null,
    registradoPor: reserva.registradoPor
      ? { id: reserva.registradoPor.id, nombreCompleto: reserva.registradoPor.nombreCompleto }
      : null,
    // Cliente
    puedeCancelar: motivoCancelar === null,
    motivoNoCancelar: motivoCancelar,
    // Recepción
    puedeMarcarAsistio: motivoAsistio === null,
    motivoNoMarcarAsistio: motivoAsistio,
    puedeMarcarNoAsistio: motivoNoAsistio === null,
    motivoNoMarcarNoAsistio: motivoNoAsistio,
    puedeCambiarMesa: motivoCambio === null,
    motivoNoCambiarMesa: motivoCambio,
    creadoEn: reserva.creadoEn,
  };
}
