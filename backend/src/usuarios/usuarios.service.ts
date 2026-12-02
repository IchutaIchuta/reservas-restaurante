import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import bcrypt from 'bcrypt';
import { Usuario } from './usuario.entity.js';
import { Rol } from './rol.enum.js';
import { CrearUsuarioDto } from './dto/crear-usuario.dto.js';
import { ActualizarUsuarioDto } from './dto/actualizar-usuario.dto.js';
import { ListarUsuariosDto } from './dto/listar-usuarios.dto.js';

@Injectable()
export class UsuariosService implements OnApplicationBootstrap {
  private readonly logger = new Logger(UsuariosService.name);

  constructor(
    @InjectRepository(Usuario) private readonly repo: Repository<Usuario>,
    private readonly config: ConfigService,
  ) {}

  // ================= Usadas por el módulo de autenticación =================

  buscarPorId(id: number) {
    return this.repo.findOne({ where: { id, activo: true } });
  }

  buscarPorCorreo(correo: string) {
    return this.repo.findOne({ where: { correo } });
  }

  // Igual que buscarPorCorreo, pero incluye el hash (solo para el login)
  buscarPorCorreoConPassword(correo: string) {
    return this.repo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.correo = :correo', { correo })
      .getOne();
  }

  buscarPorTokenRecuperacion(tokenHash: string) {
    return this.repo.findOne({ where: { tokenRecuperacionHash: tokenHash } });
  }

  async crear(datos: {
    nombreCompleto: string;
    correo: string;
    celular?: string;
    password: string;
    rol: Rol;
  }) {
    const usuario = this.repo.create({
      nombreCompleto: datos.nombreCompleto,
      correo: datos.correo,
      celular: datos.celular ?? null,
      rol: datos.rol,
      passwordHash: await bcrypt.hash(datos.password, 10),
    });
    const guardado = await this.repo.save(usuario);
    return this.quitarDatosSensibles(guardado);
  }

  // Actualiza solo los campos indicados
  actualizar(id: number, cambios: Partial<Usuario>) {
    return this.repo.update(id, cambios);
  }

  // Quita el hash y el token antes de devolver el usuario al cliente
  quitarDatosSensibles(usuario: Usuario) {
    const { passwordHash, tokenRecuperacionHash, ...resto } = usuario;
    return resto;
  }

  // ================= Gestión de usuarios (solo ADMIN) =================

  // Lista con búsqueda por nombre/correo, filtro por rol y opción de incluir inactivos
  listar(filtros: ListarUsuariosDto) {
    const consulta = this.repo.createQueryBuilder('u').orderBy('u.nombreCompleto', 'ASC');

    if (!filtros.incluirInactivos) {
      consulta.where('u.activo = true');
    }
    if (filtros.buscar) {
      consulta.andWhere('(u.nombreCompleto ILIKE :texto OR u.correo ILIKE :texto)', {
        texto: `%${filtros.buscar}%`,
      });
    }
    if (filtros.rol) {
      consulta.andWhere('u.rol = :rol', { rol: filtros.rol });
    }
    return consulta.getMany();
  }

  // Busca por id (activo o inactivo); 404 si no existe
  async obtener(id: number) {
    const usuario = await this.repo.findOne({ where: { id } });
    if (!usuario) throw new NotFoundException('El usuario no existe');
    return usuario;
  }

  // Crea personal (ADMIN o RECEPCION)
  async crearPersonal(dto: CrearUsuarioDto) {
    await this.verificarCorreoLibre(dto.correo);
    return this.crear(dto);
  }

  async editar(id: number, dto: ActualizarUsuarioDto, adminId: number) {
    const usuario = await this.obtener(id);

    if (id === adminId && dto.rol && dto.rol !== usuario.rol) {
      throw new BadRequestException('No puedes cambiar tu propio rol');
    }
    if (dto.correo && dto.correo !== usuario.correo) {
      await this.verificarCorreoLibre(dto.correo);
    }

    const { password, ...datos } = dto;
    const cambios: Partial<Usuario> = { ...datos };
    if (password) cambios.passwordHash = await bcrypt.hash(password, 10);

    await this.repo.update(id, cambios);
    return this.obtener(id);
  }

  // Eliminación lógica: activo = false
  async desactivar(id: number, adminId: number) {
    if (id === adminId) {
      throw new BadRequestException('No puedes desactivar tu propia cuenta');
    }
    const usuario = await this.obtener(id);
    if (!usuario.activo) throw new BadRequestException('El usuario ya está desactivado');

    await this.repo.update(id, { activo: false });
    return { mensaje: `Usuario ${usuario.nombreCompleto} desactivado` };
  }

  async restaurar(id: number) {
    const usuario = await this.obtener(id);
    if (usuario.activo) throw new BadRequestException('El usuario ya está activo');

    await this.repo.update(id, { activo: true });
    return { mensaje: `Usuario ${usuario.nombreCompleto} restaurado` };
  }

  // Quita el bloqueo por intentos fallidos
  async desbloquear(id: number) {
    const usuario = await this.obtener(id);
    if (!usuario.bloqueadoHasta || usuario.bloqueadoHasta <= new Date()) {
      throw new BadRequestException('La cuenta no está bloqueada');
    }

    await this.repo.update(id, { intentosFallidos: 0, bloqueadoHasta: null });
    return { mensaje: `Cuenta de ${usuario.nombreCompleto} desbloqueada` };
  }

  private async verificarCorreoLibre(correo: string) {
    if (await this.repo.exists({ where: { correo } })) {
      throw new ConflictException('El correo ya está registrado');
    }
  }

  // ================= Seed =================

  // Si no existe ningún ADMIN, crea uno con los datos del .env
  async onApplicationBootstrap() {
    const hayAdmin = await this.repo.exists({ where: { rol: Rol.ADMIN } });
    if (hayAdmin) return;

    const correo = this.config.get<string>('SEED_ADMIN_CORREO');
    const password = this.config.get<string>('SEED_ADMIN_PASSWORD');
    if (!correo || !password) {
      this.logger.warn(
        'No hay ningún ADMIN y faltan SEED_ADMIN_CORREO / SEED_ADMIN_PASSWORD en el .env',
      );
      return;
    }

    await this.crear({
      nombreCompleto: 'Administrador',
      correo: correo.trim().toLowerCase(),
      password,
      rol: Rol.ADMIN,
    });
    this.logger.log(`ADMIN por defecto creado: ${correo}`);
  }
}
