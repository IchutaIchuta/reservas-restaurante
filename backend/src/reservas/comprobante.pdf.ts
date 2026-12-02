import { Reserva } from './reserva.entity.js';
import { duracionLegible } from './reglas-reserva.service.js';
import { Ahora, aMinutos } from '../comun/zona-horaria.js';
import { COLORES, crearPdf, fechaCorta, fechaLarga, mayuscula } from '../comun/pdf.js';

interface DatosComprobante {
  restaurante: string;
  reserva: Reserva;
  toleranciaMin: number;
  anticipacionCancelacionMin: number;
  generado: Ahora;
}

// Media carta vertical: 5,5 × 8,5 pulgadas
const ANCHO = 396;
const ALTO = 612;
const MARGEN = 32;

// Comprobante de una reserva CONFIRMADA, para mostrar al llegar al restaurante
export function generarComprobantePdf(datos: DatosComprobante) {
  const { reserva } = datos;
  return crearPdf(
    {
      size: [ANCHO, ALTO],
      margins: { top: MARGEN, left: MARGEN, right: MARGEN, bottom: 0 },
      info: { Title: `Comprobante ${reserva.codigo}` },
    },
    (doc) => {
      const ancho = ANCHO - MARGEN * 2;

      // Franja superior con el nombre del restaurante
      doc.rect(0, 0, ANCHO, 6).fillColor(COLORES.acento).fill();
      doc.font('Helvetica-Bold').fontSize(13).fillColor(COLORES.texto).text(datos.restaurante, MARGEN, 30, { width: ancho });
      doc.font('Helvetica').fontSize(9).fillColor(COLORES.suave).text('Comprobante de reserva', MARGEN, 48);

      // Código grande
      doc.roundedRect(MARGEN, 72, ancho, 82, 6).fillColor(COLORES.fondo).fill();
      doc.font('Helvetica').fontSize(8.5).fillColor(COLORES.suave).text('Código de reserva', MARGEN, 84, { width: ancho, align: 'center' });
      doc
        .font('Helvetica-Bold')
        .fontSize(30)
        .fillColor(COLORES.texto)
        .text(reserva.codigo ?? '', MARGEN, 98, { width: ancho, align: 'center', characterSpacing: 1.5 });
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#15803D').text('Confirmada', MARGEN, 134, { width: ancho, align: 'center' });

      // Datos de la reserva
      const inicio = reserva.horaInicio.slice(0, 5);
      const fin = reserva.horaFin.slice(0, 5);
      const duracion = aMinutos(fin) - aMinutos(inicio);
      const filas: [string, string][] = [
        ['Cliente', reserva.nombreContacto],
        ['Celular', reserva.celularContacto ?? '—'],
        ['Fecha', mayuscula(fechaLarga(reserva.fecha))],
        ['Horario', `De ${inicio} a ${fin} (${duracionLegible(duracion)})`],
        ['Personas', `${reserva.personas} ${reserva.personas === 1 ? 'persona' : 'personas'}`],
        ['Mesa', reserva.mesa ? `Mesa ${reserva.mesa.numero}, ${reserva.mesa.ubicacion}` : '—'],
      ];
      if (reserva.observacion) filas.push(['Observación', reserva.observacion]);

      let y = 172;
      const anchoEtiqueta = 82;
      for (const [etiqueta, valor] of filas) {
        doc.font('Helvetica').fontSize(9).fillColor(COLORES.suave).text(etiqueta, MARGEN, y, { width: anchoEtiqueta });
        doc.font('Helvetica-Bold').fontSize(10).fillColor(COLORES.texto);
        const alto = doc.heightOfString(valor, { width: ancho - anchoEtiqueta });
        doc.text(valor, MARGEN + anchoEtiqueta, y - 1, { width: ancho - anchoEtiqueta });
        y += Math.max(alto, 12) + 10;
        doc.moveTo(MARGEN, y - 5).lineTo(MARGEN + ancho, y - 5).lineWidth(0.5).strokeColor(COLORES.borde).stroke();
      }

      // Reglas (leídas de la configuración)
      y += 8;
      const reglas = [
        `Tolerancia de llegada: ${datos.toleranciaMin} minutos. Pasado ese tiempo, la reserva puede marcarse como no asistida y la mesa liberarse.`,
        `Puedes cancelar desde "Mis reservas" hasta ${duracionLegible(datos.anticipacionCancelacionMin)} antes de la hora reservada.`,
        'Presenta este código al llegar al restaurante.',
      ];
      doc.font('Helvetica').fontSize(8.5);
      const altoReglas = reglas.reduce((suma, r) => suma + doc.heightOfString(r, { width: ancho - 38 }) + 5, 0);
      doc.roundedRect(MARGEN, y, ancho, altoReglas + 30, 6).fillColor(COLORES.acentoSuave).fill();
      doc.rect(MARGEN, y, 3, altoReglas + 30).fillColor(COLORES.acento).fill();
      doc.font('Helvetica-Bold').fontSize(9).fillColor(COLORES.texto).text('Ten en cuenta', MARGEN + 14, y + 10);
      let yRegla = y + 25;
      doc.font('Helvetica').fontSize(8.5).fillColor(COLORES.texto);
      for (const regla of reglas) {
        // Viñeta aparte para que las líneas siguientes queden alineadas con el texto
        doc.text('•', MARGEN + 14, yRegla);
        doc.text(regla, MARGEN + 24, yRegla, { width: ancho - 38 });
        yRegla += doc.heightOfString(regla, { width: ancho - 38 }) + 5;
      }

      // Pie
      doc
        .font('Helvetica')
        .fontSize(7.5)
        .fillColor(COLORES.suave)
        .text(
          `Generado el ${fechaCorta(datos.generado.fecha)} a las ${datos.generado.hora} (hora de Bolivia)`,
          MARGEN,
          ALTO - 34,
          { width: ancho, align: 'center', lineBreak: false },
        );
    },
  );
}
