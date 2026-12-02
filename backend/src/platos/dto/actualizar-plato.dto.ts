import { PartialType } from '@nestjs/swagger';
import { CrearPlatoDto } from './crear-plato.dto.js';

// Mismos campos y validaciones que al crear, pero todos opcionales
export class ActualizarPlatoDto extends PartialType(CrearPlatoDto) {}
