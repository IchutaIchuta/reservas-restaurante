import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, MoreThanOrEqual, Not, Repository } from 'typeorm';
import { Reserva } from './reserva.entity.js';
import { EstadoReserva, ESTADOS_VIGENTES } from './reserva.enums.js';
import { Mesa } from '../mesas/mesa.entity.js';
import { ConfiguracionService } from '../configuracion/configuracion.service.js';
import {
  aHora,
  aMinutos,
  ahora,
  diasEntre,
  esFechaValida,
  fechaHoy,
  sumarDias,
} from '../comun/zona-horaria.js';

type Configuracion = Awaited<ReturnType<ConfiguracionService['obtener']>>;

// Por qué un horario no se puede reservar
export type MotivoNoDisponible = 'PASADO' | 'FUERA_DE_HORARIO' | 'SIN_MESAS';

export interface DatosNuevaReserva {
  fecha: string;
  horaInicio: string;
  personas: number;
  clienteId?: number | null; // si viene, se aplica "una reserva por día" por cliente
  celular?: string | null; // reservas telefónicas: "una reserva por día" por celular
  excluirReservaId?: number; // para validar una reserva que ya existe (6B)
}

// Intervalo entre los horarios que se ofrecen en la grilla
const INTERVALO_MIN = 30;

// "2026-12-05" → "05/12/2026"
export function fechaLegible(fecha: string) {
  const [a, m, d] = fecha.split('-');
  return `${d}/${m}/${a}`;
}

// 120 → "2 horas", 90 → "90 minutos"
export function duracionLegible(minutos: number) {
  if (minutos % 60 === 0) {
    const horas = minutos / 60;
    return horas === 1 ? '1 hora' : `${horas} horas`;
  }
  return `${minutos} minutos`;
}

// Reglas de negocio de las reservas (CLAUDE.md, sección 5).
// Las usa el cliente al reservar y las usará Recepción (confirmar, reserva telefónica).
@Injectable()
export class ReglasReservaService {
  constructor(
    private readonly configuracionService: ConfiguracionService,
    @InjectRepository(Mesa) private readonly mesasRepo: Repository<Mesa>,
    @InjectRepository(Reserva) private readonly reservasRepo: Repository<Reserva>,
  ) {}

  obtenerConfiguracion() {
    return this.configuracionService.obtener();
  }

  // Valida todo lo necesario para crear una reserva. Lanza 400 con el motivo si algo falla.
  async validarNuevaReserva(datos: DatosNuevaReserva) {
    const config = await this.obtenerConfiguracion();
    this.verificarFecha(datos.fecha, config);

    const inicio = aMinutos(datos.horaInicio);
    const fin = inicio + config.duracionTurnoMin;
    const problema = this.problemaDeHorario(datos.fecha, inicio, config);
    if (problema) throw new BadRequestException(problema.mensaje);

    await this.verificarPersonas(datos.personas);
    if (datos.clienteId) {
      await this.verificarUnaPorDia(datos.clienteId, datos.fecha, datos.excluirReservaId);
    }
    if (datos.celular) {
      await this.verificarUnaPorDiaCelular(datos.celular, datos.fecha, datos.excluirReservaId);
    }

    const libres = await this.mesasLibres(datos.fecha, inicio, fin, datos.personas, datos.excluirReservaId);
    if (libres.length === 0) {
      throw new BadRequestException(
        `No quedan mesas libres para ${datos.personas} ${datos.personas === 1 ? 'persona' : 'personas'} ` +
          `el ${fechaLegible(datos.fecha)} a las ${datos.horaInicio}. Prueba con otro horario.`,
      );
    }
    return { horaFin: aHora(fin), config };
  }

  // Fecha entre hoy y hoy + dias_maximos_reserva
  verificarFecha(fecha: string, config: Configuracion) {
    if (!esFechaValida(fecha)) throw new BadRequestException('La fecha no existe');
    const hoy = fechaHoy();
    if (fecha < hoy) throw new BadRequestException('No se puede reservar en una fecha pasada');
    if (diasEntre(hoy, fecha) > config.diasMaximosReserva) {
      throw new BadRequestException(
        `Solo se puede reservar hasta ${config.diasMaximosReserva} días adelante ` +
          `(como máximo el ${fechaLegible(sumarDias(hoy, config.diasMaximosReserva))})`,
      );
    }
  }

  // Horario de atención y anticipación mínima. Devuelve null si la hora está bien.
  problemaDeHorario(
    fecha: string,
    inicio: number,
    config: Configuracion,
  ): { motivo: MotivoNoDisponible; mensaje: string } | null {
    const apertura = aMinutos(config.horaApertura);
    const cierre = aMinutos(config.horaCierre);

    if (inicio < apertura) {
      return { motivo: 'FUERA_DE_HORARIO', mensaje: `El restaurante abre a las ${config.horaApertura}` };
    }
    if (inicio + config.duracionTurnoMin > cierre) {
      return {
        motivo: 'FUERA_DE_HORARIO',
        mensaje:
          `El turno dura ${duracionLegible(config.duracionTurnoMin)} y debe terminar antes del cierre ` +
          `(${config.horaCierre}). La última hora para reservar es ${aHora(cierre - config.duracionTurnoMin)}.`,
      };
    }

    const actual = ahora();
    if (fecha === actual.fecha) {
      if (inicio <= actual.minutos) return { motivo: 'PASADO', mensaje: 'Esa hora ya pasó' };
      const limite = actual.minutos + config.anticipacionMinimaMin;
      if (inicio < limite) {
        return {
          motivo: 'PASADO',
          mensaje:
            `Para hoy se reserva con al menos ${duracionLegible(config.anticipacionMinimaMin)} de anticipación ` +
            `(desde las ${aHora(Math.min(limite, 1439))})`,
        };
      }
    }
    return null;
  }

  // Personas entre 1 y la capacidad de la mesa activa más grande
  async verificarPersonas(personas: number) {
    const maxima = await this.capacidadMaxima();
    if (maxima === 0) throw new BadRequestException('Por ahora no hay mesas disponibles para reservar');
    if (personas > maxima) {
      throw new BadRequestException(
        `La mesa más grande es para ${maxima} personas. Para grupos más grandes, comunícate con el restaurante.`,
      );
    }
  }

  async capacidadMaxima(): Promise<number> {
    const fila = await this.mesasRepo
      .createQueryBuilder('m')
      .select('COALESCE(MAX(m.capacidad), 0)', 'maxima')
      .where('m.activo = true')
      .getRawOne<{ maxima: number }>();
    return Number(fila?.maxima ?? 0);
  }

  // Un cliente no puede tener más de una reserva PENDIENTE o CONFIRMADA el mismo día
  async verificarUnaPorDia(clienteId: number, fecha: string, excluirReservaId?: number) {
    const existente = await this.reservaVigenteDelDia(clienteId, fecha, excluirReservaId);
    if (existente) {
      throw new BadRequestException(
        `Ya tienes una reserva para el ${fechaLegible(fecha)} (${existente.codigo}, a las ` +
          `${existente.horaInicio.slice(0, 5)}). Solo se permite una reserva por día.`,
      );
    }
  }

  // Reservas telefónicas: la misma regla, pero identificando a la persona por su celular
  async verificarUnaPorDiaCelular(celular: string, fecha: string, excluirReservaId?: number) {
    const existente = await this.reservasRepo.findOne({
      where: {
        celularContacto: celular,
        fecha,
        estado: In(ESTADOS_VIGENTES),
        ...(excluirReservaId ? { id: Not(excluirReservaId) } : {}),
      },
    });
    if (existente) {
      throw new BadRequestException(
        `El celular ${celular} ya tiene una reserva para el ${fechaLegible(fecha)} (${existente.codigo}, ` +
          `a nombre de ${existente.nombreContacto}, a las ${existente.horaInicio.slice(0, 5)}). Solo se permite una por día.`,
      );
    }
  }

  reservaVigenteDelDia(clienteId: number, fecha: string, excluirReservaId?: number) {
    return this.reservasRepo.findOne({
      where: {
        clienteId,
        fecha,
        estado: In(ESTADOS_VIGENTES),
        ...(excluirReservaId ? { id: Not(excluirReservaId) } : {}),
      },
    });
  }

  // Mesas activas con capacidad suficiente que no tienen una reserva CONFIRMADA que se cruce.
  // Ordenadas de menor a mayor capacidad (la primera es la más ajustada al grupo).
  async mesasLibres(fecha: string, inicio: number, fin: number, personas: number, excluirReservaId?: number) {
    const [mesas, confirmadas] = await Promise.all([
      this.mesasCandidatas(personas),
      this.confirmadasDelDia(fecha, excluirReservaId),
    ]);
    return mesas.filter((mesa) => this.mesaLibre(mesa.id, inicio, fin, confirmadas));
  }

  // Todas las mesas activas con su estado para un horario (Recepción elige mesa):
  //  - libre:        capacidad suficiente y sin reservas CONFIRMADAS que se crucen
  //  - ocupada:      tiene una CONFIRMADA que se cruza (detalle "19:00–21:00, RES-000012")
  //  - insuficiente: capacidad menor a las personas
  async estadoMesas(fecha: string, horaInicio: string, personas: number, excluirReservaId?: number) {
    const config = await this.obtenerConfiguracion();
    const inicio = aMinutos(horaInicio);
    const fin = inicio + config.duracionTurnoMin;
    const [mesas, confirmadas] = await Promise.all([
      this.mesasRepo.find({ where: { activo: true }, order: { ubicacion: 'ASC', numero: 'ASC' } }),
      this.confirmadasDelDia(fecha, excluirReservaId),
    ]);

    return mesas.map((mesa) => {
      const base = { id: mesa.id, numero: mesa.numero, capacidad: mesa.capacidad, ubicacion: mesa.ubicacion };
      if (mesa.capacidad < personas) {
        return { ...base, estado: 'insuficiente' as const, detalle: `Capacidad ${mesa.capacidad}` };
      }
      const choque = confirmadas.find(
        (r) => r.mesaId === mesa.id && aMinutos(r.horaInicio) < fin && aMinutos(r.horaFin) > inicio,
      );
      if (choque) {
        return {
          ...base,
          estado: 'ocupada' as const,
          detalle: `${choque.horaInicio.slice(0, 5)}–${choque.horaFin.slice(0, 5)}, ${choque.codigo}`,
        };
      }
      return { ...base, estado: 'libre' as const, detalle: null };
    });
  }

  // Horarios del día cada 30 min (desde la apertura) con disponible true/false y el motivo
  async horarios(fecha: string, personas: number, clienteId?: number) {
    const config = await this.obtenerConfiguracion();
    this.verificarFecha(fecha, config);
    await this.verificarPersonas(personas);

    const [mesas, confirmadas] = await Promise.all([
      this.mesasCandidatas(personas),
      this.confirmadasDelDia(fecha),
    ]);

    const apertura = aMinutos(config.horaApertura);
    const cierre = aMinutos(config.horaCierre);
    const horarios: {
      hora: string;
      horaFin: string;
      disponible: boolean;
      motivo: MotivoNoDisponible | null;
      mensaje: string | null;
    }[] = [];

    for (let inicio = apertura; inicio < cierre; inicio += INTERVALO_MIN) {
      const fin = inicio + config.duracionTurnoMin;
      const base = { hora: aHora(inicio), horaFin: aHora(Math.min(fin, 1439)) };
      const problema = this.problemaDeHorario(fecha, inicio, config);
      if (problema) {
        horarios.push({ ...base, disponible: false, ...problema });
        continue;
      }
      const hayMesa = mesas.some((mesa) => this.mesaLibre(mesa.id, inicio, fin, confirmadas));
      horarios.push(
        hayMesa
          ? { ...base, disponible: true, motivo: null, mensaje: null }
          : {
              ...base,
              disponible: false,
              motivo: 'SIN_MESAS',
              mensaje: `No quedan mesas libres para ${personas} ${personas === 1 ? 'persona' : 'personas'} a esa hora`,
            },
      );
    }

    // Aviso si el cliente ya tiene una reserva ese día (no podrá crear otra)
    let aviso: string | null = null;
    if (clienteId) {
      const existente = await this.reservaVigenteDelDia(clienteId, fecha);
      if (existente) {
        aviso =
          `Ya tienes una reserva para este día (${existente.codigo}, a las ${existente.horaInicio.slice(0, 5)}). ` +
          'Solo se permite una reserva por día.';
      }
    }

    return { fecha, personas, duracionTurnoMin: config.duracionTurnoMin, aviso, horarios };
  }

  // Datos para armar el formulario del cliente (calendario y límite de personas)
  async parametros() {
    const config = await this.obtenerConfiguracion();
    const hoy = fechaHoy();
    return {
      hoy,
      fechaMaxima: sumarDias(hoy, config.diasMaximosReserva),
      diasMaximosReserva: config.diasMaximosReserva,
      personasMaximas: await this.capacidadMaxima(),
      horaApertura: config.horaApertura,
      horaCierre: config.horaCierre,
      duracionTurnoMin: config.duracionTurnoMin,
      anticipacionMinimaMin: config.anticipacionMinimaMin,
      anticipacionCancelacionMin: config.anticipacionCancelacionMin,
    };
  }

  // ---------- Auxiliares ----------

  private mesasCandidatas(personas: number) {
    return this.mesasRepo.find({
      where: { activo: true, capacidad: MoreThanOrEqual(personas) },
      order: { capacidad: 'ASC', numero: 'ASC' },
    });
  }

  private confirmadasDelDia(fecha: string, excluirReservaId?: number) {
    return this.reservasRepo.find({
      where: {
        fecha,
        estado: EstadoReserva.CONFIRMADA,
        ...(excluirReservaId ? { id: Not(excluirReservaId) } : {}),
      },
    });
  }

  // Dos turnos se cruzan si uno empieza antes de que termine el otro
  private mesaLibre(mesaId: number, inicio: number, fin: number, confirmadas: Reserva[]) {
    return !confirmadas.some(
      (r) => r.mesaId === mesaId && aMinutos(r.horaInicio) < fin && aMinutos(r.horaFin) > inicio,
    );
  }
}
