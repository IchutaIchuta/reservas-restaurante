import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import svgCaptcha from 'svg-captcha';

const DURACION_MS = 5 * 60 * 1000; // 5 minutos

@Injectable()
export class CaptchaService {
  private readonly logger = new Logger(CaptchaService.name);

  // Los CAPTCHA se guardan en memoria: id → { texto, expira }
  private readonly captchas = new Map<string, { texto: string; expira: number }>();

  constructor(private readonly config: ConfigService) {}

  generar() {
    this.limpiarVencidos();

    const captcha = svgCaptcha.create({
      size: 5,
      noise: 2,
      color: true,
      background: '#f3f4f6',
      ignoreChars: '0oO1lIi', // evita caracteres que se confunden
    });
    const id = randomUUID();
    this.captchas.set(id, { texto: captcha.text.toLowerCase(), expira: Date.now() + DURACION_MS });

    // Solo para probar con curl en desarrollo (nunca activarlo en producción)
    if (this.config.get('CAPTCHA_MOSTRAR_EN_CONSOLA') === 'true') {
      this.logger.debug(`CAPTCHA ${id} = ${captcha.text}`);
    }

    return { id, svg: captcha.data };
  }

  // Devuelve true si el texto es correcto. El CAPTCHA se borra siempre: es de un solo uso
  validar(id: string, texto: string): boolean {
    const guardado = this.captchas.get(id);
    this.captchas.delete(id);
    if (!guardado || guardado.expira < Date.now()) return false;
    return guardado.texto === texto.trim().toLowerCase();
  }

  private limpiarVencidos() {
    const ahora = Date.now();
    for (const [id, captcha] of this.captchas) {
      if (captcha.expira < ahora) this.captchas.delete(id);
    }
  }
}
