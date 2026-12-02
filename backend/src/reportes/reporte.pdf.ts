import { Reserva } from '../reservas/reserva.entity.js';
import { EstadoReserva } from '../reservas/reserva.enums.js';
import { Ahora, diasEntre } from '../comun/zona-horaria.js';
import { COLORES, TEXTO_ESTADO, TEXTO_ORIGEN, crearPdf, fechaCorta } from '../comun/pdf.js';
import { Columna, MARGEN, anchoUtil, dibujarEncabezado, dibujarPies, dibujarTabla } from '../comun/pdf-tabla.js';

interface DatosReporte {
  restaurante: string;
  desde: string;
  hasta: string;
  estado?: EstadoReserva;
  generado: Ahora;
  generadoPor: string;
  estadisticas: {
    total: number;
    porEstado: { estado: EstadoReserva; total: number }[];
    tasaAsistencia: number | null;
  };
  reservas: Reserva[];
}

// Columnas de la tabla (suman el ancho útil de una hoja carta vertical: 612 − 2×40 = 532)
const COLUMNAS: Columna[] = [
  { titulo: 'Código', ancho: 64 },
  { titulo: 'Fecha', ancho: 56 },
  { titulo: 'Hora', ancho: 62 },
  { titulo: 'Cliente', ancho: 114 },
  { titulo: 'Personas', ancho: 60, alinear: 'center' },
  { titulo: 'Mesa', ancho: 40, alinear: 'center' },
  { titulo: 'Estado', ancho: 76 },
  { titulo: 'Origen', ancho: 60 },
];

// Reporte de reservas: encabezado, resumen, tabla con encabezado repetido y "Página X de Y"
export function generarReportePdf(datos: DatosReporte) {
  const rango = `${fechaCorta(datos.desde)} – ${fechaCorta(datos.hasta)}`;
  return crearPdf(
    {
      size: 'LETTER',
      margins: { top: MARGEN, left: MARGEN, right: MARGEN, bottom: MARGEN },
      bufferPages: true, // para escribir "de Y" al final, cuando ya se sabe cuántas páginas hay
      info: { Title: `Reporte de reservas ${rango}` },
    },
    (doc) => {
      const dias = diasEntre(datos.desde, datos.hasta) + 1;
      dibujarEncabezado(doc, {
        restaurante: datos.restaurante,
        titulo: 'Reporte de reservas',
        subtitulo:
          `Del ${fechaCorta(datos.desde)} al ${fechaCorta(datos.hasta)} (${dias} ${dias === 1 ? 'día' : 'días'})` +
          (datos.estado ? `   Estado: ${TEXTO_ESTADO[datos.estado]}` : ''),
        generado: datos.generado,
        generadoPor: datos.generadoPor,
      });
      resumen(doc, datos);
      dibujarTabla(doc, {
        titulo: datos.estado
          ? `Reservas con estado ${TEXTO_ESTADO[datos.estado].toLowerCase()} (${datos.reservas.length})`
          : `Detalle de reservas (${datos.reservas.length})`,
        columnas: COLUMNAS,
        filas: datos.reservas.map((r) => [
          r.codigo ?? '',
          fechaCorta(r.fecha),
          `${r.horaInicio.slice(0, 5)}–${r.horaFin.slice(0, 5)}`,
          r.nombreContacto,
          String(r.personas),
          r.mesa ? String(r.mesa.numero) : '—',
          TEXTO_ESTADO[r.estado],
          TEXTO_ORIGEN[r.origen],
        ]),
        textoVacio: 'No hay reservas en este rango.',
      });
      dibujarPies(doc, `${datos.restaurante} · Reporte de reservas ${rango}`);
    },
  );
}

// Total y tasa de asistencia en grande, y la cantidad por estado en una cuadrícula de 3 × 2
function resumen(doc: PDFKit.PDFDocument, datos: DatosReporte) {
  const { total, porEstado, tasaAsistencia } = datos.estadisticas;
  const ancho = anchoUtil(doc);
  const y = doc.y;
  const alto = 52;
  const separacion = 8;

  const anchoGrande = 112;
  const grandes = [
    { valor: String(total), etiqueta: 'Reservas en el período' },
    { valor: tasaAsistencia === null ? '—' : `${tasaAsistencia.toLocaleString('es-BO')} %`, etiqueta: 'Tasa de asistencia' },
  ];
  grandes.forEach((g, i) => {
    const x = MARGEN + i * (anchoGrande + separacion);
    doc.roundedRect(x, y, anchoGrande, alto, 4).fillColor(COLORES.fondo).fill();
    doc.font('Helvetica-Bold').fontSize(18).fillColor(COLORES.texto).text(g.valor, x + 10, y + 9, { width: anchoGrande - 20 });
    doc.font('Helvetica').fontSize(8).fillColor(COLORES.suave).text(g.etiqueta, x + 10, y + 33, { width: anchoGrande - 20 });
  });

  const xEstados = MARGEN + 2 * (anchoGrande + separacion);
  const anchoEstados = ancho - (xEstados - MARGEN);
  const anchoCelda = anchoEstados / 3;
  doc.roundedRect(xEstados, y, anchoEstados, alto, 4).lineWidth(0.75).strokeColor(COLORES.borde).stroke();
  porEstado.forEach((e, i) => {
    const x = xEstados + (i % 3) * anchoCelda + 10;
    const yCelda = y + 8 + Math.floor(i / 3) * 20;
    doc.font('Helvetica-Bold').fontSize(11).fillColor(COLORES.texto).text(String(e.total), x, yCelda, { width: 26 });
    doc.font('Helvetica').fontSize(8.5).fillColor(COLORES.suave).text(TEXTO_ESTADO[e.estado], x + 26, yCelda + 2);
  });

  if (tasaAsistencia !== null) {
    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor(COLORES.suave)
      .text('Tasa de asistencia = Asistió / (Asistió + No asistió)', MARGEN, y + alto + 5);
  }
  doc.y = y + alto + 24;
}
