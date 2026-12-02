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
import { ReglasReservaService } from './reglas-reserva.service.js';
import { formatearReserva, generarCodigo, motivoNoCancelable } from './reserva.formato.js';
import { Usuario } from '../usuarios/usuario.entity.js';
import { ahora, fechaHoy } from '../comun/zona-horaria.js';
import { Rol } from '../usuarios/rol.enum.js';
import { generarComprobantePdf } from './comprobante.pdf.js';
import { CrearReservaDto } from './dto/crear-reserva.dto.js';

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
    return reservas.map((r) => formatearReserva(r, config));
  }

  // Solo el dueño, solo PENDIENTE/CONFIRMADA y hasta anticipacion_cancelacion_min antes
  async cancelar(id: number, clienteId: number) {
    const reserva = await this.repo.findOneBy({ id });
    if (!reserva) throw new NotFoundException('La reserva no existe');
    if (reserva.clienteId !== clienteId) {
      throw new ForbiddenException('Solo puedes cancelar tus propias reservas');
    }

    const config = await this.reglas.obtenerConfiguracion();
    const motivo = motivoNoCancelable(reserva, config.anticipacionCancelacionMin);
    if (motivo) throw new BadRequestException(motivo);

    await this.repo.update(id, { estado: EstadoReserva.CANCELADA });
    return { mensaje: `Reserva ${reserva.codigo} cancelada`, reserva: await this.obtenerFormateada(id) };
  }

  // Comprobante PDF: solo reservas CONFIRMADAS; el CLIENTE solo el de sus reservas
  async comprobante(id: number, usuario: { id: number; rol: Rol }) {
    const [reserva, config] = await Promise.all([
      this.repo.findOne({ where: { id }, relations: { mesa: true } }),
      this.reglas.obtenerConfiguracion(),
    ]);
    if (!reserva) throw new NotFoundException('La reserva no existe');
    if (usuario.rol === Rol.CLIENTE && reserva.clienteId !== usuario.id) {
      throw new ForbiddenException('Esta reserva no es tuya');
    }
    if (reserva.estado !== EstadoReserva.CONFIRMADA) {
      throw new BadRequestException('El comprobante solo está disponible para reservas confirmadas');
    }
    const pdf = await generarComprobantePdf({
      restaurante: config.nombreRestaurante,
      reserva,
      toleranciaMin: config.toleranciaMin,
      anticipacionCancelacionMin: config.anticipacionCancelacionMin,
      generado: ahora(),
    });
    return { pdf, nombre: `comprobante-${reserva.codigo}.pdf` };
  }

  // ================= Auxiliares =================

  private async obtenerFormateada(id: number) {
    const [reserva, config] = await Promise.all([
      this.repo.findOne({ where: { id }, relations: { mesa: true } }),
      this.reglas.obtenerConfiguracion(),
    ]);
    if (!reserva) throw new NotFoundException('La reserva no existe');
    return formatearReserva(reserva, config);
  }
}
