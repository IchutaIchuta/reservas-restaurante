# CLAUDE.md — Sistema de Reservas Online para Restaurante

Proyecto individual (60 pts) de la materia Desarrollo Web Backend — UMSA.
Autor: Ichuta Tuco Abraham.

## 1. Objetivo
Permitir que los clientes reserven una mesa del restaurante por internet (desde el celular o la PC)
y que el personal del restaurante gestione esas reservas: confirmarlas, asignar mesa y registrar asistencia.
La reserva es DE LA MESA, no de los platos. La carta se muestra solo para consulta.

## 2. Stack
- Frontend: React + Vite (JavaScript), React Router, Axios, Tailwind CSS, react-hook-form, Recharts.
- Backend: NestJS + TypeScript, TypeORM, class-validator / class-transformer.
- Base de datos: PostgreSQL (local en desarrollo).
- Seguridad: JWT (@nestjs/jwt + passport-jwt), bcrypt, CAPTCHA propio (svg-captcha), bloqueo tras 3 intentos, log de accesos.
- Correo (recuperar contraseña): Nodemailer + Gmail (contraseña de aplicación). En desarrollo, si no hay credenciales, imprimir el enlace en consola.
- PDF: generado en el backend con pdfkit.
- Documentación API: Swagger en `/api/docs`.
- Despliegue (al final): Docker, Kubernetes (Minikube), hosting gratuito (Vercel + Render + Neon/Supabase).
- Entorno: Windows 11, Node 24 (nvm-windows), VS Code, Git Bash.

## 3. Estructura de carpetas
```
reservas-restaurante/
├── CLAUDE.md
├── DESPLIEGUE.md (comandos de Docker y Kubernetes)
├── docker-compose.yml
├── README.md
├── render.yaml   (Blueprint de Render)
├── backend/      (NestJS)
├── frontend/     (React + Vite)
├── k8s/          (manifiestos de Kubernetes)
└── nube/         (scripts de despliegue en Render y Vercel)
```
Backend organizado por módulos de NestJS: `auth`, `usuarios`, `log-accesos`, `configuracion`,
`mesas`, `categorias`, `platos`, `reservas`, `reportes`.

## 4. Roles
| Rol | Qué hace |
|---|---|
| CLIENTE | Se registra solo. Ve la carta, crea reservas, ve "Mis reservas", cancela, descarga comprobante PDF. |
| RECEPCION | Ve la bandeja de reservas, confirma (asigna mesa) o rechaza, marca Asistió / No asistió, registra reservas telefónicas, activa/desactiva "Disponible hoy" en platos. |
| ADMIN | Todo lo de Recepción + CRUD de mesas, categorías, platos, usuarios del personal, configuración, log de accesos, reportes PDF y gráficos. |

El personal (ADMIN, RECEPCION) solo lo crea el ADMIN. El registro público siempre crea CLIENTE.
Al iniciar el sistema se crea un ADMIN por defecto mediante seed.

## 5. Reglas de negocio
### Reservas
- Estados: PENDIENTE → CONFIRMADA → ASISTIO / NO_ASISTIO. También RECHAZADA (por recepción) y CANCELADA (por el cliente).
- Origen: ONLINE (la hace el cliente) o TELEFONO (la registra Recepción con nombre y celular del cliente, sin cuenta).
- Se puede reservar desde hoy hasta `dias_maximos_reserva` (30) días adelante.
- Para el mismo día: al menos `anticipacion_minima_min` (60) minutos antes.
- La hora debe estar dentro del horario de atención (`hora_apertura` – `hora_cierre`), y el turno completo debe terminar antes del cierre.
- Cada reserva ocupa la mesa `duracion_turno_min` (120) minutos: hora_fin = hora_inicio + duración.
- Una mesa NO puede tener dos reservas CONFIRMADAS cuyos horarios se crucen el mismo día.
- Al crear la reserva se valida que exista al menos una mesa activa libre con capacidad >= personas.
- Al confirmar, Recepción elige la mesa entre las libres con capacidad suficiente.
- El cliente puede cancelar (PENDIENTE o CONFIRMADA) hasta `anticipacion_cancelacion_min` (120) minutos antes.
- Tolerancia de llegada: `tolerancia_min` (15). Pasada la tolerancia, Recepción puede marcar NO_ASISTIO.
- Cada reserva tiene un código legible (ej. `RES-000123`).
- Comprobante PDF solo para reservas CONFIRMADAS.
- No se puede desactivar una mesa que tenga reservas CONFIRMADAS que aún no terminaron (`MesasService.desactivar`).
- Recepción: "Asistió" desde 30 min antes de la hora; "No asistió" desde hora + `tolerancia_min`; ambos solo el mismo día. El cambio de mesa solo antes de que empiece. En reservas telefónicas la regla de una por día se aplica por celular.

### Carta
- Categorías y Platos con eliminación lógica.
- Cada plato tiene `fecha_agotado` (date, nullable). `disponibleHoy` se calcula: AGOTADO solo si `fecha_agotado` = hoy, así al día siguiente vuelve a estar disponible solo (sin tareas programadas). "Hoy" se calcula con `fechaHoy()` de `backend/src/comun/zona-horaria.ts`. La carta es solo consulta: NO hay pedidos ni pagos.
- No se puede desactivar una categoría con platos activos, ni crear/restaurar un plato en una categoría desactivada.
- La carta se puede ver sin iniciar sesión.

### Eliminación lógica
- Todas las entidades de catálogo (usuarios, mesas, categorías, platos) tienen `activo: boolean`.
- "Eliminar" = poner `activo = false`. Nunca DELETE físico. Los listados muestran solo activos, con opción de ver inactivos y restaurar (ADMIN).
- Regla única para "Ver inactivos" en todos los CRUD: el backend recibe `incluirInactivos=true` (o `incluirInactivas` si la entidad es femenina) y devuelve activos E inactivos juntos; el frontend usa el componente `Interruptor` y muestra cada fila con su badge (Activo verde / Inactivo gris), con texto atenuado y solo el botón Restaurar en las inactivas.

## 6. Seguridad (requisitos 9–13)
- Registro: indicador de contraseña DÉBIL / INTERMEDIA / FUERTE en el frontend, y la misma validación en el backend.
  - Débil: < 8 caracteres o solo un tipo de carácter.
  - Intermedia: >= 8 caracteres y 2–3 tipos (minúsculas, mayúsculas, números, símbolos).
  - Fuerte: >= 10 caracteres y los 4 tipos.
  - No se permite registrar una contraseña DÉBIL.
- Contraseñas guardadas con bcrypt (10 rondas). Nunca devolver el hash en las respuestas.
- Login: correo + contraseña + CAPTCHA. El CAPTCHA se pide a `GET /api/auth/captcha` (devuelve id + SVG); el texto se guarda hasheado en la tabla `captchas` de PostgreSQL (no en memoria, para que funcione con varias réplicas) con expiración de 5 min y es de un solo uso.
- 3 intentos fallidos → cuenta bloqueada `minutos_bloqueo` (5) minutos (`bloqueado_hasta`). Mostrar el tiempo restante.
- JWT con expiración (ej. 8h). Guard de roles con decorador `@Roles()`.
- Recuperar contraseña: el usuario pone su correo → se genera un token aleatorio (guardado hasheado, expira en 15 min) → se envía un enlace `/restablecer?token=...` → nueva contraseña (misma validación de fortaleza). Responder siempre el mismo mensaje exista o no el correo.
- Log de accesos: usuario, correo, IP, evento (INGRESO, SALIDA, INTENTO_FALLIDO, BLOQUEO), navegador (user-agent resumido), fecha y hora. SALIDA se registra con `POST /api/auth/logout`.

## 7. Modelo de datos (inicial, se puede ajustar)
- **usuarios**: id, nombre_completo, correo (único), celular, password_hash, rol, intentos_fallidos, bloqueado_hasta, token_recuperacion_hash, token_recuperacion_expira, activo, creado_en, actualizado_en
- **log_accesos**: id, usuario_id (nullable), correo, ip, evento, navegador, fecha_hora
- **configuracion** (una sola fila): nombre_restaurante, hora_apertura, hora_cierre, duracion_turno_min, dias_maximos_reserva, anticipacion_minima_min, anticipacion_cancelacion_min, tolerancia_min, minutos_bloqueo
- **mesas**: id, numero (único), capacidad, ubicacion, activo
- **categorias**: id, nombre (único), orden, activo
- **platos**: id, categoria_id, nombre (único), descripcion, precio (numeric 10,2 en Bs), imagen_url, fecha_agotado, activo
- **reservas**: id, codigo, cliente_id (nullable), nombre_contacto, celular_contacto, fecha, hora_inicio, hora_fin, personas, observacion, mesa_id (nullable), estado, motivo_rechazo, origen, registrado_por_id (nullable), creado_en, actualizado_en

## 8. Convenciones
- Nombres de tablas, columnas, variables y endpoints en español, snake_case en BD, camelCase en TS.
- Prefijo global de la API: `/api`.
- Cada endpoint documentado en Swagger (`@ApiTags`, `@ApiOperation`, `@ApiBearerAuth`, DTOs con `@ApiProperty`).
- Toda entrada validada con DTOs (class-validator) + `ValidationPipe` global con `whitelist: true`. Mensajes de error en español.
- Variables sensibles en `.env` (nunca subir `.env`; sí subir `.env.example`).
- TypeORM con `synchronize: true` solo en desarrollo. En producción (Docker / Kubernetes) las tablas salen de las migraciones de `backend/src/migraciones/`, que `main.ts` ejecuta al arrancar: si se cambia una entidad, agregar una migración nueva. Nada de estado en la memoria del proceso (el backend corre con 2 réplicas).
- Zona horaria: toda validación de fecha u hora usa el helper único `backend/src/comun/zona-horaria.ts` (`ahora()`, `fechaHoy()`, `minutosHasta()`, `sumarDias()`, `aMinutos()`/`aHora()`), con la zona `ZONA_HORARIA` del `.env` (America/La_Paz, UTC-4). Nunca `new Date()` para decidir qué día u hora es: el servidor en la nube está en UTC. El frontend tampoco calcula "hoy": lo pide al backend (`GET /api/reservas/parametros`).
- Frontend 100 % responsive (móvil primero). Menú lateral en PC, menú hamburguesa en móvil; opciones según el rol.
- Código simple y legible, fácil de explicar en la presentación. Sin abstracciones innecesarias.
- El ADMIN puede hacer todo lo de Recepción: los endpoints de Recepción usan `@Roles(Rol.RECEPCION, Rol.ADMIN)` y en `frontend/src/config/menu.js` sus rutas incluyen `ADMIN` en `roles` (el campo `menu` decide quién las ve en el menú).

## 9. Forma de trabajo
- Se trabaja POR MÓDULOS, en el orden de la sección 10. Terminar y probar un módulo antes de pasar al siguiente.
- No adelantar módulos ni agregar funcionalidades no pedidas sin preguntar.
- Al terminar cada módulo: explicar cómo probarlo (Swagger y/o pantalla) y actualizar la sección 11.
- Hacer commit al terminar cada módulo con un mensaje claro.

## 10. Plan de módulos
| # | Módulo | Requisitos |
|---|---|---|
| 0 | Configuración inicial: backend NestJS + conexión PostgreSQL + Swagger; frontend Vite + Tailwind + Router; Git | 4, 5, 15 |
| 1 | Autenticación y usuarios: registro con fortaleza, bcrypt, login + CAPTCHA, bloqueo, JWT y roles, logout, log de accesos, recuperar contraseña, seed ADMIN | 9–13 |
| 2 | Layout y menú por rol (responsive) + gestión de usuarios del personal (ADMIN) | 2, 3, 14 |
| 3 | Configuración del restaurante (horarios y parámetros) | — |
| 4 | Mesas (CRUD con eliminación lógica) | 3, 6 |
| 5 | Carta: Categorías y Platos (CRUD + disponible hoy + vista pública) | 3, 6 |
| 6 | Reservas: cliente (crear, mis reservas, cancelar), recepción (bandeja, confirmar/rechazar, asistencia, reserva telefónica) | 1, 6 |
| 7 | Reportes PDF (reservas por rango de fechas, comprobante) + gráficos (reservas por día y por estado) + panel de inicio | 7, 8 |
| 8 | Visor del log de accesos (ADMIN) con filtros | 13 |
| 9 | Docker (docker-compose) + Kubernetes (Minikube) | 18, 19 |
| 10 | Subir a GitHub + despliegue gratuito | 16, 17 |
| 11 | (Opcional) Agente inteligente: chatbot que consulte disponibilidad y la carta | 20 |

## 11. Avance
- [x] Módulo 0 — Configuración inicial: backend NestJS (TypeORM + PostgreSQL, /api, ValidationPipe, CORS, Swagger en /api/docs, GET /api/estado) y frontend Vite + Tailwind + Router + Axios con página de inicio que muestra el estado.
- [x] Módulo 1 — Autenticación y usuarios: entidades `usuarios` y `log_accesos`, seed del ADMIN desde `.env`, CAPTCHA (svg-captcha, en memoria, 5 min, un solo uso), registro (siempre CLIENTE, rechaza contraseña DÉBIL, bcrypt), login con bloqueo de 5 min al 3.er intento fallido, JWT + `JwtAuthGuard` + `RolesGuard` + `@Roles()`, logout, perfil, log de accesos (INGRESO/SALIDA/INTENTO_FALLIDO/BLOQUEO con IP y navegador resumido), recuperar contraseña (token SHA-256, 15 min, Nodemailer o consola). Frontend: login con CAPTCHA y cuenta regresiva de bloqueo, registro con barra de fortaleza, olvidé/restablecer contraseña, AuthContext + interceptor Axios + rutas protegidas, página temporal `/bienvenido`. Nota: `minutos_bloqueo` se lee por ahora de `MINUTOS_BLOQUEO` en el `.env`; pasará a la tabla `configuracion` en el Módulo 3.
- [x] Módulo 2 — Layout y usuarios: corregido el inicio de sesión que tomaba datos de otro proyecto en el mismo `localhost:5173` (ahora claves `reservas_token`/`reservas_usuario` y validación con `GET /api/auth/perfil` al abrir la app). Layout responsive (menú lateral en PC, hamburguesa en móvil, usuario + rol + cerrar sesión con confirmación), menú y rutas por rol desde `frontend/src/config/menu.js` (páginas pendientes muestran "Próximamente"), redirección al login si el token no es válido. Gestión de usuarios (ADMIN): `GET/POST /api/usuarios`, `GET/PATCH /api/usuarios/:id`, `PATCH /api/usuarios/:id/desactivar|restaurar|desbloquear`, con búsqueda, filtro por rol, ver inactivos, validación de fortaleza; el ADMIN no puede desactivarse ni cambiar su propio rol.
- [x] Módulo 3 — Configuración del restaurante: entidad `configuracion` (fila única, seed con valores iniciales), `GET /api/configuracion` público y `PUT /api/configuracion` solo ADMIN, con validaciones (cierre posterior a la apertura, el turno cabe en el horario, enteros con rangos). El login lee `minutos_bloqueo` de la tabla (se quitó `MINUTOS_BLOQUEO` del `.env`). Frontend: página Configuración en 4 grupos; el nombre del restaurante y el horario se muestran en el menú, el login y el inicio (`ConfiguracionContext`). Además: rediseño según la sección 12 (lucide-react, Inter, paleta sobria, sin emojis) y el ADMIN puede entrar a las rutas de Recepción.
- [x] Módulo 4 — Mesas: entidad `mesas` (número único incluso entre inactivas, capacidad 1–20, ubicación hasta 50 caracteres, `activo`), seed de 8 mesas de ejemplo. Endpoints solo ADMIN: `GET /api/mesas` (búsqueda por número o ubicación, filtro `ubicacion`, `incluirInactivas`), `GET /api/mesas/resumen`, `GET /api/mesas/ubicaciones`, `GET/PATCH /api/mesas/:id`, `POST /api/mesas`, `PATCH /api/mesas/:id/desactivar|restaurar` (sin DELETE). Frontend: página Mesas con resumen (mesas activas y capacidad total), tabla en PC y tarjetas en móvil, buscador, filtro por ubicación, "Ver inactivas", modal de crear/editar con validación en tiempo real y sugerencias de ubicación, confirmación al desactivar y botón Restaurar.
- [x] Unificado "Ver inactivos": Usuarios usa `incluirInactivos` (activos e inactivos juntos, como Mesas) y el componente `Interruptor`.
- [x] Módulo 5 — Carta: entidades `categorias` (nombre único, orden) y `platos` (nombre único, precio numeric 10,2, descripción e imagen opcionales, `fecha_agotado`), seed de 4 categorías y 15 platos si no hay categorías. Endpoints ADMIN: `GET/POST /api/categorias`, `GET/PATCH /api/categorias/:id`, `PATCH /api/categorias/:id/desactivar|restaurar` (no desactiva si tiene platos activos; el listado trae `platosActivos`); `GET/POST /api/platos` (búsqueda, `categoriaId`, `incluirInactivos`), `GET/PATCH /api/platos/:id`, `PATCH /api/platos/:id/desactivar|restaurar`. `PATCH /api/platos/:id/disponibilidad` para RECEPCION y ADMIN. `GET /api/carta` público (categorías activas en orden con sus platos activos y `disponibleHoy`; omite categorías sin platos). Frontend: ADMIN → `/carta/gestion` con pestañas Platos/Categorías (`?pestana=`), tabla/tarjetas, modales con validación en vivo y vista previa de imagen; RECEPCION/ADMIN → `/carta/disponibilidad` con interruptor por plato y contador de agotados; CLIENTE → `/carta` dentro del layout; sin sesión `/carta` muestra la versión pública (enlace "Ver carta" en el login). Nota técnica: las relaciones entre entidades usan `Relation<>` para evitar el error de importación circular en módulos ES.
- [x] Módulo 6A — Reservas (cliente): helper único de zona horaria `comun/zona-horaria.ts` (reemplaza `comun/fecha.ts`; también lo usa la carta y `aMinutos` salió de configuración). Entidad `reservas` (código `RES-000123` desde el id, enums `EstadoReserva`/`OrigenReserva`). `ReglasReservaService` reutilizable (exportado por `ReservasModule` para el 6B): `validarNuevaReserva()` (fecha hoy…hoy+días máximos, horario y turno dentro del horario, anticipación mínima si es hoy, personas ≤ mesa activa más grande, una reserva vigente por cliente y día, al menos una mesa libre sin CONFIRMADA cruzada), `mesasLibres()` (ordenadas de menor a mayor capacidad, para confirmar), `horarios()` y `parametros()`. Endpoints: `GET /api/reservas/parametros` y `GET /api/reservas/disponibilidad?fecha=&personas=` (CLIENTE, RECEPCION, ADMIN; horarios cada 30 min con motivo PASADO / FUERA_DE_HORARIO / SIN_MESAS y `aviso` si el cliente ya reservó ese día), `POST /api/reservas`, `GET /api/reservas/mias?tipo=proximas|historial` y `PATCH /api/reservas/:id/cancelar` (CLIENTE; 403 si no es suya; las respuestas traen `puedeCancelar` y `motivoNoCancelar`). Frontend: Nueva reserva en 3 pasos + pantalla de éxito con el código (`CalendarioFechas`, selector de personas, grilla por franjas con motivo al tocar), Mis reservas con pestañas Próximas/Historial (`TarjetaReserva`, `BloqueFecha`, cancelar con confirmación o motivo si venció el plazo), y próxima reserva destacada o botón "Reservar mesa" en el Inicio del cliente. Componente `Pestanas` reutilizable (también en Carta).
- [x] Rediseño de Mesas (ADMIN): cuadrícula de tarjetas en lugar de tabla, agrupadas por ubicación con chips fijos para saltar a cada grupo ("Todas" + una por ubicación, con cantidad), resumen arriba, buscador y "Ver inactivas". Al tocar una mesa se abre un menú (Editar / Desactivar o Restaurar); botón flotante "+" en el celular y "Nueva mesa" en PC. Grilla de 3 columnas en el celular hasta 7 en PC. Componentes reutilizables `MesaIcono` (SVG en planta: mesa con dos sillas, usa `currentColor`) y `TarjetaMesa` (prop `estado`: normal | inactiva | ocupada | seleccionada, y `detalle` opcional) para que Recepción elija la mesa en el 6B.
- [x] Módulo 6B — Reservas (Recepción y ADMIN): `reserva.formato.ts` compartido (formato de respuesta y motivos de cada acción: `puedeCancelar`, `puedeMarcarAsistio`, `puedeMarcarNoAsistio`, `puedeCambiarMesa` con su motivo) y `RecepcionService`. Endpoints `@Roles(RECEPCION, ADMIN)`: `GET /api/reservas` (fecha por defecto hoy, `estado`, `origen`, `buscar`, `soloProximas`; incluye mesa y quién registró), `GET /api/reservas/resumen` (contadores por estado), `GET /api/reservas/:id/mesas` y `GET /api/reservas/mesas?fecha=&horaInicio=&personas=` (cada mesa activa libre / ocupada con detalle "19:00–21:00, RES-000012" / insuficiente, vía `ReglasReservaService.estadoMesas`), `PATCH :id/confirmar`, `PATCH :id/cambiar-mesa` (transacción con bloqueo `pessimistic_write` de la reserva y la mesa: dos confirmaciones simultáneas con la misma mesa → la segunda recibe 409), `PATCH :id/rechazar` (motivo 5–200), `PATCH :id/asistencia`, `POST /api/reservas/telefonica` (celular 8 dígitos 6/7, con `mesaId` → CONFIRMADA, sin mesa → PENDIENTE, `registrado_por_id`). Mesas: no se desactiva con CONFIRMADAS próximas (mensaje con cuántas). Frontend: `BandejaReservas` (misma página en `/reservas-del-dia` y `/reservas`): fecha con flechas, calendario y "Hoy", contadores que filtran, buscador, lista por hora con badges y observación, acciones por estado (los botones de asistencia no permitidos muestran el motivo al tocarlos); `ModalElegirMesa` (confirmar / cambiar mesa con `SelectorMesas`), `ModalRechazar` (motivos rápidos), `ReservaTelefonica` (formulario de una página con grilla de horarios y "Asignar mesa ahora"), `ResumenHoy` en el Inicio de Recepción y ADMIN. Componentes nuevos reutilizables: `GrillaHorarios`, `SelectorPersonas` (extraídos de Nueva reserva) y `SelectorMesas`; `TarjetaMesa` admite `deshabilitada` y achica el dibujo si el detalle ocupa dos líneas.
- [x] Módulo 7 — Reportes: script aparte `npm run seed:demo` (`backend/scripts/seed-demo.js`, no corre al arrancar): 10 clientes `cliente1…10@demo.com` (la contraseña está en el script) y 120 reservas en los últimos 30 días y los próximos 7, con estados realistas, más en almuerzo y cena, ONLINE/TELEFONO y sin choques de mesa; semilla fija, borra y regenera solo sus propios datos (se puede ejecutar varias veces). `ReportesModule` (ADMIN): `GET /api/reportes/estadisticas?desde=&hasta=` (total, por estado, por día con ceros, por hora de inicio, por origen, tasa de asistencia ASISTIO/(ASISTIO+NO_ASISTIO), promedio de personas, 5 mesas más usadas) y `GET /api/reportes/reservas/pdf?desde=&hasta=&estado=` (pdfkit, carta: encabezado con restaurante, rango, fecha/hora de Bolivia y usuario; resumen; tabla con encabezado repetido por página; pie "Página X de Y" con `bufferPages`). Rango validado: fechas reales, desde ≤ hasta, máximo 366 días. `GET /api/reservas/:id/comprobante` (CLIENTE dueño, RECEPCION, ADMIN; solo CONFIRMADA): PDF media carta con código grande, datos, mesa y reglas de tolerancia y cancelación leídas de la configuración. Ayudantes PDF en `comun/pdf.ts`; los PDF se devuelven con `StreamableFile`. Frontend: página Reportes (rango con atajos, estado para el PDF, 4 indicadores, gráficos Recharts de una sola serie en el acento —por día, por estado en barras horizontales, por hora— con tooltip y "Ver como tabla", mesas más usadas y origen, botón Descargar PDF), `utils/descargar.js` (descarga con token y lee el error JSON del blob), `BotonComprobante` en Mis reservas y en la bandeja de Recepción, y mini gráfico de los últimos 7 días en el Inicio del ADMIN.
- [x] Ajustes previos al Módulo 8: Reportes y el mini gráfico del Inicio se cargan con `React.lazy` + `Suspense` (paquete inicial de 914 kB a 487 kB; Recharts va en un archivo aparte). Se quitó `@nestjs/mau` (CLI de la plataforma Mau, sin uso) y su script `deploy`: era el origen de las 5 vulnerabilidades (`undici`, `tmp`, `inquirer`, `external-editor`) y `npm audit` quedó en 0.
- [x] Módulo 8 — Log de accesos (ADMIN): `LogConsultasService` (separado del `LogAccesosService` que registra). `GET /api/log-accesos` con `buscar` (correo o nombre, sin distinguir mayúsculas ni tildes), `evento`, `desde`/`hasta` (días en hora de Bolivia, convertidos con `AT TIME ZONE`), `ip` (parcial), `page` y `limit` (máx. 100); devuelve `datos`, `total`, `page`, `limit`, `totalPaginas`, del más reciente al más antiguo, con `fecha` y `hora` ya en hora de Bolivia (`enZona()` en `comun/zona-horaria.ts`). `GET /api/log-accesos/resumen` (ingresos de hoy, intentos fallidos y bloqueos de las últimas 24 h, cuentas bloqueadas ahora). `GET /api/log-accesos/pdf` con los mismos filtros (hasta 3000 registros). Los reportes PDF en tabla comparten `comun/pdf-tabla.ts` (encabezado, indicadores, tabla con encabezado repetido, pie "Página X de Y"); el reporte de reservas también lo usa. Frontend: página Log de accesos con 4 indicadores (cuentas bloqueadas en rojo con enlace a Usuarios), buscador, IP, chips de evento, fechas con atajos (Hoy, Últimos 7 días por defecto, Todas las fechas), tabla en PC y tarjetas en el celular con badges por evento, componente reutilizable `Paginador` ("Mostrando X–Y de Z", registros por página) y Descargar PDF.
- [x] Módulo 9 — Docker y Kubernetes: CAPTCHA movido de la memoria a la tabla `captchas` (id, `texto_hash` SHA-256 con el id como sal, `expira_en`, `usado`; validación atómica con `UPDATE ... WHERE usado = false AND expira_en > now() RETURNING`; los vencidos se borran al pedir uno nuevo); era el único estado en memoria. Migración inicial `src/migraciones/…-EsquemaInicial.ts` (en producción `synchronize` está apagado) y candado `pg_advisory_lock` en `main.ts` para que, con varias réplicas, solo un pod a la vez ejecute migraciones y seeds. Docker: `backend/Dockerfile` (3 etapas, `node:24-alpine`, solo dependencias de producción, usuario `node`, incluye `scripts/` para `seed-demo.js`), `frontend/Dockerfile` (Vite + `nginx:1.27-alpine`, `VITE_API_URL` como argumento de build, por defecto `/api`), `frontend/nginx.conf.template` (proxy de `/api/` a `${BACKEND_URL}`, `try_files` para React Router, `index.html` sin caché y `/assets/` con caché de 1 año), `.dockerignore` en ambos, `docker-compose.yml` en la raíz (postgres:16 con volumen `datos_postgres` y healthcheck `pg_isready`; backend espera a la base sana y tiene healthcheck a `/api/estado`; frontend en el puerto 8080) y `.env.example` en la raíz. Kubernetes (`k8s/`): namespace `reservas`, ConfigMap, Secret (el real lo crea `k8s/desplegar.sh` desde el `.env`; en git solo `secret.example.yaml`), PostgreSQL con PVC de 1 GiB + Deployment + Service `postgres`, backend con 2 réplicas, startup, readiness y liveness en `/api/estado` + Service `backend`, frontend con Service NodePort 30080. `k8s/desplegar.sh` construye las imágenes con `docker build` y las copia con `minikube image load` (`minikube image build` falla con espacios en la ruta; el frontend se construye sin `--build-arg` porque Git Bash convierte `/api` en una ruta de Windows), aplica los manifiestos, reinicia los pods solo si ya estaba desplegado y abre `minikube service`. Probado desde cero con la base vacía: los 2 pods arrancan a la vez, uno solo migra y crea los datos iniciales, 0 reinicios; login con CAPTCHA varias veces seguidas y un CAPTCHA usado no se acepta de nuevo. En Minikube borrar el namespace no borra los datos de PostgreSQL (carpeta del hostpath); cómo vaciarla y problemas comunes en `DESPLIEGUE.md`.
- [x] Módulo 10 — GitHub y despliegue gratuito: historial revisado (ningún `.env` subido nunca; la contraseña de desarrollo del ADMIN que estaba como ejemplo de Swagger en `login.dto.ts` se quitó de todos los commits reescribiendo el historial antes del primer push, y se cambió en la base local). Repositorio público https://github.com/IchutaIchuta/reservas-restaurante (`gh`). Backend listo para la nube: `DATABASE_URL` con SSL (Neon) en `app.module.ts` y en `seed-demo.js`, puerto desde `PORT` (Render), y en producción no arranca si `JWT_SECRETO` tiene menos de 32 caracteres o si `CAPTCHA_MOSTRAR_EN_CONSOLA=true`. `seed-demo` crea además `recepcion@demo.com`; `npm run seed:demo:produccion` lee `backend/.env.produccion` (ignorado por git, guarda los valores de producción). README completo. Neon: proyecto `reservas-restaurante` (PostgreSQL 18, AWS us-east-1, conexión directa sin pooler porque el candado de arranque necesita sesión), migración aplicada, datos iniciales y seed demo cargados. Render: `render.yaml` (Blueprint: Docker, Free, Virginia, `rootDir: backend`, health check `/api/estado`) y `nube/desplegar-render.mjs` (crea el servicio con la API de Render, espera a que esté Live y prueba `/api/estado` y Swagger; `--frontend <url>` actualiza CORS). Vercel: proyecto nuevo `reservas-restaurante` (`prj_643MP6gXrKqey5wJOUAL7c6HVztg`, separado del otro proyecto del equipo, que no se toca), `frontend/vercel.json` (React Router), `frontend/.vercelignore` y `nube/desplegar-vercel.mjs` (verifica el id del proyecto, pone `VITE_API_URL` y despliega en producción). Desplegado (14/12/2026): backend en Render `reservas-restaurante-api` (https://reservas-restaurante-api.onrender.com, Swagger en `/api/docs`), creado con `nube/desplegar-render.mjs` y una API key con permisos limitados (Services, Deploys, Workspaces lectura); frontend en Vercel https://reservas-restaurante-seven.vercel.app (el dominio asignado es `-seven`, no `reservas-restaurante.vercel.app`) con un token limitado al proyecto; `FRONTEND_URL`/CORS apunta a ese dominio. Datos demo regenerados en Neon el mismo día (reservas del 14/11 al 21/12). Probado en la URL pública: registro, login con CAPTCHA, reserva de cliente, confirmación por Recepción con mesa, comprobante, reporte y log en PDF, gráficos, 403 de Recepción en reportes y Swagger. Los datos demo tienen fechas relativas: antes de presentar en otra fecha, volver a ejecutar `npm run seed:demo:produccion`.

## 12. Diseño del frontend
- Estilo sobrio y profesional, tipo panel administrativo. NADA de emojis en la interfaz.
- Íconos con la librería lucide-react (outline, tamaño 18-20px), solo donde ayuden.
- Paleta: fondo gris muy claro (#F8FAFC), tarjetas blancas con borde fino gris (#E2E8F0) y sombra mínima, texto gris oscuro (#1E293B). Un solo color de acento para botones y enlaces principales: naranja quemado sobrio (#C2410C).
- Sin degradados, sin animaciones llamativas; solo transiciones suaves en hover.
- Tipografía Inter (o la del sistema), títulos en peso semibold, tamaños moderados.
- Tablas limpias con encabezado gris claro, filas con separador fino; estados como badges discretos (verde, amarillo, rojo, gris).
- Botones: primario relleno con el acento, secundario con borde, peligro en rojo.
- Mobile first, con buen espaciado.
- Implementación: los colores están como tokens en `frontend/src/index.css` (`bg-fondo`, `border-borde`, `text-texto`, `text-texto-suave`, `bg-acento`, `bg-acento-suave`) y hay clases reutilizables: `.tarjeta`, `.titulo-pagina`, `.campo`, `.etiqueta`, `.ayuda-campo`, `.error-campo`, `.boton-primario`, `.boton-secundario`, `.boton-peligro`, `.enlace`, `.badge-verde|amarillo|rojo|gris`, `.tabla`. Usarlas en lugar de repetir utilidades.
- Componentes de interfaz reutilizables en `frontend/src/componentes/`: `Interruptor`, `Pestanas`, `Modal`, `ModalConfirmar`, `Alerta`, `ImagenPlato`, `CalendarioFechas`, `BloqueFecha`, `GrillaHorarios`, `SelectorPersonas`, `SelectorMesas`, `MesaIcono`, `TarjetaMesa`, `BotonComprobante` y `Paginador`.
- Gráficos (Recharts, `paginas/reportes/graficos.jsx`): una sola serie en el acento #C2410C, barras de máximo 24 px con punta redondeada, grilla de 1 px #E2E8F0, tooltip con estilo de tarjeta, sin leyenda (el título dice qué se muestra) y siempre con "Ver como tabla". Las mesas se muestran siempre con `TarjetaMesa` (fondo #1E293B, dibujo blanco, capacidad en pastilla de acento).
