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
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProduces, ApiResponse, ApiTags } from '@nestjs/swagger';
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
import { RecepcionService } from './recepcion.service.js';
import {
  AsignarMesaDto,
  AsistenciaDto,
  ConsultarMesasDto,
  ListarReservasDto,
  RechazarReservaDto,
  ReservaTelefonicaDto,
  ResumenReservasDto,
} from './dto/recepcion.dto.js';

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
    private readonly recepcionService: RecepcionService,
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

  @Get(':id/comprobante')
  @Roles(Rol.CLIENTE, Rol.RECEPCION, Rol.ADMIN)
  @ApiProduces('application/pdf')
  @ApiOperation({
    summary: '[Todos] Comprobante PDF (media carta) de una reserva CONFIRMADA',
    description: 'El CLIENTE solo puede descargar el de sus propias reservas. Incluye la tolerancia y el plazo de cancelación.',
  })
  @ApiResponse({ status: 200, description: 'Archivo PDF' })
  @ApiResponse({ status: 400, description: 'La reserva no está confirmada' })
  @ApiResponse({ status: 403, description: 'La reserva es de otro cliente' })
  @ApiResponse({ status: 404, description: 'La reserva no existe' })
  async comprobante(@Param('id', idPipe) id: number, @Req() req: Request) {
    const { pdf, nombre } = await this.reservasService.comprobante(id, usuarioDe(req));
    return new StreamableFile(pdf, { type: 'application/pdf', disposition: `attachment; filename="${nombre}"` });
  }

  // ================= Recepción y ADMIN =================

  @Get()
  @Roles(Rol.RECEPCION, Rol.ADMIN)
  @ApiOperation({
    summary: '[RECEPCION, ADMIN] Reservas de un día (por defecto hoy), ordenadas por hora',
    description: 'Filtros: estado, origen y búsqueda por código, nombre o celular. Incluye la mesa y quién la registró.',
  })
  listar(@Query() filtros: ListarReservasDto) {
    return this.recepcionService.listar(filtros);
  }

  @Get('resumen')
  @Roles(Rol.RECEPCION, Rol.ADMIN)
  @ApiOperation({ summary: '[RECEPCION, ADMIN] Cantidad de reservas por estado en un día (por defecto hoy)' })
  resumen(@Query() consulta: ResumenReservasDto) {
    return this.recepcionService.resumen(consulta.fecha);
  }

  @Get('mesas')
  @Roles(Rol.RECEPCION, Rol.ADMIN)
  @ApiOperation({
    summary: '[RECEPCION, ADMIN] Estado de las mesas para un horario (formulario de reserva telefónica)',
    description: 'Cada mesa activa viene como libre, ocupada (con detalle) o insuficiente.',
  })
  mesasParaHorario(@Query() consulta: ConsultarMesasDto) {
    return this.recepcionService.mesasParaHorario(consulta.fecha, consulta.horaInicio, consulta.personas);
  }

  @Get(':id/mesas')
  @Roles(Rol.RECEPCION, Rol.ADMIN)
  @ApiOperation({
    summary: '[RECEPCION, ADMIN] Estado de las mesas activas para el horario de una reserva',
    description:
      'libre = capacidad suficiente y sin CONFIRMADAS que se crucen; ocupada = con el detalle de la reserva ' +
      '("19:00–21:00, RES-000012"); insuficiente = capacidad menor a las personas. "actual" marca la mesa que ya tiene.',
  })
  @ApiResponse({ status: 404, description: 'La reserva no existe' })
  mesasParaReserva(@Param('id', idPipe) id: number) {
    return this.recepcionService.mesasParaReserva(id);
  }

  @Patch(':id/confirmar')
  @Roles(Rol.RECEPCION, Rol.ADMIN)
  @ApiOperation({
    summary: '[RECEPCION, ADMIN] Confirma una reserva PENDIENTE asignándole una mesa libre',
    description: 'La mesa se vuelve a validar dentro de una transacción con bloqueo (dos confirmaciones a la vez).',
  })
  @ApiResponse({ status: 400, description: 'No está pendiente, ya pasó, o la mesa no sirve' })
  @ApiResponse({ status: 409, description: 'La mesa está ocupada en ese horario' })
  confirmar(@Param('id', idPipe) id: number, @Body() dto: AsignarMesaDto) {
    return this.recepcionService.confirmar(id, dto.mesaId);
  }

  @Patch(':id/cambiar-mesa')
  @Roles(Rol.RECEPCION, Rol.ADMIN)
  @ApiOperation({ summary: '[RECEPCION, ADMIN] Cambia la mesa de una CONFIRMADA que todavía no empezó' })
  @ApiResponse({ status: 409, description: 'La mesa está ocupada en ese horario' })
  cambiarMesa(@Param('id', idPipe) id: number, @Body() dto: AsignarMesaDto) {
    return this.recepcionService.cambiarMesa(id, dto.mesaId);
  }

  @Patch(':id/rechazar')
  @Roles(Rol.RECEPCION, Rol.ADMIN)
  @ApiOperation({ summary: '[RECEPCION, ADMIN] Rechaza una reserva PENDIENTE (motivo de 5 a 200 caracteres)' })
  rechazar(@Param('id', idPipe) id: number, @Body() dto: RechazarReservaDto) {
    return this.recepcionService.rechazar(id, dto.motivo);
  }

  @Patch(':id/asistencia')
  @Roles(Rol.RECEPCION, Rol.ADMIN)
  @ApiOperation({
    summary: '[RECEPCION, ADMIN] Marca Asistió o No asistió en una CONFIRMADA del mismo día',
    description: 'Asistió: desde 30 min antes de la hora. No asistió: desde la hora + tolerancia_min.',
  })
  asistencia(@Param('id', idPipe) id: number, @Body() dto: AsistenciaDto) {
    return this.recepcionService.asistencia(id, dto.asistio);
  }

  @Post('telefonica')
  @Roles(Rol.RECEPCION, Rol.ADMIN)
  @ApiOperation({
    summary: '[RECEPCION, ADMIN] Registra una reserva telefónica',
    description:
      'Mismas reglas que el cliente; "una por día" se aplica por celular. Con mesaId se crea CONFIRMADA, sin mesa PENDIENTE.',
  })
  @ApiResponse({ status: 409, description: 'La mesa elegida está ocupada en ese horario' })
  telefonica(@Body() dto: ReservaTelefonicaDto, @Req() req: Request) {
    return this.recepcionService.telefonica(dto, usuarioDe(req).id);
  }
}
