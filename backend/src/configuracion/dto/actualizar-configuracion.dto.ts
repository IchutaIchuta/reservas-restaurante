import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

const FORMATO_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

// Mensajes en español para los números enteros con rango
const entero = (campo: string) => ({ message: `${campo} debe ser un número entero` });
const minimo = (campo: string, valor: number) => ({ message: `${campo} debe ser como mínimo ${valor}` });
const maximo = (campo: string, valor: number) => ({ message: `${campo} debe ser como máximo ${valor}` });

// PUT: se envían todos los campos
export class ActualizarConfiguracionDto {
  @ApiProperty({ example: 'Reservas Restaurante' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'El nombre del restaurante debe ser texto' })
  @IsNotEmpty({ message: 'El nombre del restaurante es obligatorio' })
  @MaxLength(100, { message: 'El nombre del restaurante no puede tener más de 100 caracteres' })
  nombreRestaurante: string;

  @ApiProperty({ example: '11:00', description: 'Formato HH:MM (24 horas)' })
  @Matches(FORMATO_HORA, { message: 'La hora de apertura debe tener el formato HH:MM' })
  horaApertura: string;

  @ApiProperty({ example: '22:00', description: 'Formato HH:MM (24 horas), posterior a la apertura' })
  @Matches(FORMATO_HORA, { message: 'La hora de cierre debe tener el formato HH:MM' })
  horaCierre: string;

  @ApiProperty({ example: 120, minimum: 30, maximum: 240, description: 'Minutos que ocupa cada reserva' })
  @IsInt(entero('La duración del turno'))
  @Min(30, minimo('La duración del turno', 30))
  @Max(240, maximo('La duración del turno', 240))
  duracionTurnoMin: number;

  @ApiProperty({ example: 30, minimum: 1, maximum: 90, description: 'Hasta cuántos días adelante se puede reservar' })
  @IsInt(entero('El número de días para reservar'))
  @Min(1, minimo('El número de días para reservar', 1))
  @Max(90, maximo('El número de días para reservar', 90))
  diasMaximosReserva: number;

  @ApiProperty({ example: 60, minimum: 1, maximum: 1440, description: 'Minutos de anticipación para reservar el mismo día' })
  @IsInt(entero('La anticipación mínima'))
  @Min(1, minimo('La anticipación mínima', 1))
  @Max(1440, maximo('La anticipación mínima', 1440))
  anticipacionMinimaMin: number;

  @ApiProperty({ example: 120, minimum: 1, maximum: 2880, description: 'Hasta cuántos minutos antes el cliente puede cancelar' })
  @IsInt(entero('La anticipación para cancelar'))
  @Min(1, minimo('La anticipación para cancelar', 1))
  @Max(2880, maximo('La anticipación para cancelar', 2880))
  anticipacionCancelacionMin: number;

  @ApiProperty({ example: 15, minimum: 1, maximum: 60, description: 'Minutos de espera antes de marcar No asistió' })
  @IsInt(entero('La tolerancia de llegada'))
  @Min(1, minimo('La tolerancia de llegada', 1))
  @Max(60, maximo('La tolerancia de llegada', 60))
  toleranciaMin: number;

  @ApiProperty({ example: 5, minimum: 1, maximum: 60, description: 'Minutos de bloqueo tras 3 intentos fallidos' })
  @IsInt(entero('El tiempo de bloqueo'))
  @Min(1, minimo('El tiempo de bloqueo', 1))
  @Max(60, maximo('El tiempo de bloqueo', 60))
  minutosBloqueo: number;
}
