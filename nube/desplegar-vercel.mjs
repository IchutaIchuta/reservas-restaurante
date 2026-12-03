// Despliega el frontend (carpeta frontend/) en Vercel, en producción, apuntando a la API de Render.
// El token de Vercel se lee de una variable de entorno de la terminal:
//
//   VERCEL_TOKEN=vcp_... node nube/desplegar-vercel.mjs https://reservas-restaurante-api.onrender.com
//
// Solo usa el proyecto PROYECTO_ID; si ese id no corresponde a "reservas-restaurante", se detiene.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const EQUIPO_ID = 'team_uaVYnQKiwFa5P8EfY5kUExAx';
const PROYECTO_ID = 'prj_643MP6gXrKqey5wJOUAL7c6HVztg';
const PROYECTO_NOMBRE = 'reservas-restaurante';
const FRONTEND = new URL('../frontend/', import.meta.url);

const token = process.env.VERCEL_TOKEN;
if (!token) salir('Falta la variable de entorno VERCEL_TOKEN');
const backend = (process.argv[2] ?? '').replace(/\/$/, '');
if (!backend.startsWith('https://')) salir('Uso: node nube/desplegar-vercel.mjs https://<backend>.onrender.com');

// 1. Comprobar que el proyecto es el correcto
const proyecto = await vercel('GET', `/v9/projects/${PROYECTO_ID}`);
if (proyecto.name !== PROYECTO_NOMBRE) salir(`El id ${PROYECTO_ID} es "${proyecto.name}", no "${PROYECTO_NOMBRE}"`);
console.log(`Proyecto: ${proyecto.name} (${proyecto.id})`);

// 2. VITE_API_URL para el build de producción (Vite la incrusta en el JavaScript)
await vercel('POST', `/v10/projects/${PROYECTO_ID}/env?upsert=true`, {
  key: 'VITE_API_URL',
  value: `${backend}/api`,
  type: 'plain',
  target: ['production', 'preview'],
});
console.log(`VITE_API_URL = ${backend}/api`);

// 3. Vincular la carpeta frontend/ a este proyecto y desplegar en producción
fs.mkdirSync(new URL('.vercel/', FRONTEND), { recursive: true });
fs.writeFileSync(new URL('.vercel/project.json', FRONTEND), JSON.stringify({ orgId: EQUIPO_ID, projectId: PROYECTO_ID }));
const salida = execFileSync('vercel', ['deploy', '--prod', '--yes', '--token', token], {
  cwd: FRONTEND,
  encoding: 'utf8',
  shell: true,
  stdio: ['ignore', 'pipe', 'inherit'],
});
console.log(`Despliegue: ${salida.trim()}`);

// 4. Dominio de producción y verificación (también una ruta interna, por React Router)
const { domains } = await vercel('GET', `/v9/projects/${PROYECTO_ID}/domains`);
const dominio = `https://${domains[0].name}`;
for (const ruta of ['/', '/login', '/mis-reservas']) {
  const r = await fetch(dominio + ruta);
  console.log(`GET ${dominio}${ruta}: ${r.status}`);
}
console.log(`\nListo. Sistema: ${dominio}`);
console.log(`Siguiente paso (CORS): RENDER_API_KEY=... node nube/desplegar-render.mjs --frontend ${dominio}`);

// ---- ayudantes ----
async function vercel(metodo, ruta, cuerpo) {
  const separador = ruta.includes('?') ? '&' : '?';
  const r = await fetch(`https://api.vercel.com${ruta}${separador}teamId=${EQUIPO_ID}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const datos = await r.json();
  if (!r.ok) salir(`Vercel respondió ${r.status} en ${metodo} ${ruta}: ${JSON.stringify(datos)}`);
  return datos;
}
function salir(mensaje) {
  console.error(`ERROR: ${mensaje}`);
  process.exit(1);
}
