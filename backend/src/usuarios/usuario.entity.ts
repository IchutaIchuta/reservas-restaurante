import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Rol } from './rol.enum.js';

@Entity('usuarios')
export class Usuario {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'nombre_completo', length: 120 })
  nombreCompleto: string;

  @Column({ length: 120, unique: true })
  correo: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  celular: string | null;

  // select: false → el hash nunca se lee salvo que se pida explícitamente
  @Column({ name: 'password_hash', select: false })
  passwordHash: string;

  @Column({ type: 'enum', enum: Rol, default: Rol.CLIENTE })
  rol: Rol;

  @Column({ name: 'intentos_fallidos', default: 0 })
  intentosFallidos: number;

  @Column({ name: 'bloqueado_hasta', type: 'timestamptz', nullable: true })
  bloqueadoHasta: Date | null;

  @Column({
    name: 'token_recuperacion_hash',
    type: 'varchar',
    nullable: true,
    select: false,
  })
  tokenRecuperacionHash: string | null;

  @Column({ name: 'token_recuperacion_expira', type: 'timestamptz', nullable: true })
  tokenRecuperacionExpira: Date | null;

  @Column({ default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;

  @UpdateDateColumn({ name: 'actualizado_en', type: 'timestamptz' })
  actualizadoEn: Date;
}
