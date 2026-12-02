import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { EstadoReserva, OrigenReserva } from '../reserva.enums.js';
import { CrearReservaDto } from './crear-reserva.dto.js';
import { EsFecha, EsHora } from './validadores.js';

const recortar = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

// GET /api/reservas?fecha=2026-12-05&estado=PENDIENTE&origen=TELEFONO&buscar=ana
export class ListarReservasDto {
  @ApiPropertyOptional({ example: '2026-12-05', description: 'Día a listar (por defecto, hoy)' })
  @IsOptional()
  @EsFecha()
  fecha?: string;

  @ApiPropertyOptional({ enum: EstadoReserva })
  @IsOptional()
  @IsEnum(EstadoReserva, { message: 'Estado no válido' })
  estado?: EstadoReserva;

  @ApiPropertyOptional({ enum: OrigenReserva })
  @IsOptional()
  @IsEnum(OrigenReserva, { message: 'El origen debe ser ONLINE o TELEFONO' })
  origen?: OrigenReserva;

  @ApiPropertyOptional({ description: 'Código, nombre o celular' })
  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'La búsqueda debe ser texto' })
  @MaxLength(120, { message: 'La búsqueda es demasiado larga' })
  buscar?: string;

  @ApiPropertyOptional({
    description: 'true = solo PENDIENTES y CONFIRMADAS que aún no terminaron (para el inicio de Recepción)',
  })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean({ message: 'soloProximas debe ser true o false' })
  soloProximas?: boolean;
}

// GET /api/reservas/resumen?fecha=2026-12-05
export class ResumenReservasDto {
  @ApiPropertyOptional({ example: '2026-12-05', description: 'Por defecto, hoy' })
  @IsOptional()
  @EsFecha()
  fecha?: string;
}

// GET /api/reservas/mesas?fecha=&horaInicio=&personas= (mesas para una reserva que todavía no existe)
export class ConsultarMesasDto {
  @ApiProperty({ example: '2026-12-05' })
  @EsFecha()
  fecha: string;

  @ApiProperty({ example: '19:30' })
  @EsHora()
  horaInicio: string;

  @ApiProperty({ example: 4 })
  @Type(() => Number)
  @IsInt({ message: 'La cantidad de personas debe ser un número entero' })
  @Min(1, { message: 'Debe ser al menos 1 persona' })
  @Max(100, { message: 'La cantidad de personas es demasiado grande' })
  personas: number;
}

export class AsignarMesaDto {
  @ApiProperty({ example: 3, description: 'Id de la mesa' })
  @IsInt({ message: 'Debes elegir una mesa' })
  @Min(1, { message: 'Debes elegir una mesa' })
  mesaId: number;
}

export class RechazarReservaDto {
  @ApiProperty({ example: 'Sin mesas disponibles', minLength: 5, maxLength: 200 })
  @Transform(recortar)
  @IsString({ message: 'El motivo debe ser texto' })
  @IsNotEmpty({ message: 'El motivo es obligatorio' })
  @MinLength(5, { message: 'El motivo debe tener al menos 5 caracteres' })
  @MaxLength(200, { message: 'El motivo no puede tener más de 200 caracteres' })
  motivo: string;
}

export class AsistenciaDto {
  @ApiProperty({ example: true, description: 'true = Asistió, false = No asistió' })
  @IsBoolean({ message: 'asistio debe ser true o false' })
  asistio: boolean;
}

// Reserva telefónica: los datos de la reserva del cliente + contacto y mesa opcional
export class ReservaTelefonicaDto extends CrearReservaDto {
  @ApiProperty({ example: 'María Quispe', maxLength: 120 })
  @Transform(recortar)
  @IsString({ message: 'El nombre debe ser texto' })
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(120, { message: 'El nombre no puede tener más de 120 caracteres' })
  nombreContacto: string;

  @ApiProperty({ example: '71234567', description: '8 dígitos, empieza con 6 o 7' })
  @Transform(recortar)
  @Matches(/^[67]\d{7}$/, { message: 'El celular debe tener 8 dígitos y empezar con 6 o 7' })
  celular: string;

  @ApiPropertyOptional({ example: 3, description: 'Si se envía, la reserva se crea CONFIRMADA con esa mesa' })
  @IsOptional()
  @IsInt({ message: 'La mesa debe ser un id válido' })
  @Min(1, { message: 'La mesa debe ser un id válido' })
  mesaId?: number;
}
