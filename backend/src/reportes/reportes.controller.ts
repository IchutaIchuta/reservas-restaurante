import { Controller, Get, Query, Req, StreamableFile, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProduces, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import type { UsuarioAutenticado } from '../auth/jwt.strategy.js';
import { Rol } from '../usuarios/rol.enum.js';
import { ReportesService } from './reportes.service.js';
import { RangoFechasDto, ReportePdfDto } from './dto/rango-fechas.dto.js';

@ApiTags('Reportes')
@ApiBearerAuth()
@ApiResponse({ status: 400, description: 'Rango inválido: "desde" posterior a "hasta" o más de 366 días' })
@ApiResponse({ status: 401, description: 'No inició sesión o el token venció' })
@ApiResponse({ status: 403, description: 'Solo ADMIN' })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  @Get('estadisticas')
  @ApiOperation({
    summary: '[ADMIN] Estadísticas de reservas en un rango de fechas',
    description:
      'Total, cantidad por estado, por día, por hora de inicio y por origen; tasa de asistencia ' +
      '(ASISTIO / (ASISTIO + NO_ASISTIO)), promedio de personas y las 5 mesas más usadas.',
  })
  estadisticas(@Query() rango: RangoFechasDto) {
    return this.reportesService.estadisticas(rango.desde, rango.hasta);
  }

  @Get('reservas/pdf')
  @ApiProduces('application/pdf')
  @ApiOperation({
    summary: '[ADMIN] Reporte de reservas en PDF',
    description: 'Encabezado, resumen del período y tabla de reservas (filtrable por estado) con "Página X de Y".',
  })
  @ApiResponse({ status: 200, description: 'Archivo PDF' })
  async reportePdf(@Query() filtros: ReportePdfDto, @Req() req: Request) {
    const usuario = req.user as UsuarioAutenticado;
    const { pdf, nombre } = await this.reportesService.reportePdf(
      filtros.desde,
      filtros.hasta,
      filtros.estado,
      usuario.nombreCompleto,
    );
    return new StreamableFile(pdf, { type: 'application/pdf', disposition: `attachment; filename="${nombre}"` });
  }
}
