import PDFDocument from 'pdfkit';

// Colores del sistema (mismos tokens que el frontend, CLAUDE.md sección 12)
export const COLORES = {
  texto: '#1E293B',
  suave: '#64748B',
  borde: '#E2E8F0',
  fondo: '#F8FAFC',
  acento: '#C2410C',
  acentoSuave: '#FFF7ED',
};

export const TEXTO_ESTADO: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  CONFIRMADA: 'Confirmada',
  RECHAZADA: 'Rechazada',
  CANCELADA: 'Cancelada',
  ASISTIO: 'Asistió',
  NO_ASISTIO: 'No asistió',
};

export const TEXTO_ORIGEN: Record<string, string> = { ONLINE: 'En línea', TELEFONO: 'Teléfono' };

// Crea un documento pdfkit y devuelve una promesa con el PDF completo en memoria
export function crearPdf(opciones: PDFKit.PDFDocumentOptions, dibujar: (doc: PDFKit.PDFDocument) => void) {
  return new Promise<Buffer>((resolver, rechazar) => {
    const doc = new PDFDocument({ ...opciones, info: { Producer: 'Reservas Restaurante', ...opciones.info } });
    const partes: Buffer[] = [];
    doc.on('data', (parte: Buffer) => partes.push(parte));
    doc.on('end', () => resolver(Buffer.concat(partes)));
    doc.on('error', rechazar);
    try {
      dibujar(doc);
      doc.end();
    } catch (error) {
      rechazar(error);
    }
  });
}

// "2026-12-05" → "sábado, 5 de diciembre de 2026" (sin depender de la zona del servidor)
export function fechaLarga(fecha: string) {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString('es-BO', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// "2026-12-05" → "05/12/2026"
export const fechaCorta = (fecha: string) => fecha.split('-').reverse().join('/');

export const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

