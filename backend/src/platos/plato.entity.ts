import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { Categoria } from '../categorias/categoria.entity.js';

@Entity('platos')
export class Plato {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'categoria_id', type: 'int' })
  categoriaId: number;

  // Relation<> evita el error de importación circular entre entidades (módulos ES)
  @ManyToOne(() => Categoria, (categoria) => categoria.platos)
  @JoinColumn({ name: 'categoria_id' })
  categoria: Relation<Categoria>;

  // Único aunque el plato esté inactivo
  @Column({ length: 80, unique: true })
  nombre: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion: string | null;

  // Precio en Bs con 2 decimales. PostgreSQL devuelve "numeric" como texto,
  // por eso se convierte a número al leer.
  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: {
      to: (valor: number) => valor,
      from: (valor: string | null) => (valor === null ? null : Number(valor)),
    },
  })
  precio: number;

  @Column({ name: 'imagen_url', type: 'varchar', length: 500, nullable: true })
  imagenUrl: string | null;

  // Día en que se marcó "agotado". Si es hoy, el plato no está disponible;
  // al día siguiente vuelve a estar disponible solo (sin tareas programadas).
  @Column({ name: 'fecha_agotado', type: 'date', nullable: true })
  fechaAgotado: string | null;

  @Column({ default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;

  @UpdateDateColumn({ name: 'actualizado_en', type: 'timestamptz' })
  actualizadoEn: Date;
}
