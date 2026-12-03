import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { createHash, randomUUID } from 'node:crypto';
import svgCaptcha from 'svg-captcha';
import { Captcha } from './captcha.entity.js';

const DURACION_MINUTOS = 5;
const PATRON_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// El texto se guarda como hash, usando el id como "sal" (dos CAPTCHA con el mismo texto tienen hashes distintos)
function hashTexto(id: string, texto: string) {
  return createHash('sha256').update(`${id}:${texto.trim().toLowerCase()}`).digest('hex');
}

// CAPTCHA del login, guardado en PostgreSQL (tabla captchas) para que funcione con varias réplicas
@Injectable()
export class CaptchaService {
  private readonly logger = new Logger(CaptchaService.name);

  constructor(
    @InjectRepository(Captcha) private readonly repo: Repository<Captcha>,
    private readonly config: ConfigService,
  ) {}

  async generar() {
    // Limpieza: borra los vencidos (usados o no) cada vez que se pide uno nuevo
    await this.repo.delete({ expiraEn: LessThan(new Date()) });

    const captcha = svgCaptcha.create({
      size: 5,
      noise: 2,
      color: true,
      background: '#f3f4f6',
      ignoreChars: '0oO1lIi', // evita caracteres que se confunden
    });
    const id = randomUUID();
    await this.repo.insert({
      id,
      textoHash: hashTexto(id, captcha.text),
      expiraEn: new Date(Date.now() + DURACION_MINUTOS * 60 * 1000),
    });

    // Solo para probar con curl en desarrollo (nunca activarlo en producción)
    if (this.config.get('CAPTCHA_MOSTRAR_EN_CONSOLA') === 'true') {
      this.logger.debug(`CAPTCHA ${id} = ${captcha.text}`);
    }

    return { id, svg: captcha.data };
  }

  // Devuelve true si el texto es correcto. Un CAPTCHA se puede usar UNA sola vez, acierte o no.
  // El UPDATE ... WHERE usado = false es atómico: si dos pods reciben el mismo id a la vez, solo uno lo marca.
  async validar(id: string, texto: string): Promise<boolean> {
    if (!PATRON_UUID.test(id)) return false;
    const resultado = await this.repo
      .createQueryBuilder()
      .update(Captcha)
      .set({ usado: true })
      .where('id = :id AND usado = false AND expira_en > now()', { id })
      .returning(['textoHash'])
      .execute();
    const fila = (resultado.raw as { texto_hash: string }[])[0];
    return Boolean(fila) && fila.texto_hash === hashTexto(id, texto);
  }
}
