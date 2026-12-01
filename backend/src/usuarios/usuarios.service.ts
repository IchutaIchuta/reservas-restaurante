import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import bcrypt from 'bcrypt';
import { Usuario } from './usuario.entity.js';
import { Rol } from './rol.enum.js';

@Injectable()
export class UsuariosService implements OnApplicationBootstrap {
  private readonly logger = new Logger(UsuariosService.name);

  constructor(
    @InjectRepository(Usuario) private readonly repo: Repository<Usuario>,
    private readonly config: ConfigService,
  ) {}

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

  // Seed: si no existe ningún ADMIN, crea uno con los datos del .env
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
