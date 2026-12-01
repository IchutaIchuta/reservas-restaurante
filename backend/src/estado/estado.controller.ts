import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';

@ApiTags('Estado')
@Controller('estado')
export class EstadoController {
  constructor(private readonly dataSource: DataSource) {}

  @Get()
  @ApiOperation({ summary: 'Verifica que la API y la base de datos estén funcionando' })
  async verificar() {
    let baseDatos = 'ok';
    try {
      await this.dataSource.query('SELECT 1');
    } catch {
      baseDatos = 'error';
    }

    return {
      api: 'ok',
      baseDatos,
      mensaje:
        baseDatos === 'ok'
          ? 'La API y la base de datos funcionan correctamente'
          : 'La API funciona, pero no hay conexión con la base de datos',
      fecha: new Date().toISOString(),
    };
  }
}
