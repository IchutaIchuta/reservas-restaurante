import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Plato } from './plato.entity.js';
import { Categoria } from '../categorias/categoria.entity.js';
import { PlatosService } from './platos.service.js';
import { PlatosController } from './platos.controller.js';
import { CartaController } from './carta.controller.js';

@Module({
  // Categoria se usa para validar la categoría del plato, armar la carta y el seed
  imports: [TypeOrmModule.forFeature([Plato, Categoria])],
  controllers: [PlatosController, CartaController],
  providers: [PlatosService],
})
export class PlatosModule {}
