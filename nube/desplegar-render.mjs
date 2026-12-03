// Crea (o actualiza) el backend en Render con su API, con la misma configuración que render.yaml.
// Los valores secretos se leen de backend/.env.produccion (no está en git) y la clave de la API
// de una variable de entorno de la terminal:
//
//   RENDER_API_KEY=rnd_... node nube/desplegar-render.mjs
//   RENDER_API_KEY=rnd_... node nube/desplegar-render.mjs --frontend https://xxxx.vercel.app
//
// La segunda forma guarda la URL de Vercel en FRONTEND_URL (CORS) y vuelve a desplegar.
import fs from 'node:fs';

const API = 'https://api.render.com/v1';
const NOMBRE = 'reservas-restaurante-api';
const REPO = 'https://github.com/IchutaIchuta/reservas-restaurante';
const ARCHIVO_ENV = new URL('../backend/.env.produccion', import.meta.url);

const clave = process.env.RENDER_API_KEY;
if (!clave) salir('Falta la variable de entorno RENDER_API_KEY');
process.loadEnvFile(ARCHIVO_ENV);

// --frontend https://...: actualiza FRONTEND_URL en el .env.produccion y en Render
const i = process.argv.indexOf('--frontend');
if (i > 0) {
  const url = (process.argv[i + 1] ?? '').replace(/\/$/, '');
  if (!url.startsWith('https://')) salir('Uso: --frontend https://xxxx.vercel.app');
  const texto = fs.readFileSync(ARCHIVO_ENV, 'utf8').replace(/^FRONTEND_URL=.*$/m, `FRONTEND_URL=${url}`);
  fs.writeFileSync(ARCHIVO_ENV, texto);
  process.env.FRONTEND_URL = url;
}

for (const k of ['DATABASE_URL', 'JWT_SECRETO', 'SEED_ADMIN_PASSWORD', 'FRONTEND_URL']) {
  if (!process.env[k]) salir(`Falta ${k} en backend/.env.produccion`);
}
if (process.env.JWT_SECRETO.length < 32) salir('JWT_SECRETO debe tener al menos 32 caracteres');

// Variables de producción (las mismas de render.yaml)
const variables = [
  ['NODE_ENV', 'production'],
  ['DATABASE_URL', process.env.DATABASE_URL],
  ['JWT_SECRETO', process.env.JWT_SECRETO],
  ['JWT_EXPIRA', '8h'],
  ['CAPTCHA_MOSTRAR_EN_CONSOLA', 'false'],
  ['SEED_ADMIN_CORREO', process.env.SEED_ADMIN_CORREO ?? 'admin@restaurante.com'],
  ['SEED_ADMIN_PASSWORD', process.env.SEED_ADMIN_PASSWORD],
  ['FRONTEND_URL', process.env.FRONTEND_URL],
  ['ZONA_HORARIA', process.env.ZONA_HORARIA ?? 'America/La_Paz'],
].map(([key, value]) => ({ key, value }));

// 1. ¿Ya existe el servicio?
let [existente] = await render('GET', `/services?name=${NOMBRE}&limit=20`);
let servicio = existente?.service;

if (!servicio) {
  // 2a. Crear el Web Service (Docker, plan Free, health check)
  const owners = await render('GET', '/owners?limit=20');
  const owner = owners.find((o) => o.owner.id === process.env.RENDER_OWNER_ID) ?? owners[0];
  console.log(`Workspace de Render: ${owner.owner.name} (${owner.owner.id})`);
  const creado = await render('POST', '/services', {
    type: 'web_service',
    name: NOMBRE,
    ownerId: owner.owner.id,
    repo: REPO,
    branch: 'main',
    rootDir: 'backend',
    autoDeploy: 'yes',
    envVars: variables,
    serviceDetails: {
      runtime: 'docker',
      plan: 'free',
      region: 'virginia',
      healthCheckPath: '/api/estado',
      envSpecificDetails: { dockerContext: '.', dockerfilePath: './Dockerfile' },
    },
  });
  servicio = creado.service;
  console.log(`Servicio creado: ${servicio.id}`);
} else {
  // 2b. Ya existe: reemplaza las variables y vuelve a desplegar
  console.log(`El servicio ya existe (${servicio.id}): actualizo las variables y despliego`);
  await render('PUT', `/services/${servicio.id}/env-vars`, variables);
  await render('POST', `/services/${servicio.id}/deploys`, {});
}

// 3. Esperar a que el despliegue esté "live" (el primer build con Docker tarda varios minutos)
const url = servicio.serviceDetails?.url;
console.log(`URL del backend: ${url}`);
for (let minuto = 0; ; minuto += 0.25) {
  await esperar(15_000);
  const [ultimo] = await render('GET', `/services/${servicio.id}/deploys?limit=1`);
  const estado = ultimo?.deploy?.status;
  console.log(`  ${minuto.toFixed(2)} min: ${estado}`);
  if (estado === 'live') break;
  if (/failed|canceled|deactivated/.test(estado)) salir(`El despliegue terminó en ${estado}: revisa los Logs en Render`);
  if (minuto > 25) salir('Pasaron 25 minutos sin quedar live');
}

// 4. Verificar la API y Swagger
const estado = await fetch(`${url}/api/estado`).then((r) => r.json());
const docs = await fetch(`${url}/api/docs`);
console.log('GET /api/estado:', JSON.stringify(estado));
console.log('GET /api/docs:', docs.status);
console.log(`\nListo. API: ${url}/api   Swagger: ${url}/api/docs`);

// ---- ayudantes ----
async function render(metodo, ruta, cuerpo) {
  const r = await fetch(API + ruta, {
    method: metodo,
    headers: { Authorization: `Bearer ${clave}`, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const texto = await r.text();
  if (!r.ok) salir(`Render respondió ${r.status} en ${metodo} ${ruta}: ${texto}`);
  return texto ? JSON.parse(texto) : null;
}
function esperar(ms) {
  return new Promise((ok) => setTimeout(ok, ms));
}
function salir(mensaje) {
  console.error(`ERROR: ${mensaje}`);
  process.exit(1);
}
