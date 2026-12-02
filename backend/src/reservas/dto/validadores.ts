import { applyDecorators } from '@nestjs/common';
import { Matches } from 'class-validator';

// Formatos que se repiten en los DTOs de reservas
export const EsFecha = () =>
  applyDecorators(Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'La fecha debe tener el formato AAAA-MM-DD' }));

export const EsHora = () =>
  applyDecorators(
    Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'La hora debe tener el formato HH:MM (24 horas)' }),
  );
