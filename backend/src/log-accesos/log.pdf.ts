import { Ahora } from '../comun/zona-horaria.js';
import { crearPdf, fechaCorta } from '../comun/pdf.js';
import { Columna, MARGEN, dibujarEncabezado, dibujarIndicadores, dibujarPies, dibujarTabla } from '../comun/pdf-tabla.js';
import { EventoAcceso } from './log-acceso.entity.js';
import { FiltrosLogDto } from './dto/listar-log.dto.js';
import type { RegistroLog } from './log-consultas.service.js';

export const TEXTO_EVENTO: Record<EventoAcceso, string> = {
  [EventoAcceso.INGRESO]: 'Ingreso',
  [EventoAcceso.SALIDA]: 'Salida',
  [EventoAcceso.INTENTO_FALLIDO]: 'Intento fallido',
  [EventoAcceso.BLOQUEO]: 'Bloqueo',
};

interface DatosLogPdf {
  restaurante: string;
  filtros: FiltrosLogDto;
  registros: RegistroLog[];
  total: number; // total que cumple los filtros (puede ser mayor que registros si se recortó)
  generado: Ahora;
  generadoPor: string;
}

// Suman 532 (ancho útil de una hoja carta vertical con márgenes de 40)
const COLUMNAS: Columna[] = [
  { titulo: 'Fecha', ancho: 56 },
  { titulo: 'Hora', ancho: 46 },
  { titulo: 'Usuario', ancho: 180 },
  { titulo: 'Evento', ancho: 72 },
  { titulo: 'IP', ancho: 68 },
  { titulo: 'Navegador', ancho: 110 },
];

// Log de accesos filtrado: mismo estilo que el reporte de reservas
export function generarLogPdf(datos: DatosLogPdf) {
  return crearPdf(
    {
      size: 'LETTER',
      margins: { top: MARGEN, left: MARGEN, right: MARGEN, bottom: MARGEN },
      bufferPages: true,
      info: { Title: 'Log de accesos' },
    },
    (doc) => {
      dibujarEncabezado(doc, {
        restaurante: datos.restaurante,
        titulo: 'Log de accesos',
        subtitulo: describirFiltros(datos.filtros),
        generado: datos.generado,
        generadoPor: datos.generadoPor,
      });

      const contar = (e: EventoAcceso) => datos.registros.filter((r) => r.evento === e).length;
      dibujarIndicadores(doc, [
        { valor: String(datos.total), etiqueta: 'Registros' },
        { valor: String(contar(EventoAcceso.INGRESO)), etiqueta: 'Ingresos' },
        { valor: String(contar(EventoAcceso.INTENTO_FALLIDO)), etiqueta: 'Intentos fallidos' },
        { valor: String(contar(EventoAcceso.BLOQUEO)), etiqueta: 'Bloqueos' },
      ]);

      const recortado = datos.total > datos.registros.length;
      dibujarTabla(doc, {
        titulo: recortado
          ? `Registros (los ${datos.registros.length} más recientes de ${datos.total})`
          : `Registros (${datos.total})`,
        columnas: COLUMNAS,
        filas: datos.registros.map((r) => [
          fechaCorta(r.fecha),
          r.hora,
          r.usuario ? `${r.usuario.nombreCompleto} (${r.correo})` : r.correo,
          TEXTO_EVENTO[r.evento],
          r.ip,
          r.navegador,
        ]),
        textoVacio: 'No hay registros con estos filtros.',
      });
      dibujarPies(doc, `${datos.restaurante} · Log de accesos · Horas en hora de Bolivia`);
    },
  );
}

// Texto con los filtros aplicados, por ejemplo: Del 25/11/2026 al 01/12/2026   Evento: Ingreso
function describirFiltros(f: FiltrosLogDto) {
  const partes: string[] = [];
  if (f.desde && f.hasta) partes.push(`Del ${fechaCorta(f.desde)} al ${fechaCorta(f.hasta)}`);
  else if (f.desde) partes.push(`Desde el ${fechaCorta(f.desde)}`);
  else if (f.hasta) partes.push(`Hasta el ${fechaCorta(f.hasta)}`);
  else partes.push('Todas las fechas');
  if (f.evento) partes.push(`Evento: ${TEXTO_EVENTO[f.evento]}`);
  if (f.buscar) partes.push(`Búsqueda: "${f.buscar}"`);
  if (f.ip) partes.push(`IP: ${f.ip}`);
  return partes.join('   ');
}
