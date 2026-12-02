import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class CambiarDisponibilidadDto {
  @ApiProperty({ example: false, description: 'true = disponible hoy, false = agotado hoy' })
  @IsBoolean({ message: 'disponible debe ser true o false' })
  disponible: boolean;
}
