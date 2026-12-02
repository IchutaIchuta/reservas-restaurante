import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reserva } from '../reservas/reserva.entity.js';
import { EstadoReserva, OrigenReserva } from '../reservas/reserva.enums.js';
import { ConfiguracionService } from '../configuracion/configuracion.service.js';
import { aMinutos, ahora, diasEntre, esFechaValida, sumarDias } from '../comun/zona-horaria.js';
import { generarReportePdf } from './reporte.pdf.js';

export const MAXIMO_DIAS_RANGO = 366;

// Estados en los que la reserva usó (o tiene asignada) una mesa
const ESTADOS_CON_MESA = [EstadoReserva.CONFIRMADA, EstadoReserva.ASISTIO, EstadoReserva.NO_ASISTIO];

@Injectable()
export class ReportesService {
  constructor(
    @InjectRepository(Reserva) private readonly repo: Repository<Reserva>,
    private readonly configuracionService: ConfiguracionService,
  ) {}

  // Estadísticas de un rango de fechas (gráficos de la página Reportes y del Inicio)
  async estadisticas(desde: string, hasta: string) {
    this.validarRango(desde, hasta);
    const config = await this.configuracionService.obtener();
    const enRango = () => this.repo.createQueryBuilder('r').where('r.fecha BETWEEN :desde AND :hasta', { desde, hasta });

    const [porEstadoFilas, porDiaFilas, porHoraFilas, porOrigenFilas, promedio, mesasFilas] = await Promise.all([
      enRango().select('r.estado', 'clave').addSelect('COUNT(*)', 'total').groupBy('r.estado').getRawMany<Fila>(),
      enRango().select("TO_CHAR(r.fecha, 'YYYY-MM-DD')", 'clave').addSelect('COUNT(*)', 'total').groupBy('r.fecha').getRawMany<Fila>(),
      enRango()
        .select('EXTRACT(HOUR FROM r.horaInicio)::int', 'clave')
        .addSelect('COUNT(*)', 'total')
        .groupBy('clave')
        .getRawMany<Fila>(),
      enRango().select('r.origen', 'clave').addSelect('COUNT(*)', 'total').groupBy('r.origen').getRawMany<Fila>(),
      enRango().select('AVG(r.personas)', 'promedio').getRawOne<{ promedio: string | null }>(),
      enRango()
        .innerJoin('r.mesa', 'm')
        .andWhere('r.estado IN (:...estados)', { estados: ESTADOS_CON_MESA })
        .select('m.id', 'id')
        .addSelect('m.numero', 'numero')
        .addSelect('m.ubicacion', 'ubicacion')
        .addSelect('COUNT(*)', 'reservas')
        .addSelect('SUM(r.personas)', 'personas')
        .groupBy('m.id')
        .orderBy('reservas', 'DESC')
        .addOrderBy('m.numero', 'ASC')
        .limit(5)
        .getRawMany<{ id: number; numero: number; ubicacion: string; reservas: string; personas: string }>(),
    ]);

    // Por estado: siempre los 6, con 0 si no hay
    const contar = (filas: Fila[]) => new Map(filas.map((f) => [String(f.clave), Number(f.total)]));
    const estados = contar(porEstadoFilas);
    const porEstado = Object.values(EstadoReserva).map((estado) => ({ estado, total: estados.get(estado) ?? 0 }));
    const total = porEstado.reduce((suma, e) => suma + e.total, 0);

    // Por día: todos los días del rango, con 0 los que no tienen reservas
    const dias = contar(porDiaFilas);
    const porDia = Array.from({ length: diasEntre(desde, hasta) + 1 }, (_, i) => {
      const fecha = sumarDias(desde, i);
      return { fecha, total: dias.get(fecha) ?? 0 };
    });

    // Por hora de inicio: cada hora del horario de atención (más alguna fuera de él, si la hubiera)
    const horas = contar(porHoraFilas);
    const primera = Math.floor(aMinutos(config.horaApertura) / 60);
    const ultima = Math.floor((aMinutos(config.horaCierre) - config.duracionTurnoMin) / 60);
    const todasLasHoras = new Set<number>([...horas.keys()].map(Number));
    for (let h = primera; h <= ultima; h++) todasLasHoras.add(h);
    const porHora = [...todasLasHoras]
      .sort((a, b) => a - b)
      .map((h) => ({ hora: `${String(h).padStart(2, '0')}:00`, total: horas.get(String(h)) ?? 0 }));

    const origenes = contar(porOrigenFilas);
    const porOrigen = Object.values(OrigenReserva).map((origen) => ({ origen, total: origenes.get(origen) ?? 0 }));

    const asistio = estados.get(EstadoReserva.ASISTIO) ?? 0;
    const noAsistio = estados.get(EstadoReserva.NO_ASISTIO) ?? 0;

    return {
      desde,
      hasta,
      total,
      porEstado,
      porDia,
      porHora,
      porOrigen,
      // ASISTIO / (ASISTIO + NO_ASISTIO), en porcentaje con un decimal; null si no hay ninguna
      tasaAsistencia: asistio + noAsistio > 0 ? redondear((asistio / (asistio + noAsistio)) * 100) : null,
      promedioPersonas: promedio?.promedio ? redondear(Number(promedio.promedio)) : null,
      mesasMasUsadas: mesasFilas.map((m) => ({
        id: Number(m.id),
        numero: Number(m.numero),
        ubicacion: m.ubicacion,
        reservas: Number(m.reservas),
        personas: Number(m.personas),
      })),
    };
  }

  // PDF del reporte: resumen del rango completo + tabla (filtrada por estado si se pide)
  async reportePdf(desde: string, hasta: string, estado: EstadoReserva | undefined, generadoPor: string) {
    const [estadisticas, config] = await Promise.all([
      this.estadisticas(desde, hasta),
      this.configuracionService.obtener(),
    ]);

    const consulta = this.repo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.mesa', 'm')
      .where('r.fecha BETWEEN :desde AND :hasta', { desde, hasta })
      .orderBy('r.fecha', 'ASC')
      .addOrderBy('r.horaInicio', 'ASC')
      .addOrderBy('r.id', 'ASC');
    if (estado) consulta.andWhere('r.estado = :estado', { estado });
    const reservas = await consulta.getMany();

    const momento = ahora();
    const pdf = await generarReportePdf({
      restaurante: config.nombreRestaurante,
      desde,
      hasta,
      estado,
      generado: momento,
      generadoPor,
      estadisticas,
      reservas,
    });
    const nombre = `reporte-reservas-${desde}-a-${hasta}${estado ? `-${estado.toLowerCase()}` : ''}.pdf`;
    return { pdf, nombre };
  }

  private validarRango(desde: string, hasta: string) {
    if (!esFechaValida(desde)) throw new BadRequestException('La fecha "desde" no existe');
    if (!esFechaValida(hasta)) throw new BadRequestException('La fecha "hasta" no existe');
    if (desde > hasta) throw new BadRequestException('La fecha "desde" no puede ser posterior a "hasta"');
    const dias = diasEntre(desde, hasta) + 1;
    if (dias > MAXIMO_DIAS_RANGO) {
      throw new BadRequestException(`El rango puede tener como máximo ${MAXIMO_DIAS_RANGO} días (elegiste ${dias})`);
    }
  }
}

interface Fila {
  clave: string | number;
  total: string;
}

const redondear = (n: number) => Math.round(n * 10) / 10;
