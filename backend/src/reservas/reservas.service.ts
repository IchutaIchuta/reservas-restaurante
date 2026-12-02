import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { Reserva } from './reserva.entity.js';
import { EstadoReserva, ESTADOS_VIGENTES, OrigenReserva } from './reserva.enums.js';
import { ReglasReservaService, duracionLegible } from './reglas-reserva.service.js';
import { Usuario } from '../usuarios/usuario.entity.js';
import { aHora, aMinutos, fechaHoy, minutosHasta } from '../comun/zona-horaria.js';
import { CrearReservaDto } from './dto/crear-reserva.dto.js';

const TEXTO_ESTADO: Record<EstadoReserva, string> = {
  PENDIENTE: 'pendiente',
  CONFIRMADA: 'confirmada',
  RECHAZADA: 'rechazada',
  CANCELADA: 'cancelada',
  ASISTIO: 'con asistencia registrada',
  NO_ASISTIO: 'marcada como no asistida',
};

// "RES-000123"
function generarCodigo(id: number) {
  return `RES-${String(id).padStart(6, '0')}`;
}

@Injectable()
export class ReservasService {
  constructor(
    @InjectRepository(Reserva) private readonly repo: Repository<Reserva>,
    @InjectRepository(Usuario) private readonly usuariosRepo: Repository<Usuario>,
    private readonly reglas: ReglasReservaService,
  ) {}

  // ================= Cliente =================

  // Crea la reserva ONLINE en PENDIENTE con el nombre y celular del cliente
  async crear(dto: CrearReservaDto, clienteId: number) {
    const cliente = await this.usuariosRepo.findOneBy({ id: clienteId });
    if (!cliente) throw new NotFoundException('El usuario no existe');

    const { horaFin } = await this.reglas.validarNuevaReserva({
      fecha: dto.fecha,
      horaInicio: dto.horaInicio,
      personas: dto.personas,
      clienteId,
    });

    const reserva = await this.repo.save(
      this.repo.create({
        clienteId,
        nombreContacto: cliente.nombreCompleto,
        celularContacto: cliente.celular,
        fecha: dto.fecha,
        horaInicio: dto.horaInicio,
        horaFin,
        personas: dto.personas,
        observacion: dto.observacion ?? null,
        estado: EstadoReserva.PENDIENTE,
        origen: OrigenReserva.ONLINE,
      }),
    );
    // El código sale del id, que recién existe después de guardar
    await this.repo.update(reserva.id, { codigo: generarCodigo(reserva.id) });
    return this.obtenerFormateada(reserva.id);
  }

  // próximas = PENDIENTE y CONFIRMADA desde hoy; historial = el resto
  async mias(clienteId: number, tipo: 'proximas' | 'historial' = 'proximas') {
    const hoy = fechaHoy();
    const consulta = this.repo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.mesa', 'm')
      .where('r.clienteId = :clienteId', { clienteId });

    if (tipo === 'proximas') {
      consulta
        .andWhere('r.estado IN (:...vigentes)', { vigentes: ESTADOS_VIGENTES })
        .andWhere('r.fecha >= :hoy', { hoy })
        .orderBy('r.fecha', 'ASC')
        .addOrderBy('r.horaInicio', 'ASC');
    } else {
      consulta
        .andWhere(
          new Brackets((o) =>
            o.where('r.estado NOT IN (:...vigentes)', { vigentes: ESTADOS_VIGENTES }).orWhere('r.fecha < :hoy', { hoy }),
          ),
        )
        .orderBy('r.fecha', 'DESC')
        .addOrderBy('r.horaInicio', 'DESC');
    }

    const [reservas, config] = await Promise.all([consulta.getMany(), this.reglas.obtenerConfiguracion()]);
    return reservas.map((r) => this.formatear(r, config.anticipacionCancelacionMin));
  }

  // Solo el dueño, solo PENDIENTE/CONFIRMADA y hasta anticipacion_cancelacion_min antes
  async cancelar(id: number, clienteId: number) {
    const reserva = await this.repo.findOneBy({ id });
    if (!reserva) throw new NotFoundException('La reserva no existe');
    if (reserva.clienteId !== clienteId) {
      throw new ForbiddenException('Solo puedes cancelar tus propias reservas');
    }

    const config = await this.reglas.obtenerConfiguracion();
    const motivo = this.motivoNoCancelable(reserva, config.anticipacionCancelacionMin);
    if (motivo) throw new BadRequestException(motivo);

    await this.repo.update(id, { estado: EstadoReserva.CANCELADA });
    return { mensaje: `Reserva ${reserva.codigo} cancelada`, reserva: await this.obtenerFormateada(id) };
  }

  // ================= Auxiliares =================

  // null = se puede cancelar; si no, el motivo para mostrar al cliente
  private motivoNoCancelable(reserva: Reserva, anticipacionMin: number): string | null {
    if (!ESTADOS_VIGENTES.includes(reserva.estado)) {
      return `No se puede cancelar: la reserva está ${TEXTO_ESTADO[reserva.estado]}`;
    }
    const faltan = minutosHasta(reserva.fecha, reserva.horaInicio);
    if (faltan < anticipacionMin) {
      const limite = aMinutos(reserva.horaInicio) - anticipacionMin;
      const cuando = limite >= 0 ? ` (el plazo venció a las ${aHora(limite)})` : '';
      return (
        `Solo se puede cancelar hasta ${duracionLegible(anticipacionMin)} antes de la hora reservada${cuando}. ` +
        'Si no puedes asistir, comunícate con el restaurante.'
      );
    }
    return null;
  }

  private async obtenerFormateada(id: number) {
    const [reserva, config] = await Promise.all([
      this.repo.findOne({ where: { id }, relations: { mesa: true } }),
      this.reglas.obtenerConfiguracion(),
    ]);
    if (!reserva) throw new NotFoundException('La reserva no existe');
    return this.formatear(reserva, config.anticipacionCancelacionMin);
  }

  // Respuesta para el cliente: horas "HH:MM", mesa resumida y si puede cancelar (con el motivo)
  private formatear(reserva: Reserva, anticipacionCancelacionMin: number) {
    const motivo = this.motivoNoCancelable(reserva, anticipacionCancelacionMin);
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
      puedeCancelar: motivo === null,
      motivoNoCancelar: motivo,
      creadoEn: reserva.creadoEn,
    };
  }
}
