// Datos de demostración para los reportes: npm run seed:demo
// Contra la base de Neon: npm run seed:demo:produccion (lee DATABASE_URL de backend/.env.produccion)
//
// Crea 10 clientes de prueba y unas 120 reservas repartidas entre los últimos 30 días
// y los próximos 7 (en la hora de Bolivia), con estados, horarios y orígenes realistas
// y sin choques de mesa. NO se ejecuta al arrancar el backend.
//
// Se puede ejecutar varias veces sin duplicar: los clientes demo se crean solo si no
// existen, y las reservas demo anteriores se borran y se vuelven a generar (las fechas
// se recalculan desde hoy). Usa una semilla fija, así cada ejecución genera los mismos datos.
//
// Clientes demo: correos cliente1@demo.com … cliente10@demo.com, contraseña "Cliente2026!".
// Recepción demo: recepcion@demo.com, contraseña "Recepcion2026!" (registra las reservas telefónicas demo).
import pg from 'pg';
import bcrypt from 'bcrypt';

const ZONA = process.env.ZONA_HORARIA || 'America/La_Paz';
const PASSWORD_DEMO = 'Cliente2026!';
const PASSWORD_RECEPCION_DEMO = 'Recepcion2026!';
const TOTAL_RESERVAS = 120;
const DIAS_ATRAS = 30;
const DIAS_ADELANTE = 7;
// Celulares de las reservas telefónicas demo (sirven para reconocerlas y borrarlas)
const PREFIJO_CELULAR_TELEFONO = '6990';

const CLIENTES = [
  'Ana Gutiérrez', 'Bruno Mamani', 'Carla Quispe', 'Diego Flores', 'Elena Choque',
  'Fernando Rojas', 'Gabriela Vargas', 'Hugo Condori', 'Isabel Torrez', 'Javier Limachi',
];
const NOMBRES_TELEFONO = [
  'Marco Apaza', 'Lucía Huanca', 'Raúl Céspedes', 'Patricia Ticona', 'Óscar Medina',
  'Rosa Calle', 'Andrés Paredes', 'Silvia Mendoza', 'Tomás Villca', 'Natalia Ortiz',
  'Pablo Aliaga', 'Verónica Cruz',
];
const OBSERVACIONES = [
  'Cumpleaños', 'Silla para bebé', 'Aniversario', 'Mesa cerca de la ventana',
  'Reunión de trabajo', 'Una persona en silla de ruedas', 'Prefiere terraza',
];

// ---------- Aleatorio con semilla (mulberry32): mismos datos en cada ejecución ----------
let semilla = 20261201;
function aleatorio() {
  semilla = (semilla + 0x6d2b79f5) | 0;
  let t = semilla;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const elegir = (lista) => lista[Math.floor(aleatorio() * lista.length)];
// [[valor, peso], ...]
function elegirPonderado(opciones) {
  const total = opciones.reduce((s, [, peso]) => s + peso, 0);
  let r = aleatorio() * total;
  for (const [valor, peso] of opciones) {
    if ((r -= peso) < 0) return valor;
  }
  return opciones[opciones.length - 1][0];
}

// ---------- Fechas y horas en la zona del restaurante ----------
function ahora() {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date()).map((p) => [p.type, p.value]),
  );
  return { fecha: `${partes.year}-${partes.month}-${partes.day}`, minutos: Number(partes.hour) * 60 + Number(partes.minute) };
}
function sumarDias(fecha, dias) {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}
const aMinutos = (hora) => {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
};
const aHora = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const diaSemana = (fecha) => new Date(`${fecha}T12:00:00Z`).getUTCDay(); // 0 = domingo

async function main() {
  // En la nube (Neon) se usa DATABASE_URL con SSL; en local, los datos por separado
  const db = new pg.Client(
    process.env.DATABASE_URL
      ? { connectionString: process.env.DATABASE_URL, ssl: true }
      : {
          host: process.env.DB_HOST,
          port: Number(process.env.DB_PUERTO || 5432),
          user: process.env.DB_USUARIO,
          password: process.env.DB_PASSWORD,
          database: process.env.DB_NOMBRE,
        },
  );
  await db.connect();

  try {
    const { rows: [config] } = await db.query('SELECT * FROM configuracion WHERE id = 1');
    const { rows: mesas } = await db.query('SELECT id, capacidad FROM mesas WHERE activo = true ORDER BY capacidad, numero');
    if (!config || mesas.length === 0) {
      throw new Error('Faltan la configuración o las mesas: arranca el backend una vez para que se creen.');
    }
    // Cuenta de Recepción demo (solo si no existe)
    await db.query(
      `INSERT INTO usuarios (nombre_completo, correo, celular, password_hash, rol)
       VALUES ('Recepción Demo', 'recepcion@demo.com', '79900099', $1, 'RECEPCION')
       ON CONFLICT (correo) DO NOTHING`,
      [await bcrypt.hash(PASSWORD_RECEPCION_DEMO, 10)],
    );
    const { rows: personal } = await db.query(
      "SELECT id FROM usuarios WHERE rol IN ('RECEPCION', 'ADMIN') AND activo = true ORDER BY (rol = 'RECEPCION') DESC, id",
    );

    await db.query('BEGIN');

    // 1) Clientes demo (solo los que falten)
    const hash = await bcrypt.hash(PASSWORD_DEMO, 10);
    const clientes = [];
    for (const [i, nombre] of CLIENTES.entries()) {
      const correo = `cliente${i + 1}@demo.com`;
      const celular = `7990000${i}`;
      const { rows } = await db.query(
        `INSERT INTO usuarios (nombre_completo, correo, celular, password_hash, rol)
         VALUES ($1, $2, $3, $4, 'CLIENTE')
         ON CONFLICT (correo) DO UPDATE SET correo = EXCLUDED.correo
         RETURNING id, nombre_completo, celular`,
        [nombre, correo, celular, hash],
      );
      clientes.push(rows[0]);
    }

    // 2) Borra las reservas demo anteriores (de clientes demo o telefónicas demo)
    const borradas = await db.query(
      `DELETE FROM reservas WHERE cliente_id = ANY($1) OR (origen = 'TELEFONO' AND celular_contacto LIKE $2)`,
      [clientes.map((c) => c.id), `${PREFIJO_CELULAR_TELEFONO}%`],
    );

    // 3) Genera las reservas
    const hoy = ahora();
    const duracion = config.duracion_turno_min;
    const apertura = aMinutos(config.hora_apertura);
    const ultimoInicio = aMinutos(config.hora_cierre) - duracion;
    const capacidadMaxima = Math.max(...mesas.map((m) => m.capacidad));

    // Horas de inicio cada 30 min, con más peso en almuerzo y cena
    const horarios = [];
    for (let m = apertura; m <= ultimoInicio; m += 30) {
      const peso = m >= 720 && m <= 810 ? 6 : m >= 1140 && m <= 1230 ? 7 : m >= 1080 ? 3 : 1;
      horarios.push([m, peso]);
    }

    // Reservas por día: más los viernes y sábados
    const dias = [];
    for (let d = -DIAS_ATRAS; d <= DIAS_ADELANTE; d++) {
      const fecha = sumarDias(hoy.fecha, d);
      const dia = diaSemana(fecha);
      dias.push([fecha, dia === 5 || dia === 6 ? 2.2 : dia === 0 ? 1.4 : 1]);
    }

    const ocupacion = new Map(); // "fecha|mesaId" → [[inicio, fin], ...]
    const usadosPorDia = new Set(); // "fecha|cliente o celular": una reserva por día
    let creadas = 0;
    let intentos = 0;

    while (creadas < TOTAL_RESERVAS && intentos < 5000) {
      intentos++;
      const fecha = elegirPonderado(dias);
      const inicio = elegirPonderado(horarios);
      const fin = inicio + duracion;
      const personas = Math.min(
        capacidadMaxima,
        elegirPonderado([[2, 40], [3, 12], [4, 26], [5, 6], [6, 10], [7, 2], [8, 4]]),
      );

      // ¿Ya pasó? (días anteriores, o hoy antes de la hora actual)
      const pasada = fecha < hoy.fecha || (fecha === hoy.fecha && inicio < hoy.minutos);
      let estado = pasada
        ? elegirPonderado([['ASISTIO', 74], ['NO_ASISTIO', 10], ['CANCELADA', 9], ['RECHAZADA', 7]])
        : elegirPonderado([['CONFIRMADA', 62], ['PENDIENTE', 38]]);

      // Quién reserva
      const telefonica = aleatorio() < 0.3;
      const cliente = telefonica ? null : elegir(clientes);
      const nombre = telefonica ? elegir(NOMBRES_TELEFONO) : cliente.nombre_completo;
      const celular = telefonica
        ? `${PREFIJO_CELULAR_TELEFONO}${String(Math.floor(aleatorio() * 10000)).padStart(4, '0')}`
        : cliente.celular;
      const claveDia = `${fecha}|${celular}`;
      if (usadosPorDia.has(claveDia)) continue;

      // Mesa: la más chica libre con capacidad suficiente (si ocupa mesa)
      let mesaId = null;
      if (['CONFIRMADA', 'ASISTIO', 'NO_ASISTIO'].includes(estado)) {
        const libre = mesas.find(
          (m) =>
            m.capacidad >= personas &&
            !(ocupacion.get(`${fecha}|${m.id}`) ?? []).some(([i, f]) => i < fin && f > inicio),
        );
        if (libre) {
          mesaId = libre.id;
          const clave = `${fecha}|${libre.id}`;
          ocupacion.set(clave, [...(ocupacion.get(clave) ?? []), [inicio, fin]]);
        } else if (pasada) {
          estado = 'RECHAZADA';
        } else {
          estado = 'PENDIENTE';
        }
      }
      usadosPorDia.add(claveDia);

      const registradoPor = telefonica ? (personal[0]?.id ?? null) : null;
      const observacion = aleatorio() < 0.2 ? elegir(OBSERVACIONES) : null;
      const motivoRechazo = estado === 'RECHAZADA' ? elegir(['Sin mesas disponibles', 'Evento privado', 'Horario no disponible']) : null;
      // Creada entre 1 y 6 días antes, sin pasar de ahora
      const diasAntes = 1 + Math.floor(aleatorio() * 6);
      const creadoEn = `${sumarDias(fecha, -diasAntes)} ${aHora(600 + Math.floor(aleatorio() * 600))}`;

      const { rows } = await db.query(
        `INSERT INTO reservas (cliente_id, nombre_contacto, celular_contacto, fecha, hora_inicio, hora_fin, personas,
           observacion, mesa_id, estado, motivo_rechazo, origen, registrado_por_id, creado_en, actualizado_en)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
           LEAST(($14::timestamp AT TIME ZONE $15), now()), LEAST(($14::timestamp AT TIME ZONE $15), now()))
         RETURNING id`,
        [
          cliente?.id ?? null, nombre, celular, fecha, aHora(inicio), aHora(fin), personas,
          observacion, mesaId, estado, motivoRechazo, telefonica ? 'TELEFONO' : 'ONLINE', registradoPor,
          creadoEn, ZONA,
        ],
      );
      await db.query('UPDATE reservas SET codigo = $1 WHERE id = $2', [`RES-${String(rows[0].id).padStart(6, '0')}`, rows[0].id]);
      creadas++;
    }

    await db.query('COMMIT');

    const { rows: resumen } = await db.query(
      `SELECT estado, COUNT(*)::int AS total FROM reservas
       WHERE cliente_id = ANY($1) OR (origen = 'TELEFONO' AND celular_contacto LIKE $2)
       GROUP BY estado ORDER BY total DESC`,
      [clientes.map((c) => c.id), `${PREFIJO_CELULAR_TELEFONO}%`],
    );
    console.log(`Clientes demo: ${clientes.length} (cliente1@demo.com … cliente10@demo.com)`);
    console.log(`Reservas demo borradas: ${borradas.rowCount}; creadas: ${creadas} (del ${sumarDias(hoy.fecha, -DIAS_ATRAS)} al ${sumarDias(hoy.fecha, DIAS_ADELANTE)})`);
    console.table(resumen);
  } catch (error) {
    await db.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    await db.end();
  }
}

main().catch((error) => {
  console.error('Error en seed:demo:', error.message);
  process.exit(1);
});
