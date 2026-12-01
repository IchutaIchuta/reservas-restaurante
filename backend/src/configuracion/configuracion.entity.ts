import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

// Tabla de una sola fila (id = 1) con los parámetros del restaurante
@Entity('configuracion')
export class Configuracion {
  @PrimaryColumn({ default: 1 })
  id: number;

  @Column({ name: 'nombre_restaurante', length: 100 })
  nombreRestaurante: string;

  // Columnas tipo "time" de PostgreSQL; se guardan como "HH:MM"
  @Column({ name: 'hora_apertura', type: 'time' })
  horaApertura: string;

  @Column({ name: 'hora_cierre', type: 'time' })
  horaCierre: string;

  @Column({ name: 'duracion_turno_min', type: 'int' })
  duracionTurnoMin: number;

  @Column({ name: 'dias_maximos_reserva', type: 'int' })
  diasMaximosReserva: number;

  @Column({ name: 'anticipacion_minima_min', type: 'int' })
  anticipacionMinimaMin: number;

  @Column({ name: 'anticipacion_cancelacion_min', type: 'int' })
  anticipacionCancelacionMin: number;

  @Column({ name: 'tolerancia_min', type: 'int' })
  toleranciaMin: number;

  @Column({ name: 'minutos_bloqueo', type: 'int' })
  minutosBloqueo: number;

  @UpdateDateColumn({ name: 'actualizado_en', type: 'timestamptz' })
  actualizadoEn: Date;
}
