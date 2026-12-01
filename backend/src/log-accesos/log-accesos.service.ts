import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { Request } from 'express';
import { EventoAcceso, LogAcceso } from './log-acceso.entity.js';

@Injectable()
export class LogAccesosService {
  constructor(
    @InjectRepository(LogAcceso) private readonly repo: Repository<LogAcceso>,
  ) {}

  async registrar(
    evento: EventoAcceso,
    correo: string,
    req: Request,
    usuarioId: number | null = null,
  ) {
    await this.repo.save({
      evento,
      correo,
      usuario: usuarioId ? { id: usuarioId } : null,
      ip: obtenerIp(req),
      navegador: resumirNavegador(req.headers['user-agent']),
    });
  }
}

// IP del cliente (si hay un proxy delante, la primera de x-forwarded-for)
function obtenerIp(req: Request): string {
  const cabecera = req.headers['x-forwarded-for'];
  const reenviada = Array.isArray(cabecera) ? cabecera[0] : cabecera;
  let ip = reenviada?.split(',')[0].trim() || req.socket.remoteAddress || 'desconocida';
  if (ip === '::1') ip = '127.0.0.1';
  return ip.replace('::ffff:', '');
}

// Convierte el user-agent en un texto corto, por ejemplo "Chrome 131 / Windows"
export function resumirNavegador(userAgent = ''): string {
  const navegadores: [string, RegExp][] = [
    ['Edge', /Edg\/(\d+)/],
    ['Opera', /OPR\/(\d+)/],
    ['Firefox', /Firefox\/(\d+)/],
    ['Chrome', /Chrome\/(\d+)/],
    ['Safari', /Version\/(\d+).*Safari/],
    ['curl', /curl\/([\d.]+)/],
    ['Postman', /PostmanRuntime\/([\d.]+)/],
  ];
  const sistemas: [string, RegExp][] = [
    ['Windows', /Windows/],
    ['Android', /Android/],
    ['iOS', /iPhone|iPad/],
    ['macOS', /Mac OS X/],
    ['Linux', /Linux/],
  ];

  let navegador = 'Desconocido';
  for (const [nombre, regex] of navegadores) {
    const coincidencia = userAgent.match(regex);
    if (coincidencia) {
      navegador = `${nombre} ${coincidencia[1]}`;
      break;
    }
  }
  const sistema = sistemas.find(([, regex]) => regex.test(userAgent))?.[0] ?? 'Desconocido';
  return `${navegador} / ${sistema}`.slice(0, 120);
}
