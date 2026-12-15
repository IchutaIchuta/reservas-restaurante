# Sistema de Reservas Online para Restaurante

Proyecto individual de la materia **Desarrollo Web Backend (TAW-251)**, Carrera de Informática, UMSA.
Autor: **Ichuta Tuco Abraham**.

Los clientes reservan una mesa del restaurante por internet (desde el celular o la PC) y el personal
gestiona esas reservas: las confirma asignando una mesa y registra si el cliente asistió.
La reserva es **de la mesa**, no de los platos: la carta se muestra solo para consulta.

## Enlaces

| | |
|---|---|
| Sistema (Vercel) | https://reservas-restaurante-seven.vercel.app |
| API (Render) | https://reservas-restaurante-api.onrender.com/api |
| Documentación de la API (Swagger) | https://reservas-restaurante-api.onrender.com/api/docs |
| Código fuente | https://github.com/IchutaIchuta/reservas-restaurante |
| Base de datos | PostgreSQL en Neon (AWS us-east-1) |

> El backend está en el plan gratuito de Render: si nadie lo usó en los últimos 15 minutos, la primera
> petición puede tardar alrededor de un minuto mientras el servidor se enciende.

## Cuentas de prueba (solo de demostración)

| Rol | Correo | Contraseña |
|---|---|---|
| Cliente | `cliente1@demo.com` … `cliente10@demo.com` | `Cliente2026!` |
| Recepción | `recepcion@demo.com` | `Recepcion2026!` |

Estas cuentas las crea el script `npm run seed:demo` junto con 120 reservas de ejemplo, para que los
reportes y gráficos tengan datos. También puedes crear tu propia cuenta de cliente con **Regístrate**.
La cuenta de **ADMIN** no se publica: sus datos se entregan por separado.

## Funcionalidades por rol

**Sin iniciar sesión**
- Ver la carta (categorías y platos, con "Agotado hoy").
- Registrarse como cliente, iniciar sesión y recuperar la contraseña por correo.

**Cliente**
- Nueva reserva en 3 pasos: fecha, cantidad de personas y horario (solo se ofrecen los horarios con mesas libres).
- Mis reservas: próximas e historial, cancelar dentro del plazo y descargar el comprobante en PDF de las confirmadas.

**Recepción**
- Bandeja de reservas por día con contadores por estado, buscador y filtros.
- Confirmar una reserva eligiendo la mesa (se ven las libres, las ocupadas y las de capacidad insuficiente), cambiar la mesa o rechazarla con un motivo.
- Marcar Asistió / No asistió (según la hora y la tolerancia de llegada).
- Registrar reservas telefónicas (nombre y celular del cliente, sin cuenta).
- Marcar platos como agotados hoy.

**ADMIN** (todo lo de Recepción, más)
- Mesas, categorías, platos y usuarios del personal, con eliminación lógica (desactivar / restaurar).
- Configuración del restaurante: horario de atención, duración del turno, anticipación mínima, plazo de cancelación, tolerancia y minutos de bloqueo.
- Reportes: indicadores, gráficos de reservas por día, por estado y por hora, y reporte PDF por rango de fechas.
- Log de accesos con filtros y exportación a PDF.

**Seguridad**
- Contraseñas con bcrypt e indicador de fortaleza (no se aceptan contraseñas débiles).
- Login con CAPTCHA propio y bloqueo de la cuenta durante 5 minutos tras 3 intentos fallidos.
- JWT con expiración y permisos por rol.
- Log de accesos: ingresos, salidas, intentos fallidos y bloqueos, con IP y navegador.

## Tecnologías

| Parte | Tecnologías |
|---|---|
| Frontend | React + Vite, React Router, Axios, Tailwind CSS, react-hook-form, Recharts, lucide-react |
| Backend | NestJS + TypeScript, TypeORM, class-validator, Passport JWT, bcrypt, svg-captcha, pdfkit, Nodemailer, Swagger |
| Base de datos | PostgreSQL (migraciones de TypeORM en producción) |
| Despliegue | Docker, Docker Compose, Kubernetes (Minikube), Vercel, Render, Neon |

```
reservas-restaurante/
├── backend/        API NestJS (módulos: auth, usuarios, log-accesos, configuracion, mesas,
│                   categorias, platos, reservas, reportes)
├── frontend/       React + Vite
├── k8s/            manifiestos de Kubernetes y script de despliegue
├── nube/           scripts de despliegue en Render y Vercel
├── render.yaml     Blueprint de Render (backend)
├── docker-compose.yml
└── DESPLIEGUE.md   comandos de Docker y Kubernetes explicados
```

## Cómo correrlo en local

Requisitos: Node.js 24 y PostgreSQL.

```bash
# 1. Crear la base de datos vacía
psql -U postgres -c "CREATE DATABASE reservas_db"

# 2. Backend (http://localhost:3000/api, Swagger en http://localhost:3000/api/docs)
cd backend
cp .env.example .env          # completar DB_PASSWORD, JWT_SECRETO y SEED_ADMIN_PASSWORD
npm install
npm run start:dev             # crea las tablas, el ADMIN, la configuración, las mesas y la carta
npm run seed:demo             # (opcional) clientes, Recepción y reservas de demostración

# 3. Frontend (http://localhost:5173), en otra terminal
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:3000/api
npm install
npm run dev
```

El ADMIN inicial se crea con `SEED_ADMIN_CORREO` y `SEED_ADMIN_PASSWORD` del `.env`.

## Con Docker

```bash
cp .env.example .env          # cambiar las contraseñas y el JWT_SECRETO
docker compose up --build -d
docker compose exec backend node scripts/seed-demo.js     # (opcional) datos de demostración
```

Sistema en http://localhost:8080 y Swagger en http://localhost:3000/api/docs.

## Con Kubernetes (Minikube)

```bash
minikube start --driver=docker
bash k8s/desplegar.sh         # en Git Bash, desde la raíz; usa el .env de la raíz
```

Levanta PostgreSQL con un volumen persistente, el backend con 2 réplicas y el frontend con nginx.
Los comandos para revisar, escalar y probar la autorrecuperación están en [DESPLIEGUE.md](DESPLIEGUE.md).

## Despliegue en la nube

| Parte | Servicio | Detalle |
|---|---|---|
| Base de datos | **Neon** (PostgreSQL 18, AWS us-east-1) | Conexión directa con SSL mediante `DATABASE_URL`. |
| Backend | **Render** (Web Service, Docker, plan Free, región Virginia) | Usa `backend/Dockerfile`. Al arrancar ejecuta las migraciones y crea los datos iniciales. Health check en `/api/estado`. |
| Frontend | **Vercel** (carpeta `frontend`) | `VITE_API_URL` apunta a la API de Render; `frontend/vercel.json` hace que React Router funcione al recargar. |

Los valores de producción se guardan en `backend/.env.produccion` (ignorado por git). Pasos:

```bash
# 1. Base de datos: la migración y los datos iniciales se crean al arrancar el backend;
#    los datos de demostración se cargan con:
cd backend && npm run seed:demo:produccion && cd ..

# 2. Backend en Render (crea el servicio con la API, espera a que esté Live y prueba /api/estado y Swagger)
RENDER_API_KEY=rnd_... node nube/desplegar-render.mjs

# 3. Frontend en Vercel, apuntando a la URL que dio el paso 2
VERCEL_TOKEN=vcp_... node nube/desplegar-vercel.mjs https://reservas-restaurante-api.onrender.com

# 4. CORS: guardar en Render la URL real de Vercel y volver a desplegar
RENDER_API_KEY=rnd_... node nube/desplegar-render.mjs --frontend https://reservas-restaurante-seven.vercel.app
```

`render.yaml` describe el mismo servicio como Blueprint, por si se prefiere crearlo desde el panel de Render
(New → Blueprint).

Variables de entorno del backend en producción:

| Variable | Valor |
|---|---|
| `NODE_ENV` | `production` (desactiva `synchronize` y ejecuta las migraciones) |
| `DATABASE_URL` | URL de Neon (conexión directa, sin `-pooler`) |
| `FRONTEND_URL` | Dominio de Vercel (único origen permitido por CORS y base del enlace de recuperación) |
| `JWT_SECRETO` | Texto aleatorio de al menos 32 caracteres (si es más corto, el backend no arranca) |
| `JWT_EXPIRA` | `8h` |
| `CAPTCHA_MOSTRAR_EN_CONSOLA` | `false` (con `true`, el backend no arranca en producción) |
| `SEED_ADMIN_CORREO` / `SEED_ADMIN_PASSWORD` | ADMIN inicial, con una contraseña fuerte y distinta a la de desarrollo |
| `ZONA_HORARIA` | `America/La_Paz` |
| `CORREO_USUARIO` / `CORREO_PASSWORD` | Gmail con contraseña de aplicación (opcional) |
