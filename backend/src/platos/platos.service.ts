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
import { Plato } from './plato.entity.js';
import { Categoria } from '../categorias/categoria.entity.js';
import { fechaHoy } from '../comun/zona-horaria.js';
import { CrearPlatoDto } from './dto/crear-plato.dto.js';
import { ActualizarPlatoDto } from './dto/actualizar-plato.dto.js';
import { ListarPlatosDto } from './dto/listar-platos.dto.js';

// Carta de ejemplo que crea el seed (precios en Bs)
const CARTA_INICIAL = [
  {
    nombre: 'Entradas',
    platos: [
      { nombre: 'Salteña de carne', precio: 12, descripcion: 'Masa horneada rellena de carne jugosa, papa, arveja y huevo.' },
      { nombre: 'Sopa de maní', precio: 22, descripcion: 'Sopa tradicional con maní molido, papas fritas y carne de res.' },
      { nombre: 'Ensalada de quinua', precio: 28, descripcion: 'Quinua real, tomate, pepino, palta y queso fresco con aliño de limón.' },
      { nombre: 'Tequeños con salsa de queso', precio: 25, descripcion: 'Ocho unidades crujientes acompañadas de salsa de queso.' },
    ],
  },
  {
    nombre: 'Platos de fondo',
    platos: [
      { nombre: 'Pique macho', precio: 75, descripcion: 'Carne de res, salchicha, papas fritas, locoto, cebolla y huevo. Para compartir.' },
      { nombre: 'Silpancho', precio: 45, descripcion: 'Carne apanada sobre arroz y papa, con huevo frito y ensalada de tomate y cebolla.' },
      { nombre: 'Trucha a la plancha', precio: 65, descripcion: 'Trucha del lago Titicaca con arroz, papas y ensalada.' },
      { nombre: 'Lomo saltado', precio: 60, descripcion: 'Tiras de lomo salteadas con tomate y cebolla, papas fritas y arroz.' },
    ],
  },
  {
    nombre: 'Postres',
    platos: [
      { nombre: 'Helado de canela', precio: 15, descripcion: 'Dos bolas de helado artesanal de canela.' },
      { nombre: 'Flan casero', precio: 18, descripcion: 'Flan de leche con caramelo.' },
      { nombre: 'Torta de chocolate', precio: 20, descripcion: 'Porción de torta húmeda de chocolate con fudge.' },
    ],
  },
  {
    nombre: 'Bebidas',
    platos: [
      { nombre: 'Mocochinchi', precio: 10, descripcion: 'Refresco tradicional de durazno deshidratado con canela.' },
      { nombre: 'Limonada', precio: 12, descripcion: 'Vaso de limonada natural, con o sin hielo.' },
      { nombre: 'Jugo de tumbo', precio: 14, descripcion: 'Jugo natural de tumbo.' },
      { nombre: 'Café pasado', precio: 10, descripcion: 'Café de los Yungas, filtrado.' },
    ],
  },
];

@Injectable()
export class PlatosService implements OnApplicationBootstrap {
  private readonly logger = new Logger(PlatosService.name);

  constructor(
    @InjectRepository(Plato) private readonly repo: Repository<Plato>,
    @InjectRepository(Categoria) private readonly categoriasRepo: Repository<Categoria>,
  ) {}

  // Agrega el campo calculado "disponibleHoy": agotado solo si fecha_agotado es hoy
  private conDisponibilidad(plato: Plato) {
    return { ...plato, disponibleHoy: plato.fechaAgotado !== fechaHoy() };
  }

  // ================= CRUD (ADMIN) =================

  // Lista con búsqueda, filtro por categoría y opción de incluir inactivos (orden de la carta)
  async listar(filtros: ListarPlatosDto) {
    const consulta = this.repo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.categoria', 'c')
      .orderBy('c.orden', 'ASC')
      .addOrderBy('c.nombre', 'ASC')
      .addOrderBy('p.nombre', 'ASC');

    if (!filtros.incluirInactivos) {
      consulta.where('p.activo = true');
    }
    if (filtros.categoriaId) {
      consulta.andWhere('p.categoriaId = :categoriaId', { categoriaId: filtros.categoriaId });
    }
    if (filtros.buscar) {
      consulta.andWhere('(p.nombre ILIKE :texto OR p.descripcion ILIKE :texto)', {
        texto: `%${filtros.buscar}%`,
      });
    }
    const platos = await consulta.getMany();
    return platos.map((plato) => this.conDisponibilidad(plato));
  }

  async obtener(id: number) {
    const plato = await this.repo.findOne({ where: { id }, relations: { categoria: true } });
    if (!plato) throw new NotFoundException('El plato no existe');
    return this.conDisponibilidad(plato);
  }

  async crear(dto: CrearPlatoDto) {
    await this.verificarNombreLibre(dto.nombre);
    await this.verificarCategoriaActiva(dto.categoriaId);
    const plato = await this.repo.save(this.repo.create(dto));
    return this.obtener(plato.id);
  }

  async editar(id: number, dto: ActualizarPlatoDto) {
    const plato = await this.obtener(id);
    if (dto.nombre !== undefined) await this.verificarNombreLibre(dto.nombre, id);
    if (dto.categoriaId !== undefined && dto.categoriaId !== plato.categoriaId) {
      await this.verificarCategoriaActiva(dto.categoriaId);
    }
    await this.repo.update(id, dto);
    return this.obtener(id);
  }

  async desactivar(id: number) {
    const plato = await this.obtener(id);
    if (!plato.activo) throw new BadRequestException(`El plato "${plato.nombre}" ya está desactivado`);
    await this.repo.update(id, { activo: false });
    return { mensaje: `Plato "${plato.nombre}" desactivado` };
  }

  async restaurar(id: number) {
    const plato = await this.obtener(id);
    if (plato.activo) throw new BadRequestException(`El plato "${plato.nombre}" ya está activo`);
    if (!plato.categoria.activo) {
      throw new BadRequestException(
        `La categoría "${plato.categoria.nombre}" está desactivada. Restaura primero la categoría o edita el plato para cambiarla.`,
      );
    }
    await this.repo.update(id, { activo: true });
    return { mensaje: `Plato "${plato.nombre}" restaurado` };
  }

  // ================= Disponibilidad (RECEPCION y ADMIN) =================

  // Agotado hoy → fecha_agotado = hoy. Disponible → null.
  async cambiarDisponibilidad(id: number, disponible: boolean) {
    const plato = await this.obtener(id);
    if (!plato.activo) {
      throw new BadRequestException(`El plato "${plato.nombre}" está desactivado`);
    }
    await this.repo.update(id, { fechaAgotado: disponible ? null : fechaHoy() });
    return this.obtener(id);
  }

  // ================= Carta pública =================

  // Categorías activas en su orden, cada una con sus platos activos.
  // Las categorías sin platos activos no se muestran.
  async carta() {
    const categorias = await this.categoriasRepo
      .createQueryBuilder('c')
      .innerJoinAndSelect('c.platos', 'p', 'p.activo = true')
      .where('c.activo = true')
      .orderBy('c.orden', 'ASC')
      .addOrderBy('c.nombre', 'ASC')
      .addOrderBy('p.nombre', 'ASC')
      .getMany();

    const hoy = fechaHoy();
    return {
      fecha: hoy,
      categorias: categorias.map((c) => ({
        id: c.id,
        nombre: c.nombre,
        orden: c.orden,
        platos: c.platos.map((p) => ({
          id: p.id,
          nombre: p.nombre,
          descripcion: p.descripcion,
          precio: p.precio,
          imagenUrl: p.imagenUrl,
          disponibleHoy: p.fechaAgotado !== hoy,
        })),
      })),
    };
  }

  // ================= Validaciones =================

  // El nombre es único (sin importar mayúsculas), también entre los inactivos
  private async verificarNombreLibre(nombre: string, idActual?: number) {
    const existente = await this.repo
      .createQueryBuilder('p')
      .where('LOWER(p.nombre) = LOWER(:nombre)', { nombre })
      .getOne();
    if (!existente || existente.id === idActual) return;
    throw new ConflictException(
      existente.activo
        ? `Ya existe el plato "${existente.nombre}"`
        : `Ya existe el plato "${existente.nombre}", pero está desactivado. Puedes restaurarlo desde "Ver inactivos".`,
    );
  }

  private async verificarCategoriaActiva(categoriaId: number) {
    const categoria = await this.categoriasRepo.findOneBy({ id: categoriaId });
    if (!categoria) throw new BadRequestException('La categoría elegida no existe');
    if (!categoria.activo) {
      throw new BadRequestException(`La categoría "${categoria.nombre}" está desactivada`);
    }
  }

  // ================= Seed =================

  // Si no hay ninguna categoría, crea la carta de ejemplo
  async onApplicationBootstrap() {
    if ((await this.categoriasRepo.count()) > 0) return;

    let totalPlatos = 0;
    for (const [indice, datos] of CARTA_INICIAL.entries()) {
      const categoria = await this.categoriasRepo.save(
        this.categoriasRepo.create({ nombre: datos.nombre, orden: indice + 1 }),
      );
      await this.repo.save(
        datos.platos.map((plato) => this.repo.create({ ...plato, categoriaId: categoria.id })),
      );
      totalPlatos += datos.platos.length;
    }
    this.logger.log(
      `Se creó la carta de ejemplo: ${CARTA_INICIAL.length} categorías y ${totalPlatos} platos`,
    );
  }
}
