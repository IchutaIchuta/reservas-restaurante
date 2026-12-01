import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import { Rol } from '../usuarios/rol.enum.js';
import { ConfiguracionService } from './configuracion.service.js';
import { ActualizarConfiguracionDto } from './dto/actualizar-configuracion.dto.js';

@ApiTags('Configuración')
@Controller('configuracion')
export class ConfiguracionController {
  constructor(private readonly configuracionService: ConfiguracionService) {}

  @Get()
  @ApiOperation({ summary: 'Datos del restaurante, horario y reglas (público, sin iniciar sesión)' })
  obtener() {
    return this.configuracionService.obtener();
  }

  @Put()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualiza toda la configuración (solo ADMIN)' })
  @ApiResponse({ status: 200, description: 'Configuración guardada' })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos, cierre antes de la apertura o el turno no cabe en el horario',
  })
  @ApiResponse({ status: 401, description: 'No inició sesión o el token venció' })
  @ApiResponse({ status: 403, description: 'Solo el ADMIN puede cambiar la configuración' })
  actualizar(@Body() dto: ActualizarConfiguracionDto) {
    return this.configuracionService.actualizar(dto);
  }
}
