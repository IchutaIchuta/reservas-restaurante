import { BadRequestException, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Configuracion } from './configuracion.entity.js';
import { ActualizarConfiguracionDto } from './dto/actualizar-configuracion.dto.js';

const ID_UNICO = 1;

// Valores iniciales que crea el seed
const VALORES_INICIALES = {
  id: ID_UNICO,
  nombreRestaurante: 'Reservas Restaurante',
  horaApertura: '11:00',
  horaCierre: '22:00',
  duracionTurnoMin: 120,
  diasMaximosReserva: 30,
  anticipacionMinimaMin: 60,
  anticipacionCancelacionMin: 120,
  toleranciaMin: 15,
  minutosBloqueo: 5,
};

// "11:30" → 690 minutos desde la medianoche
export function aMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

@Injectable()
export class ConfiguracionService implements OnApplicationBootstrap {
  private readonly logger = new Logger(ConfiguracionService.name);

  constructor(
    @InjectRepository(Configuracion) private readonly repo: Repository<Configuracion>,
  ) {}

  async obtener() {
    const configuracion = await this.repo.findOneBy({ id: ID_UNICO });
    if (!configuracion) {
      // No debería pasar (lo crea el seed), pero así nunca falla
      return this.repo.save(this.repo.create(VALORES_INICIALES));
    }
    return this.formatear(configuracion);
  }

  async actualizar(dto: ActualizarConfiguracionDto) {
    const apertura = aMinutos(dto.horaApertura);
    const cierre = aMinutos(dto.horaCierre);

    if (cierre <= apertura) {
      throw new BadRequestException('La hora de cierre debe ser posterior a la hora de apertura');
    }
    if (cierre - apertura < dto.duracionTurnoMin) {
      throw new BadRequestException(
        `El turno de ${dto.duracionTurnoMin} min no cabe en el horario de atención (${cierre - apertura} min)`,
      );
    }

    await this.repo.save({ id: ID_UNICO, ...dto });
    return this.obtener();
  }

  // PostgreSQL devuelve las horas como "11:00:00"; se muestran como "11:00"
  private formatear(configuracion: Configuracion) {
    return {
      ...configuracion,
      horaApertura: configuracion.horaApertura.slice(0, 5),
      horaCierre: configuracion.horaCierre.slice(0, 5),
    };
  }

  // Seed: crea la fila de configuración si no existe
  async onApplicationBootstrap() {
    if (await this.repo.existsBy({ id: ID_UNICO })) return;
    await this.repo.save(this.repo.create(VALORES_INICIALES));
    this.logger.log('Configuración del restaurante creada con los valores iniciales');
  }
}
