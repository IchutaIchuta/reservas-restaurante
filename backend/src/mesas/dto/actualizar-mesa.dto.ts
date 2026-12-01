import { PartialType } from '@nestjs/swagger';
import { CrearMesaDto } from './crear-mesa.dto.js';

// Mismos campos y validaciones que al crear, pero todos opcionales
export class ActualizarMesaDto extends PartialType(CrearMesaDto) {}
