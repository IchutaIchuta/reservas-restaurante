import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import type { UsuarioAutenticado } from '../auth/jwt.strategy.js';
import { Rol } from '../usuarios/rol.enum.js';
import { ReservasService } from './reservas.service.js';
import { ReglasReservaService } from './reglas-reserva.service.js';
import { CrearReservaDto } from './dto/crear-reserva.dto.js';
import { ConsultarDisponibilidadDto } from './dto/consultar-disponibilidad.dto.js';
import { ListarMiasDto } from './dto/listar-mias.dto.js';

const idPipe = new ParseIntPipe({
  exceptionFactory: () => new BadRequestException('El id debe ser un número'),
});

const usuarioDe = (req: Request) => req.user as UsuarioAutenticado;

@ApiTags('Reservas')
@ApiBearerAuth()
@ApiResponse({ status: 401, description: 'No inició sesión o el token venció' })
@ApiResponse({ status: 403, description: 'El rol no tiene permiso' })
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('reservas')
export class ReservasController {
  constructor(
    private readonly reservasService: ReservasService,
    private readonly reglas: ReglasReservaService,
  ) {}

  @Get('parametros')
  @Roles(Rol.CLIENTE, Rol.RECEPCION, Rol.ADMIN)
  @ApiOperation({
    summary: '[Todos] Límites para reservar: hoy, fecha máxima, personas máximas y horario',
    description: 'Las fechas se calculan en la zona horaria del restaurante (America/La_Paz).',
  })
  parametros() {
    return this.reglas.parametros();
  }

  @Get('disponibilidad')
  @Roles(Rol.CLIENTE, Rol.RECEPCION, Rol.ADMIN)
  @ApiOperation({
    summary: '[Todos] Horarios del día cada 30 minutos con disponible true/false',
    description:
      'Si no está disponible, motivo = PASADO, FUERA_DE_HORARIO o SIN_MESAS, con un mensaje. ' +
      'Para el CLIENTE, "aviso" indica si ya tiene una reserva ese día.',
  })
  @ApiResponse({ status: 400, description: 'Fecha fuera de rango o más personas que la mesa más grande' })
  disponibilidad(@Query() consulta: ConsultarDisponibilidadDto, @Req() req: Request) {
    const usuario = usuarioDe(req);
    const clienteId = usuario.rol === Rol.CLIENTE ? usuario.id : undefined;
    return this.reglas.horarios(consulta.fecha, consulta.personas, clienteId);
  }

  @Post()
  @Roles(Rol.CLIENTE)
  @ApiOperation({
    summary: '[CLIENTE] Crea una reserva (PENDIENTE, ONLINE) con el nombre y celular de su cuenta',
  })
  @ApiResponse({ status: 400, description: 'No cumple alguna regla (fecha, horario, personas, mesas, una por día)' })
  crear(@Body() dto: CrearReservaDto, @Req() req: Request) {
    return this.reservasService.crear(dto, usuarioDe(req).id);
  }

  @Get('mias')
  @Roles(Rol.CLIENTE)
  @ApiOperation({ summary: '[CLIENTE] Mis reservas: próximas (por defecto) o historial' })
  mias(@Query() filtros: ListarMiasDto, @Req() req: Request) {
    return this.reservasService.mias(usuarioDe(req).id, filtros.tipo);
  }

  @Patch(':id/cancelar')
  @Roles(Rol.CLIENTE)
  @ApiOperation({
    summary: '[CLIENTE] Cancela una reserva propia PENDIENTE o CONFIRMADA',
    description: 'Solo hasta anticipacion_cancelacion_min minutos antes de la hora reservada.',
  })
  @ApiResponse({ status: 400, description: 'Estado no cancelable o fuera de plazo' })
  @ApiResponse({ status: 403, description: 'La reserva es de otro cliente' })
  @ApiResponse({ status: 404, description: 'La reserva no existe' })
  cancelar(@Param('id', idPipe) id: number, @Req() req: Request) {
    return this.reservasService.cancelar(id, usuarioDe(req).id);
  }
}
