import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Usuario } from '../usuarios/usuario.entity.js';

export enum EventoAcceso {
  INGRESO = 'INGRESO',
  SALIDA = 'SALIDA',
  INTENTO_FALLIDO = 'INTENTO_FALLIDO',
  BLOQUEO = 'BLOQUEO',
}

@Entity('log_accesos')
export class LogAcceso {
  @PrimaryGeneratedColumn()
  id: number;

  // Es null cuando alguien intenta entrar con un correo que no existe
  @ManyToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: 'usuario_id' })
  usuario: Usuario | null;

  @Column({ length: 120 })
  correo: string;

  @Column({ length: 60 })
  ip: string;

  @Column({ type: 'enum', enum: EventoAcceso })
  evento: EventoAcceso;

  @Column({ length: 120 })
  navegador: string;

  @CreateDateColumn({ name: 'fecha_hora', type: 'timestamptz' })
  fechaHora: Date;
}
