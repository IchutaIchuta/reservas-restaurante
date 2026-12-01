import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

@Injectable()
export class CorreoService {
  private readonly logger = new Logger(CorreoService.name);

  constructor(private readonly config: ConfigService) {}

  async enviarRecuperacion(destino: string, nombre: string, enlace: string) {
    const usuario = this.config.get<string>('CORREO_USUARIO');
    const password = this.config.get<string>('CORREO_PASSWORD');

    // Sin credenciales (desarrollo): se muestra el enlace en la consola
    if (!usuario || !password) {
      this.logger.warn(`Sin credenciales de correo. Enlace de recuperación para ${destino}:`);
      this.logger.warn(enlace);
      return;
    }

    // Gmail con "contraseña de aplicación"
    const transporte = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: usuario, pass: password },
    });

    await transporte.sendMail({
      from: `"Reservas Restaurante" <${usuario}>`,
      to: destino,
      subject: 'Recupera tu contraseña',
      html: `
        <p>Hola ${nombre},</p>
        <p>Recibimos una solicitud para cambiar tu contraseña. Haz clic en el enlace (vence en 15 minutos):</p>
        <p><a href="${enlace}">${enlace}</a></p>
        <p>Si no fuiste tú, ignora este correo.</p>
      `,
    });
  }
}
