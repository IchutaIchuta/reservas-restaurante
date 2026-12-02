import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { Usuario } from '../usuarios/usuario.entity.js';
import { Mesa } from '../mesas/mesa.entity.js';
import { EstadoReserva, OrigenReserva } from './reserva.enums.js';

@Entity('reservas')
@Index(['fecha', 'estado'])
export class Reserva {
  @PrimaryGeneratedColumn()
  id: number;

  // Código legible "RES-000123", se genera a partir del id después de guardar
  @Column({ type: 'varchar', length: 20, unique: true, nullable: true })
  codigo: string | null;

  // Cliente con cuenta (null en las reservas telefónicas)
  @Column({ name: 'cliente_id', type: 'int', nullable: true })
  clienteId: number | null;

  @ManyToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: 'cliente_id' })
  cliente: Relation<Usuario> | null;

  @Column({ name: 'nombre_contacto', length: 120 })
  nombreContacto: string;

  @Column({ name: 'celular_contacto', type: 'varchar', length: 20, nullable: true })
  celularContacto: string | null;

  @Column({ type: 'date' })
  fecha: string;

  // Columnas "time": PostgreSQL las devuelve como "HH:MM:SS"
  @Column({ name: 'hora_inicio', type: 'time' })
  horaInicio: string;

  // hora_inicio + duracion_turno_min
  @Column({ name: 'hora_fin', type: 'time' })
  horaFin: string;

  @Column({ type: 'int' })
  personas: number;

  @Column({ type: 'varchar', length: 200, nullable: true })
  observacion: string | null;

  // Se asigna al confirmar (Recepción)
  @Column({ name: 'mesa_id', type: 'int', nullable: true })
  mesaId: number | null;

  @ManyToOne(() => Mesa, { nullable: true })
  @JoinColumn({ name: 'mesa_id' })
  mesa: Relation<Mesa> | null;

  @Column({ type: 'enum', enum: EstadoReserva, default: EstadoReserva.PENDIENTE })
  estado: EstadoReserva;

  @Column({ name: 'motivo_rechazo', type: 'varchar', length: 255, nullable: true })
  motivoRechazo: string | null;

  @Column({ type: 'enum', enum: OrigenReserva })
  origen: OrigenReserva;

  // Quién de Recepción la registró (reservas telefónicas)
  @Column({ name: 'registrado_por_id', type: 'int', nullable: true })
  registradoPorId: number | null;

  @ManyToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: 'registrado_por_id' })
  registradoPor: Relation<Usuario> | null;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;

  @UpdateDateColumn({ name: 'actualizado_en', type: 'timestamptz' })
  actualizadoEn: Date;
}
