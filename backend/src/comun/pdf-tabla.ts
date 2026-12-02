import { Ahora } from './zona-horaria.js';
import { COLORES, fechaCorta } from './pdf.js';

// Piezas comunes de los reportes PDF en tabla (reservas y log de accesos), para que tengan el mismo estilo:
// encabezado, tabla con el encabezado repetido en cada página y pie "Página X de Y".
// El documento debe crearse con bufferPages: true y márgenes de 40.

export const MARGEN = 40;
const ALTO_FILA = 18;
const MARGEN_INFERIOR = 50; // espacio reservado para el pie

export interface Columna {
  titulo: string;
  ancho: number;
  alinear?: 'left' | 'right' | 'center';
}

export function anchoUtil(doc: PDFKit.PDFDocument) {
  return doc.page.width - MARGEN * 2;
}

// Nombre del restaurante, título, subtítulo (rango y filtros) y, a la derecha, cuándo y quién lo generó
export function dibujarEncabezado(
  doc: PDFKit.PDFDocument,
  datos: { restaurante: string; titulo: string; subtitulo: string; generado: Ahora; generadoPor: string },
) {
  const ancho = anchoUtil(doc);
  const y = MARGEN;

  doc.font('Helvetica-Bold').fontSize(10).fillColor(COLORES.acento).text(datos.restaurante, MARGEN, y);
  doc.font('Helvetica-Bold').fontSize(20).fillColor(COLORES.texto).text(datos.titulo, MARGEN, y + 16);
  doc.font('Helvetica').fontSize(10).fillColor(COLORES.texto).text(datos.subtitulo, MARGEN, y + 42, { width: ancho - 190 });

  doc
    .fontSize(8.5)
    .fillColor(COLORES.suave)
    .text(`Generado el ${fechaCorta(datos.generado.fecha)} a las ${datos.generado.hora} (hora de Bolivia)`, MARGEN, y + 20, {
      width: ancho,
      align: 'right',
    })
    .text(`Por: ${datos.generadoPor}`, MARGEN, y + 32, { width: ancho, align: 'right' });

  const yLinea = Math.max(y + 62, doc.y + 8);
  doc.moveTo(MARGEN, yLinea).lineTo(MARGEN + ancho, yLinea).lineWidth(0.75).strokeColor(COLORES.borde).stroke();
  doc.y = yLinea + 14;
}

// Recuadros de indicadores en una fila: [{ valor: '93', etiqueta: 'Reservas' }, ...]
export function dibujarIndicadores(doc: PDFKit.PDFDocument, indicadores: { valor: string; etiqueta: string }[]) {
  const ancho = anchoUtil(doc);
  const separacion = 8;
  const anchoCaja = (ancho - separacion * (indicadores.length - 1)) / indicadores.length;
  const y = doc.y;
  const alto = 50;
  indicadores.forEach((ind, i) => {
    const x = MARGEN + i * (anchoCaja + separacion);
    doc.roundedRect(x, y, anchoCaja, alto, 4).fillColor(COLORES.fondo).fill();
    doc.font('Helvetica-Bold').fontSize(16).fillColor(COLORES.texto).text(ind.valor, x + 10, y + 9, { width: anchoCaja - 20 });
    doc.font('Helvetica').fontSize(8).fillColor(COLORES.suave).text(ind.etiqueta, x + 10, y + 32, { width: anchoCaja - 20 });
  });
  doc.y = y + alto + 18;
}

function encabezadoTabla(doc: PDFKit.PDFDocument, columnas: Columna[]) {
  const y = doc.y;
  doc.rect(MARGEN, y, anchoUtil(doc), ALTO_FILA + 2).fillColor('#F1F5F9').fill();
  doc.font('Helvetica-Bold').fontSize(8.5).fillColor(COLORES.texto);
  let x = MARGEN;
  for (const c of columnas) {
    doc.text(c.titulo, x + 5, y + 6, { width: c.ancho - 10, align: c.alinear ?? 'left', lineBreak: false });
    x += c.ancho;
  }
  doc.y = y + ALTO_FILA + 2;
}

// Tabla con filas alternadas; si una fila no entra, nueva página con el encabezado otra vez
export function dibujarTabla(
  doc: PDFKit.PDFDocument,
  datos: { titulo: string; columnas: Columna[]; filas: string[][]; textoVacio: string },
) {
  const ancho = anchoUtil(doc);
  doc.font('Helvetica-Bold').fontSize(11).fillColor(COLORES.texto).text(datos.titulo, MARGEN, doc.y);
  doc.y += 6;

  if (datos.filas.length === 0) {
    doc.font('Helvetica').fontSize(10).fillColor(COLORES.suave).text(datos.textoVacio, MARGEN, doc.y + 4);
    return;
  }

  encabezadoTabla(doc, datos.columnas);
  datos.filas.forEach((celdas, i) => {
    if (doc.y + ALTO_FILA > doc.page.height - MARGEN_INFERIOR) {
      doc.addPage();
      doc.y = MARGEN;
      encabezadoTabla(doc, datos.columnas);
    }
    const y = doc.y;
    if (i % 2 === 1) doc.rect(MARGEN, y, ancho, ALTO_FILA).fillColor(COLORES.fondo).fill();
    doc.moveTo(MARGEN, y + ALTO_FILA).lineTo(MARGEN + ancho, y + ALTO_FILA).lineWidth(0.5).strokeColor(COLORES.borde).stroke();

    doc.font('Helvetica').fontSize(8.5).fillColor(COLORES.texto);
    let x = MARGEN;
    celdas.forEach((texto, j) => {
      const c = datos.columnas[j];
      doc.text(recortar(doc, texto, c.ancho - 10), x + 5, y + 5, { width: c.ancho - 10, align: c.alinear ?? 'left', lineBreak: false });
      x += c.ancho;
    });
    doc.y = y + ALTO_FILA;
  });
}

// Pie de cada página: texto a la izquierda y "Página X de Y" a la derecha
export function dibujarPies(doc: PDFKit.PDFDocument, texto: string) {
  const ancho = anchoUtil(doc);
  const { start, count } = doc.bufferedPageRange();
  for (let i = start; i < start + count; i++) {
    doc.switchToPage(i);
    const margenOriginal = doc.page.margins.bottom;
    doc.page.margins.bottom = 0; // escribir dentro del margen sin que pdfkit cree otra página
    const y = doc.page.height - 30;
    doc.font('Helvetica').fontSize(8).fillColor(COLORES.suave);
    doc.text(texto, MARGEN, y, { width: ancho - 80, lineBreak: false });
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
