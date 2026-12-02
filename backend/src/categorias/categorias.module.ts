import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Categoria } from './categoria.entity.js';
import { Plato } from '../platos/plato.entity.js';
import { CategoriasService } from './categorias.service.js';
import { CategoriasController } from './categorias.controller.js';

@Module({
  // Plato se usa para no desactivar una categoría con platos activos
  imports: [TypeOrmModule.forFeature([Categoria, Plato])],
  controllers: [CategoriasController],
  providers: [CategoriasService],
})
export class CategoriasModule {}
