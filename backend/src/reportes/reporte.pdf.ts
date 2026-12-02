import { Reserva } from '../reservas/reserva.entity.js';
import { EstadoReserva } from '../reservas/reserva.enums.js';
import { Ahora, diasEntre } from '../comun/zona-horaria.js';
import { COLORES, TEXTO_ESTADO, TEXTO_ORIGEN, crearPdf, fechaCorta } from '../comun/pdf.js';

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

const MARGEN = 40;
const ALTO_FILA = 18;
const MARGEN_INFERIOR = 50; // espacio reservado para el pie "Página X de Y"

// Columnas de la tabla (suman el ancho útil de una hoja carta vertical: 612 − 2×40 = 532)
const COLUMNAS: { titulo: string; ancho: number; alinear?: 'right' | 'center' }[] = [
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
  return crearPdf(
    {
      size: 'LETTER',
      margins: { top: MARGEN, left: MARGEN, right: MARGEN, bottom: MARGEN },
      bufferPages: true, // para escribir "de Y" al final, cuando ya se sabe cuántas páginas hay
      info: { Title: `Reporte de reservas ${fechaCorta(datos.desde)} – ${fechaCorta(datos.hasta)}` },
    },
    (doc) => {
      const ancho = doc.page.width - MARGEN * 2;

      encabezado(doc, datos, ancho);
      resumen(doc, datos, ancho);
      tabla(doc, datos, ancho);
      pies(doc, datos, ancho);
    },
  );
}

function encabezado(doc: PDFKit.PDFDocument, datos: DatosReporte, ancho: number) {
  const dias = diasEntre(datos.desde, datos.hasta) + 1;
  const y = MARGEN;

  doc.font('Helvetica-Bold').fontSize(10).fillColor(COLORES.acento).text(datos.restaurante, MARGEN, y);
  doc.font('Helvetica-Bold').fontSize(20).fillColor(COLORES.texto).text('Reporte de reservas', MARGEN, y + 16);
  doc
    .font('Helvetica')
    .fontSize(10)
    .fillColor(COLORES.texto)
    .text(
      `Del ${fechaCorta(datos.desde)} al ${fechaCorta(datos.hasta)} (${dias} ${dias === 1 ? 'día' : 'días'})` +
        (datos.estado ? `   Estado: ${TEXTO_ESTADO[datos.estado]}` : ''),
      MARGEN,
      y + 42,
    );

  // Datos de generación, alineados a la derecha
  doc
    .fontSize(8.5)
    .fillColor(COLORES.suave)
    .text(`Generado el ${fechaCorta(datos.generado.fecha)} a las ${datos.generado.hora} (hora de Bolivia)`, MARGEN, y + 20, {
      width: ancho,
      align: 'right',
    })
    .text(`Por: ${datos.generadoPor}`, MARGEN, y + 32, { width: ancho, align: 'right' });

  doc
    .moveTo(MARGEN, y + 62)
    .lineTo(MARGEN + ancho, y + 62)
    .lineWidth(0.75)
    .strokeColor(COLORES.borde)
    .stroke();
  doc.y = y + 76;
}

function resumen(doc: PDFKit.PDFDocument, datos: DatosReporte, ancho: number) {
  const { total, porEstado, tasaAsistencia } = datos.estadisticas;
  const y = doc.y;
  const alto = 52;
  const separacion = 8;

  // Dos indicadores grandes a la izquierda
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

  // Cantidad por estado: cuadrícula de 3 × 2 a la derecha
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

function encabezadoTabla(doc: PDFKit.PDFDocument, ancho: number) {
  const y = doc.y;
  doc.rect(MARGEN, y, ancho, ALTO_FILA + 2).fillColor('#F1F5F9').fill();
  doc.font('Helvetica-Bold').fontSize(8.5).fillColor(COLORES.texto);
  let x = MARGEN;
  for (const c of COLUMNAS) {
    doc.text(c.titulo, x + 5, y + 6, { width: c.ancho - 10, align: c.alinear ?? 'left', lineBreak: false });
    x += c.ancho;
  }
  doc.y = y + ALTO_FILA + 2;
}

function tabla(doc: PDFKit.PDFDocument, datos: DatosReporte, ancho: number) {
  const titulo = datos.estado
    ? `Reservas con estado ${TEXTO_ESTADO[datos.estado].toLowerCase()} (${datos.reservas.length})`
    : `Detalle de reservas (${datos.reservas.length})`;
  doc.font('Helvetica-Bold').fontSize(11).fillColor(COLORES.texto).text(titulo, MARGEN, doc.y);
  doc.y += 6;

  if (datos.reservas.length === 0) {
    doc.font('Helvetica').fontSize(10).fillColor(COLORES.suave).text('No hay reservas en este rango.', MARGEN, doc.y + 4);
    return;
  }

  encabezadoTabla(doc, ancho);
  const limite = () => doc.page.height - MARGEN_INFERIOR;

  datos.reservas.forEach((r, i) => {
    // Si la fila no entra, nueva página con el encabezado de la tabla otra vez
    if (doc.y + ALTO_FILA > limite()) {
      doc.addPage();
      doc.y = MARGEN;
      encabezadoTabla(doc, ancho);
    }
    const y = doc.y;
    if (i % 2 === 1) doc.rect(MARGEN, y, ancho, ALTO_FILA).fillColor(COLORES.fondo).fill();
    doc
      .moveTo(MARGEN, y + ALTO_FILA)
      .lineTo(MARGEN + ancho, y + ALTO_FILA)
      .lineWidth(0.5)
      .strokeColor(COLORES.borde)
      .stroke();

    const celdas = [
      r.codigo ?? '',
      fechaCorta(r.fecha),
      `${r.horaInicio.slice(0, 5)}–${r.horaFin.slice(0, 5)}`,
      r.nombreContacto,
      String(r.personas),
      r.mesa ? String(r.mesa.numero) : '—',
      TEXTO_ESTADO[r.estado],
      TEXTO_ORIGEN[r.origen],
    ];
    doc.font('Helvetica').fontSize(8.5).fillColor(COLORES.texto);
    let x = MARGEN;
    celdas.forEach((texto, j) => {
      const c = COLUMNAS[j];
      doc.text(recortar(doc, texto, c.ancho - 10), x + 5, y + 5, {
        width: c.ancho - 10,
        align: c.alinear ?? 'left',
        lineBreak: false,
      });
      x += c.ancho;
    });
    doc.y = y + ALTO_FILA;
  });
}

// Pie de cada página: nombre del reporte a la izquierda y "Página X de Y" a la derecha
function pies(doc: PDFKit.PDFDocument, datos: DatosReporte, ancho: number) {
  const { start, count } = doc.bufferedPageRange();
  for (let i = start; i < start + count; i++) {
    doc.switchToPage(i);
    const margenOriginal = doc.page.margins.bottom;
    doc.page.margins.bottom = 0; // escribir dentro del margen sin que pdfkit cree otra página
    const y = doc.page.height - 30;
    doc.font('Helvetica').fontSize(8).fillColor(COLORES.suave);
    doc.text(`${datos.restaurante} · Reporte de reservas ${fechaCorta(datos.desde)} – ${fechaCorta(datos.hasta)}`, MARGEN, y, {
      width: ancho,
      lineBreak: false,
    });
    doc.text(`Página ${i - start + 1} de ${count}`, MARGEN, y, { width: ancho, align: 'right', lineBreak: false });
    doc.page.margins.bottom = margenOriginal;
  }
}

// Acorta el texto con "…" para que entre en el ancho de la celda
function recortar(doc: PDFKit.PDFDocument, texto: string, ancho: number) {
  if (doc.widthOfString(texto) <= ancho) return texto;
  let corto = texto;
  while (corto.length > 1 && doc.widthOfString(`${corto}…`) > ancho) corto = corto.slice(0, -1);
  return `${corto.trimEnd()}…`;
}
