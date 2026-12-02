import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

// /api/reservas/mias?tipo=proximas | historial
export class ListarMiasDto {
  @ApiPropertyOptional({
    enum: ['proximas', 'historial'],
    default: 'proximas',
    description: 'proximas = PENDIENTE y CONFIRMADA desde hoy; historial = el resto',
  })
  @IsOptional()
  @IsIn(['proximas', 'historial'], { message: 'tipo debe ser "proximas" o "historial"' })
  tipo?: 'proximas' | 'historial';
}
