import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Mesa } from './mesa.entity.js';
import { CrearMesaDto } from './dto/crear-mesa.dto.js';
import { ActualizarMesaDto } from './dto/actualizar-mesa.dto.js';
import { ListarMesasDto } from './dto/listar-mesas.dto.js';
import { Reserva } from '../reservas/reserva.entity.js';
import { EstadoReserva } from '../reservas/reserva.enums.js';
import { ahora } from '../comun/zona-horaria.js';

// Mesas de ejemplo que crea el seed
const MESAS_INICIALES = [
  { numero: 1, capacidad: 2, ubicacion: 'Salón principal' },
  { numero: 2, capacidad: 2, ubicacion: 'Salón principal' },
  { numero: 3, capacidad: 4, ubicacion: 'Salón principal' },
  { numero: 4, capacidad: 4, ubicacion: 'Salón principal' },
  { numero: 5, capacidad: 6, ubicacion: 'Salón principal' },
  { numero: 6, capacidad: 4, ubicacion: 'Terraza' },
  { numero: 7, capacidad: 6, ubicacion: 'Terraza' },
  { numero: 8, capacidad: 8, ubicacion: 'Terraza' },
];

@Injectable()
export class MesasService implements OnApplicationBootstrap {
  private readonly logger = new Logger(MesasService.name);

  constructor(
    @InjectRepository(Mesa) private readonly repo: Repository<Mesa>,
    @InjectRepository(Reserva) private readonly reservasRepo: Repository<Reserva>,
  ) {}

  // Lista con búsqueda (número exacto o ubicación), filtro por ubicación y opción de incluir inactivas
  listar(filtros: ListarMesasDto) {
    const consulta = this.repo.createQueryBuilder('m').orderBy('m.numero', 'ASC');

    if (!filtros.incluirInactivas) {
      consulta.where('m.activo = true');
    }
    if (filtros.ubicacion) {
      consulta.andWhere('m.ubicacion = :ubicacion', { ubicacion: filtros.ubicacion });
    }
    if (filtros.buscar) {
      const numero = /^\d+$/.test(filtros.buscar) ? Number(filtros.buscar) : -1;
      consulta.andWhere('(m.numero = :numero OR m.ubicacion ILIKE :texto)', {
        numero,
        texto: `%${filtros.buscar}%`,
      });
    }
    return consulta.getMany();
  }

  // Ubicaciones distintas (para el filtro y las sugerencias del formulario)
  async ubicaciones(): Promise<string[]> {
    const filas = await this.repo
      .createQueryBuilder('m')
      .select('DISTINCT m.ubicacion', 'ubicacion')
      .orderBy('m.ubicacion', 'ASC')
      .getRawMany<{ ubicacion: string }>();
    return filas.map((fila) => fila.ubicacion);
  }

  // Total de mesas activas y suma de su capacidad
  async resumen() {
    const fila = await this.repo
      .createQueryBuilder('m')
      .select('COUNT(*)', 'total')
      .addSelect('COALESCE(SUM(m.capacidad), 0)', 'capacidad')
      .where('m.activo = true')
      .getRawOne<{ total: string; capacidad: string }>();
    return {
      mesasActivas: Number(fila?.total ?? 0),
      capacidadTotal: Number(fila?.capacidad ?? 0),
    };
  }

  async obtener(id: number) {
    const mesa = await this.repo.findOneBy({ id });
    if (!mesa) throw new NotFoundException('La mesa no existe');
    return mesa;
  }

  async crear(dto: CrearMesaDto) {
    await this.verificarNumeroLibre(dto.numero);
    return this.repo.save(this.repo.create(dto));
  }

  async editar(id: number, dto: ActualizarMesaDto) {
    const mesa = await this.obtener(id);
    if (dto.numero !== undefined && dto.numero !== mesa.numero) {
      await this.verificarNumeroLibre(dto.numero);
    }
    await this.repo.update(id, dto);
    return this.obtener(id);
  }

  // Eliminación lógica: activo = false.
  // No se puede desactivar si tiene reservas CONFIRMADAS que todavía no terminaron.
  async desactivar(id: number) {
    const mesa = await this.obtener(id);
    if (!mesa.activo) throw new BadRequestException(`La mesa ${mesa.numero} ya está desactivada`);
    const futuras = await this.reservasConfirmadasFuturas(id);
    if (futuras > 0) {
      throw new BadRequestException(
        `No se puede desactivar la mesa ${mesa.numero}: tiene ${futuras} ` +
          `${futuras === 1 ? 'reserva confirmada próxima' : 'reservas confirmadas próximas'}. ` +
          `${futuras === 1 ? 'Cámbiala' : 'Cámbialas'} de mesa desde Reservas antes de desactivarla.`,
      );
    }
    await this.repo.update(id, { activo: false });
    return { mensaje: `Mesa ${mesa.numero} desactivada` };
  }

  async restaurar(id: number) {
    const mesa = await this.obtener(id);
    if (mesa.activo) throw new BadRequestException(`La mesa ${mesa.numero} ya está activa`);
    await this.repo.update(id, { activo: true });
    return { mensaje: `Mesa ${mesa.numero} restaurada` };
  }

  // CONFIRMADAS de esta mesa en días futuros, o de hoy que aún no terminaron (hora La Paz)
  private reservasConfirmadasFuturas(mesaId: number) {
    const actual = ahora();
    return this.reservasRepo
      .createQueryBuilder('r')
      .where('r.mesaId = :mesaId', { mesaId })
      .andWhere('r.estado = :estado', { estado: EstadoReserva.CONFIRMADA })
      .andWhere('(r.fecha > :hoy OR (r.fecha = :hoy AND r.horaFin > :hora))', {
        hoy: actual.fecha,
        hora: actual.hora,
      })
      .getCount();
  }

  // El número es único también entre las mesas inactivas
  private async verificarNumeroLibre(numero: number) {
    const existente = await this.repo.findOneBy({ numero });
    if (!existente) return;
    throw new ConflictException(
      existente.activo
        ? `Ya existe la mesa número ${numero}`
        : `Ya existe la mesa número ${numero}, pero está desactivada. Puedes restaurarla desde "Ver inactivas".`,
    );
  }

  // Seed: si no hay ninguna mesa, crea las de ejemplo
  async onApplicationBootstrap() {
    if ((await this.repo.count()) > 0) return;
    await this.repo.save(MESAS_INICIALES.map((mesa) => this.repo.create(mesa)));
    this.logger.log(`Se crearon ${MESAS_INICIALES.length} mesas de ejemplo`);
  }
}
