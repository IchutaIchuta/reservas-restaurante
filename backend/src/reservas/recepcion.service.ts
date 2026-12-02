import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { Reserva } from './reserva.entity.js';
import { EstadoReserva, ESTADOS_VIGENTES, OrigenReserva } from './reserva.enums.js';
import { Mesa } from '../mesas/mesa.entity.js';
import { ReglasReservaService } from './reglas-reserva.service.js';
import {
  TEXTO_ESTADO,
  formatearReserva,
  generarCodigo,
  motivoNoAsistencia,
  motivoNoCambiarMesa,
} from './reserva.formato.js';
import { ahora, esFechaValida, fechaHoy, minutosHasta } from '../comun/zona-horaria.js';
import { ListarReservasDto, ReservaTelefonicaDto } from './dto/recepcion.dto.js';

// Datos mínimos para comprobar que una mesa sirve para un horario
interface DatosMesa {
  mesaId: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  personas: number;
  excluirReservaId?: number;
}

// Acciones de Recepción (y ADMIN) sobre las reservas
@Injectable()
export class RecepcionService {
  constructor(
    @InjectRepository(Reserva) private readonly repo: Repository<Reserva>,
    private readonly reglas: ReglasReservaService,
  ) {}

  // ================= Consultas =================

  // Reservas de un día con filtros, ordenadas por hora
  async listar(filtros: ListarReservasDto) {
    const fecha = this.fechaOHoy(filtros.fecha);
    const consulta = this.repo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.mesa', 'm')
      .leftJoinAndSelect('r.registradoPor', 'u')
      .where('r.fecha = :fecha', { fecha })
      .orderBy('r.horaInicio', 'ASC')
      .addOrderBy('r.id', 'ASC');

    if (filtros.estado) consulta.andWhere('r.estado = :estado', { estado: filtros.estado });
    if (filtros.origen) consulta.andWhere('r.origen = :origen', { origen: filtros.origen });
    if (filtros.buscar) {
      consulta.andWhere(
        '(r.codigo ILIKE :texto OR r.nombreContacto ILIKE :texto OR r.celularContacto ILIKE :texto)',
        { texto: `%${filtros.buscar}%` },
      );
    }
    if (filtros.soloProximas) {
      consulta.andWhere('r.estado IN (:...vigentes)', { vigentes: ESTADOS_VIGENTES });
      // Si es hoy, solo las que todavía no terminaron
      if (fecha === fechaHoy()) consulta.andWhere('r.horaFin > :ahora', { ahora: ahora().hora });
    }

    const [reservas, config] = await Promise.all([consulta.getMany(), this.reglas.obtenerConfiguracion()]);
    return reservas.map((r) => formatearReserva(r, config));
  }

  // Cantidad de reservas por estado en un día (contadores de la bandeja y del inicio)
  async resumen(fechaPedida?: string) {
    const fecha = this.fechaOHoy(fechaPedida);
    const filas = await this.repo
      .createQueryBuilder('r')
      .select('r.estado', 'estado')
      .addSelect('COUNT(*)', 'total')
      .where('r.fecha = :fecha', { fecha })
      .groupBy('r.estado')
      .getRawMany<{ estado: EstadoReserva; total: string }>();

    const contadores = Object.fromEntries(Object.values(EstadoReserva).map((e) => [e, 0])) as Record<
      EstadoReserva,
      number
    >;
    for (const fila of filas) contadores[fila.estado] = Number(fila.total);
    const total = Object.values(contadores).reduce((suma, n) => suma + n, 0);
    return { fecha, contadores, total };
  }

  // Mesas activas con su estado para el horario de una reserva existente
  async mesasParaReserva(id: number) {
    const reserva = await this.buscar(id);
    const mesas = await this.reglas.estadoMesas(reserva.fecha, reserva.horaInicio, reserva.personas, reserva.id);
    // La mesa que ya tiene (al cambiar de mesa) se marca como actual
    return mesas.map((m) => ({ ...m, actual: m.id === reserva.mesaId }));
  }

  // Mesas para una reserva que todavía no existe (formulario de reserva telefónica)
  mesasParaHorario(fecha: string, horaInicio: string, personas: number) {
    return this.reglas.estadoMesas(fecha, horaInicio, personas);
  }

  // ================= Acciones =================

  // PENDIENTE → CONFIRMADA con la mesa elegida
  async confirmar(id: number, mesaId: number) {
    const config = await this.reglas.obtenerConfiguracion();
    await this.repo.manager.transaction(async (em) => {
      const reserva = await this.bloquearReserva(em, id);
      if (reserva.estado !== EstadoReserva.PENDIENTE) {
        throw new BadRequestException(
          `Solo se confirman reservas pendientes (${reserva.codigo} está ${TEXTO_ESTADO[reserva.estado]})`,
        );
      }
      if (minutosHasta(reserva.fecha, reserva.horaInicio) < -config.toleranciaMin) {
        throw new BadRequestException(
          'La hora de esta reserva ya pasó (incluida la tolerancia). Recházala o registra una nueva.',
        );
      }
      await this.verificarMesaLibre(em, { ...this.datosDe(reserva), mesaId });
      await em.update(Reserva, id, { estado: EstadoReserva.CONFIRMADA, mesaId });
    });
    const reserva = await this.obtener(id);
    return { mensaje: `Reserva ${reserva.codigo} confirmada en la mesa ${reserva.mesa?.numero}`, reserva };
  }

  // Cambia la mesa de una CONFIRMADA que todavía no empezó
  async cambiarMesa(id: number, mesaId: number) {
    await this.repo.manager.transaction(async (em) => {
      const reserva = await this.bloquearReserva(em, id);
      const motivo = motivoNoCambiarMesa(reserva);
      if (motivo) throw new BadRequestException(motivo);
      if (reserva.mesaId === mesaId) throw new BadRequestException('La reserva ya tiene esa mesa');
      await this.verificarMesaLibre(em, { ...this.datosDe(reserva), mesaId });
      await em.update(Reserva, id, { mesaId });
    });
    const reserva = await this.obtener(id);
    return { mensaje: `Reserva ${reserva.codigo} pasó a la mesa ${reserva.mesa?.numero}`, reserva };
  }

  // PENDIENTE → RECHAZADA con motivo
  async rechazar(id: number, motivo: string) {
    const reserva = await this.buscar(id);
    if (reserva.estado !== EstadoReserva.PENDIENTE) {
      throw new BadRequestException(
        `Solo se rechazan reservas pendientes (${reserva.codigo} está ${TEXTO_ESTADO[reserva.estado]})`,
      );
    }
    await this.repo.update(id, { estado: EstadoReserva.RECHAZADA, motivoRechazo: motivo });
    return { mensaje: `Reserva ${reserva.codigo} rechazada`, reserva: await this.obtener(id) };
  }

  // CONFIRMADA → ASISTIO / NO_ASISTIO (mismo día, con los márgenes de hora)
  async asistencia(id: number, asistio: boolean) {
    const [reserva, config] = await Promise.all([this.buscar(id), this.reglas.obtenerConfiguracion()]);
    const motivo = motivoNoAsistencia(reserva, asistio, config.toleranciaMin);
    if (motivo) throw new BadRequestException(motivo);

    await this.repo.update(id, { estado: asistio ? EstadoReserva.ASISTIO : EstadoReserva.NO_ASISTIO });
    return {
      mensaje: `${reserva.codigo}: ${asistio ? 'asistencia registrada' : 'marcada como no asistió'}`,
      reserva: await this.obtener(id),
    };
  }

  // Reserva registrada por teléfono: mismas reglas del cliente, "una por día" por celular.
  // Con mesa → CONFIRMADA; sin mesa → PENDIENTE.
  async telefonica(dto: ReservaTelefonicaDto, registradoPorId: number) {
    const { horaFin } = await this.reglas.validarNuevaReserva({
      fecha: dto.fecha,
      horaInicio: dto.horaInicio,
      personas: dto.personas,
      celular: dto.celular,
    });

    const id = await this.repo.manager.transaction(async (em) => {
      if (dto.mesaId) {
        await this.verificarMesaLibre(em, {
          mesaId: dto.mesaId,
          fecha: dto.fecha,
          horaInicio: dto.horaInicio,
          horaFin,
          personas: dto.personas,
        });
      }
      const reserva = await em.save(
        em.create(Reserva, {
          nombreContacto: dto.nombreContacto,
          celularContacto: dto.celular,
          fecha: dto.fecha,
          horaInicio: dto.horaInicio,
          horaFin,
          personas: dto.personas,
          observacion: dto.observacion ?? null,
          mesaId: dto.mesaId ?? null,
          estado: dto.mesaId ? EstadoReserva.CONFIRMADA : EstadoReserva.PENDIENTE,
          origen: OrigenReserva.TELEFONO,
          registradoPorId,
        }),
      );
      await em.update(Reserva, reserva.id, { codigo: generarCodigo(reserva.id) });
      return reserva.id;
    });

    const reserva = await this.obtener(id);
    const estado = reserva.estado === EstadoReserva.CONFIRMADA ? `confirmada en la mesa ${reserva.mesa?.numero}` : 'pendiente';
    return { mensaje: `Reserva ${reserva.codigo} registrada (${estado})`, reserva };
  }

  // ================= Auxiliares =================

  // Comprueba la mesa DENTRO de la transacción, con la fila de la mesa bloqueada:
  // si dos recepcionistas confirman a la vez con la misma mesa, el segundo espera
  // a que termine el primero y entonces ve el choque.
  private async verificarMesaLibre(em: EntityManager, datos: DatosMesa) {
    const mesa = await em.findOne(Mesa, { where: { id: datos.mesaId }, lock: { mode: 'pessimistic_write' } });
    if (!mesa || !mesa.activo) throw new BadRequestException('La mesa elegida no existe o está desactivada');
    if (mesa.capacidad < datos.personas) {
      throw new BadRequestException(
        `La mesa ${mesa.numero} es para ${mesa.capacidad} personas y la reserva es de ${datos.personas}`,
      );
    }

    const consulta = em
      .createQueryBuilder(Reserva, 'r')
      .where('r.mesaId = :mesaId', { mesaId: mesa.id })
      .andWhere('r.fecha = :fecha', { fecha: datos.fecha })
      .andWhere('r.estado = :confirmada', { confirmada: EstadoReserva.CONFIRMADA })
      // Dos turnos se cruzan si uno empieza antes de que termine el otro
      .andWhere('r.horaInicio < :fin AND r.horaFin > :inicio', {
        inicio: datos.horaInicio,
        fin: datos.horaFin,
      });
    if (datos.excluirReservaId) consulta.andWhere('r.id != :id', { id: datos.excluirReservaId });

    const choque = await consulta.getOne();
    if (choque) {
      throw new ConflictException(
        `La mesa ${mesa.numero} ya está ocupada de ${choque.horaInicio.slice(0, 5)} a ` +
          `${choque.horaFin.slice(0, 5)} (${choque.codigo}). Elige otra mesa.`,
      );
    }
    return mesa;
  }

  private datosDe(reserva: Reserva): Omit<DatosMesa, 'mesaId'> {
    return {
      fecha: reserva.fecha,
      horaInicio: reserva.horaInicio,
      horaFin: reserva.horaFin,
      personas: reserva.personas,
      excluirReservaId: reserva.id,
    };
  }

  private async bloquearReserva(em: EntityManager, id: number) {
    const reserva = await em.findOne(Reserva, { where: { id }, lock: { mode: 'pessimistic_write' } });
    if (!reserva) throw new NotFoundException('La reserva no existe');
    return reserva;
  }

  private async buscar(id: number) {
    const reserva = await this.repo.findOneBy({ id });
    if (!reserva) throw new NotFoundException('La reserva no existe');
    return reserva;
  }

  async obtener(id: number) {
    const [reserva, config] = await Promise.all([
      this.repo.findOne({ where: { id }, relations: { mesa: true, registradoPor: true } }),
      this.reglas.obtenerConfiguracion(),
    ]);
    if (!reserva) throw new NotFoundException('La reserva no existe');
    return formatearReserva(reserva, config);
  }

  private fechaOHoy(fecha?: string) {
    if (!fecha) return fechaHoy();
    if (!esFechaValida(fecha)) throw new BadRequestException('La fecha no existe');
    return fecha;
  }
}
