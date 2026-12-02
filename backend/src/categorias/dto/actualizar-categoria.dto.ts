import { PartialType } from '@nestjs/swagger';
import { CrearCategoriaDto } from './crear-categoria.dto.js';

// Mismos campos y validaciones que al crear, pero todos opcionales
export class ActualizarCategoriaDto extends PartialType(CrearCategoriaDto) {}
