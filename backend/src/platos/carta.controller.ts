import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PlatosService } from './platos.service.js';

// Carta pública: se puede ver sin iniciar sesión
@ApiTags('Carta (pública)')
@Controller('carta')
export class CartaController {
  constructor(private readonly platosService: PlatosService) {}

  @Get()
  @ApiOperation({
    summary: 'Carta del restaurante (sin login)',
    description:
      'Categorías activas en su orden, cada una con sus platos activos y el campo disponibleHoy. ' +
      'Las categorías sin platos activos no aparecen.',
  })
  carta() {
    return this.platosService.carta();
  }
}
