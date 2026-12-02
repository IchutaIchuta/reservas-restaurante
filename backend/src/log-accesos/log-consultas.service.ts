import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { EventoAcceso, LogAcceso } from './log-acceso.entity.js';
import { Usuario } from '../usuarios/usuario.entity.js';
import { ConfiguracionService } from '../configuracion/configuracion.service.js';
import { ZONA_HORARIA, ahora, enZona, esFechaValida, fechaHoy } from '../comun/zona-horaria.js';
import { FiltrosLogDto, ListarLogDto } from './dto/listar-log.dto.js';
import { generarLogPdf } from './log.pdf.js';

const LIMITE_POR_DEFECTO = 20;
// El PDF lista como máximo estos registros (los más recientes) para no generar archivos enormes
export const MAXIMO_FILAS_PDF = 3000;

// Consultas del visor del log de accesos (ADMIN). El registro de eventos está en LogAccesosService.
@Injectable()
export class LogConsultasService {
  constructor(
    @InjectRepository(LogAcceso) private readonly repo: Repository<LogAcceso>,
    @InjectRepository(Usuario) private readonly usuariosRepo: Repository<Usuario>,
    private readonly configuracionService: ConfiguracionService,
  ) {}

  // Lista paginada, del más reciente al más antiguo, con el total para el paginador
  async listar(filtros: ListarLogDto) {
    const page = filtros.page ?? 1;
    const limit = filtros.limit ?? LIMITE_POR_DEFECTO;
    const [registros, total] = await this.consulta(filtros)
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return {
      datos: registros.map(formatear),
      total,
      page,
      limit,
      totalPaginas: Math.max(1, Math.ceil(total / limit)),
    };
  }

  // Indicadores: ingresos de hoy (hora de Bolivia), fallidos y bloqueos de las últimas 24 h, cuentas bloqueadas ahora
  async resumen() {
    const contar = (evento: EventoAcceso, desde: string, parametros: Record<string, unknown>) =>
      this.repo
        .createQueryBuilder('l')
        .where('l.evento = :evento', { evento })
        .andWhere(`l.fechaHora >= ${desde}`, parametros)
        .getCount();

    const inicioDeHoy = '(CAST(:hoy AS date)::timestamp AT TIME ZONE :zona)';
    const hace24h = "now() - interval '24 hours'";
    const [ingresosHoy, intentosFallidos24h, bloqueos24h, cuentasBloqueadas] = await Promise.all([
      contar(EventoAcceso.INGRESO, inicioDeHoy, { hoy: fechaHoy(), zona: ZONA_HORARIA }),
      contar(EventoAcceso.INTENTO_FALLIDO, hace24h, {}),
      contar(EventoAcceso.BLOQUEO, hace24h, {}),
      this.usuariosRepo.createQueryBuilder('u').where('u.bloqueadoHasta > now()').getCount(),
    ]);
    return { ingresosHoy, intentosFallidos24h, bloqueos24h, cuentasBloqueadas };
  }

  // PDF del log filtrado (sin paginación, hasta MAXIMO_FILAS_PDF registros)
  async pdf(filtros: FiltrosLogDto, generadoPor: string) {
    const [[registros, total], config] = await Promise.all([
      this.consulta(filtros).take(MAXIMO_FILAS_PDF).getManyAndCount(),
      this.configuracionService.obtener(),
    ]);
    const pdf = await generarLogPdf({
      restaurante: config.nombreRestaurante,
      filtros,
      registros: registros.map(formatear),
      total,
      generado: ahora(),
      generadoPor,
    });
    const rango = filtros.desde || filtros.hasta ? `-${filtros.desde ?? 'inicio'}-a-${filtros.hasta ?? 'hoy'}` : '';
    return { pdf, nombre: `log-accesos${rango}.pdf` };
  }

  // Consulta con los filtros, ordenada del más reciente al más antiguo
  private consulta(filtros: FiltrosLogDto): SelectQueryBuilder<LogAcceso> {
    if (filtros.desde && !esFechaValida(filtros.desde)) throw new BadRequestException('La fecha "desde" no existe');
    if (filtros.hasta && !esFechaValida(filtros.hasta)) throw new BadRequestException('La fecha "hasta" no existe');
    if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) {
      throw new BadRequestException('La fecha "desde" no puede ser posterior a "hasta"');
    }

    const consulta = this.repo
      .createQueryBuilder('l')
      .leftJoinAndSelect('l.usuario', 'u')
      .orderBy('l.fechaHora', 'DESC')
      .addOrderBy('l.id', 'DESC');

    if (filtros.buscar) {
      // Sin distinguir mayúsculas ni tildes: "maria" encuentra "María"
      const sinTildes = (expr: string) => `translate(lower(${expr}), 'áéíóúüñ', 'aeiouun')`;
      consulta.andWhere(`(${sinTildes('l.correo')} LIKE ${sinTildes(':texto')} OR ${sinTildes('u.nombreCompleto')} LIKE ${sinTildes(':texto')})`, {
        texto: `%${filtros.buscar}%`,
      });
    }
    if (filtros.evento) consulta.andWhere('l.evento = :evento', { evento: filtros.evento });
    if (filtros.ip) consulta.andWhere('l.ip ILIKE :ip', { ip: `%${filtros.ip}%` });
    // Los días se interpretan en la hora de Bolivia: desde las 00:00 de "desde" hasta antes de las 00:00 del día siguiente a "hasta"
    if (filtros.desde) {
      consulta.andWhere('l.fechaHora >= (CAST(:desde AS date)::timestamp AT TIME ZONE :zona)', {
        desde: filtros.desde,
        zona: ZONA_HORARIA,
      });
    }
    if (filtros.hasta) {
      consulta.andWhere('l.fechaHora < ((CAST(:hasta AS date) + 1)::timestamp AT TIME ZONE :zona)', {
        hasta: filtros.hasta,
        zona: ZONA_HORARIA,
      });
    }
    return consulta;
  }
}

export type RegistroLog = ReturnType<typeof formatear>;

// Registro para el frontend: fecha y hora ya en la hora de Bolivia, usuario resumido (sin datos sensibles)
function formatear(l: LogAcceso) {
  const { fecha, hora } = enZona(l.fechaHora);
  return {
    id: l.id,
    fechaHora: l.fechaHora,
    fecha,
    hora,
    evento: l.evento,
    correo: l.correo,
    usuario: l.usuario ? { id: l.usuario.id, nombreCompleto: l.usuario.nombreCompleto, rol: l.usuario.rol } : null,
    ip: l.ip,
    navegador: l.navegador,
  };
}
