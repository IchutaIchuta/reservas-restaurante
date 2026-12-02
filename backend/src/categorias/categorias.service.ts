import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Categoria } from './categoria.entity.js';
import { Plato } from '../platos/plato.entity.js';
import { CrearCategoriaDto } from './dto/crear-categoria.dto.js';
import { ActualizarCategoriaDto } from './dto/actualizar-categoria.dto.js';
import { ListarCategoriasDto } from './dto/listar-categorias.dto.js';

@Injectable()
export class CategoriasService {
  constructor(
    @InjectRepository(Categoria) private readonly repo: Repository<Categoria>,
    @InjectRepository(Plato) private readonly platosRepo: Repository<Plato>,
  ) {}

  // Lista ordenada como en la carta, con la cantidad de platos activos de cada una
  async listar(filtros: ListarCategoriasDto) {
    const consulta = this.repo
      .createQueryBuilder('c')
      .orderBy('c.orden', 'ASC')
      .addOrderBy('c.nombre', 'ASC');

    if (!filtros.incluirInactivas) {
      consulta.where('c.activo = true');
    }
    if (filtros.buscar) {
      consulta.andWhere('c.nombre ILIKE :texto', { texto: `%${filtros.buscar}%` });
    }
    const categorias = await consulta.getMany();

    // Cantidad de platos activos por categoría (una sola consulta agrupada)
    const conteos = await this.platosRepo
      .createQueryBuilder('p')
      .select('p.categoriaId', 'categoriaId')
      .addSelect('COUNT(*)', 'total')
      .where('p.activo = true')
      .groupBy('p.categoriaId')
      .getRawMany<{ categoriaId: number; total: string }>();
    const platosPorCategoria = new Map(conteos.map((f) => [Number(f.categoriaId), Number(f.total)]));

    return categorias.map((c) => ({ ...c, platosActivos: platosPorCategoria.get(c.id) ?? 0 }));
  }

  async obtener(id: number) {
    const categoria = await this.repo.findOneBy({ id });
    if (!categoria) throw new NotFoundException('La categoría no existe');
    return categoria;
  }

  async crear(dto: CrearCategoriaDto) {
    await this.verificarNombreLibre(dto.nombre);
    // Sin orden: se coloca al final de la carta
    const orden = dto.orden ?? (await this.siguienteOrden());
    return this.repo.save(this.repo.create({ ...dto, orden }));
  }

  async editar(id: number, dto: ActualizarCategoriaDto) {
    await this.obtener(id);
    if (dto.nombre !== undefined) await this.verificarNombreLibre(dto.nombre, id);
    await this.repo.update(id, dto);
    return this.obtener(id);
  }

  // Eliminación lógica. No se permite si todavía tiene platos activos.
  async desactivar(id: number) {
    const categoria = await this.obtener(id);
    if (!categoria.activo) {
      throw new BadRequestException(`La categoría "${categoria.nombre}" ya está desactivada`);
    }
    const platosActivos = await this.platosRepo.countBy({ categoriaId: id, activo: true });
    if (platosActivos > 0) {
      const texto = platosActivos === 1 ? '1 plato activo' : `${platosActivos} platos activos`;
      throw new BadRequestException(
        `No se puede desactivar "${categoria.nombre}" porque tiene ${texto}. ` +
          'Desactiva esos platos o muévelos a otra categoría primero.',
      );
    }
    await this.repo.update(id, { activo: false });
    return { mensaje: `Categoría "${categoria.nombre}" desactivada` };
  }

  async restaurar(id: number) {
    const categoria = await this.obtener(id);
    if (categoria.activo) {
      throw new BadRequestException(`La categoría "${categoria.nombre}" ya está activa`);
    }
    await this.repo.update(id, { activo: true });
    return { mensaje: `Categoría "${categoria.nombre}" restaurada` };
  }

  // El nombre es único (sin importar mayúsculas), también entre las inactivas
  private async verificarNombreLibre(nombre: string, idActual?: number) {
    const existente = await this.repo
      .createQueryBuilder('c')
      .where('LOWER(c.nombre) = LOWER(:nombre)', { nombre })
      .getOne();
    if (!existente || existente.id === idActual) return;
    throw new ConflictException(
      existente.activo
        ? `Ya existe la categoría "${existente.nombre}"`
        : `Ya existe la categoría "${existente.nombre}", pero está desactivada. Puedes restaurarla desde "Ver inactivas".`,
    );
  }

  private async siguienteOrden() {
    const fila = await this.repo
      .createQueryBuilder('c')
      .select('COALESCE(MAX(c.orden), 0)', 'maximo')
      .getRawOne<{ maximo: number }>();
    return Number(fila?.maximo ?? 0) + 1;
  }
}
