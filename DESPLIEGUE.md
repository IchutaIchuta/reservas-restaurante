# Despliegue con Docker y Kubernetes

Sistema de Reservas Online para Restaurante: guía de comandos para levantar el sistema
con **Docker Compose** y con **Kubernetes (Minikube)**, explicados para la presentación.

```
                 navegador
                     │
          ┌──────────▼──────────┐
          │ frontend (nginx)    │  sirve React y reenvía /api/... al backend
          └──────────┬──────────┘
                     │ http://backend:3000
          ┌──────────▼──────────┐
          │ backend (NestJS)    │  1 contenedor en Docker, 2 réplicas en Kubernetes
          └──────────┬──────────┘
                     │ postgres:5432 (Kubernetes) / db:5432 (Docker)
          ┌──────────▼──────────┐
          │ PostgreSQL 16       │  datos en un volumen persistente
          └─────────────────────┘
```

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `backend/Dockerfile` | Imagen del backend en 3 etapas: compilar TypeScript, instalar solo dependencias de producción e imagen final con `node:24-alpine` (usuario sin privilegios). |
| `backend/.dockerignore` | Lo que no se copia a la imagen (`node_modules`, `dist`, `.env`...). |
| `frontend/Dockerfile` | Imagen del frontend en 2 etapas: `vite build` con Node y servidor `nginx` con los archivos estáticos. `VITE_API_URL` es un argumento de build (por defecto `/api`). |
| `frontend/nginx.conf.template` | nginx: reenvía `/api/` al backend y devuelve `index.html` en cualquier otra ruta, para que React Router funcione al recargar. `index.html` va sin caché y `/assets/` con caché de 1 año (sus nombres llevan un hash). |
| `docker-compose.yml` | Levanta PostgreSQL, backend y frontend juntos. |
| `.env.example` | Variables para Docker Compose (copiar a `.env`). |
| `k8s/*.yaml` | Manifiestos de Kubernetes (namespace, ConfigMap, PostgreSQL, backend, frontend). |
| `k8s/secret.example.yaml` | Estructura del Secret (el real lo crea el script con los valores del `.env`). |
| `k8s/desplegar.sh` | Construye las imágenes, las carga en Minikube, aplica los manifiestos, reinicia los pods si ya estaba desplegado y abre el sistema. |

### Cambios en el backend para que funcione con varias réplicas

- **CAPTCHA en PostgreSQL** (tabla `captchas`: id, texto hasheado, expira_en, usado). Antes estaba en la
  memoria del proceso: con 2 réplicas, un pod generaba el CAPTCHA y otro, que no lo conocía, lo validaba.
  La validación es un único `UPDATE ... WHERE usado = false AND expira_en > now()`, así que un CAPTCHA
  no se puede usar dos veces aunque llegue a dos pods a la vez. Los vencidos se borran al pedir uno nuevo.
- **Migraciones**: en producción `synchronize` está apagado; las tablas se crean con la migración
  `src/migraciones/…-EsquemaInicial.ts`, que el backend ejecuta al arrancar.
- **Candado de arranque** (`pg_advisory_lock` en `main.ts`): si los 2 pods arrancan a la vez, solo uno
  ejecuta las migraciones y los datos iniciales (ADMIN, configuración, mesas, carta); el otro espera.

---

## 1. Docker Compose

### Preparar

```bash
cp .env.example .env        # y cambiar las contraseñas y el JWT_SECRETO
```

### Comandos

```bash
# Construir las imágenes y levantar los 3 contenedores en segundo plano (-d)
docker compose up --build -d

# Ver el estado: db y backend deben decir "healthy"
docker compose ps

# Ver los logs del backend (migración aplicada, ADMIN creado, "API lista")
docker compose logs -f backend

# Cargar los datos de demostración (10 clientes y 120 reservas) dentro del contenedor
docker compose exec backend node scripts/seed-demo.js

# Entrar a PostgreSQL y ver las tablas
docker compose exec db psql -U reservas -d reservas_db -c "\dt"

# Ver las imágenes construidas y su tamaño
docker images | grep reservas

# Detener (los datos se conservan en el volumen datos_postgres)
docker compose down

# Detener y BORRAR los datos
docker compose down -v
```

Abrir: **http://localhost:8080** (sistema) y **http://localhost:3000/api/docs** (Swagger).

### Qué mostrar en la presentación

- `depends_on` con `condition: service_healthy`: el backend no arranca hasta que PostgreSQL responde a
  `pg_isready`, y el frontend no arranca hasta que el backend responde en `/api/estado`.
- El volumen `datos_postgres`: `docker compose down` y `up` de nuevo, y las reservas siguen ahí.
- Recargar una ruta interna (por ejemplo `/mis-reservas`) no da 404 gracias a `try_files` en nginx.
- Multi-stage: la imagen del frontend no tiene Node.js (solo nginx + archivos estáticos).

---

## 2. Kubernetes con Minikube

### Recursos

| Archivo | Recursos |
|---|---|
| `00-namespace.yaml` | Namespace `reservas` (agrupa todo). |
| `01-configmap.yaml` | ConfigMap `reservas-config`: variables no sensibles (NODE_ENV, DB_HOST, zona horaria...). |
| Secret `reservas-secret` | Contraseña de la base, JWT_SECRETO, datos del ADMIN, Gmail. Lo crea el script desde el `.env`. |
| `02-postgres.yaml` | PersistentVolumeClaim de 1 GiB + Deployment (1 réplica, `pg_isready` como readiness) + Service `postgres`. |
| `03-backend.yaml` | Deployment con **2 réplicas**, probes de startup, readiness y liveness en `/api/estado` + Service `backend` (reparte entre las réplicas). |
| `04-frontend.yaml` | Deployment de nginx + Service **NodePort** 30080 (acceso desde fuera del clúster). |

### Desplegar todo con el script

```bash
minikube start --driver=docker      # una sola vez (o después de reiniciar la PC)
bash k8s/desplegar.sh               # en Git Bash, desde la raíz del proyecto
```

El script hace, en orden:

```bash
# 1. Construir las imágenes con Docker y copiarlas al nodo de Minikube
#    (por eso los Deployments usan imagePullPolicy: Never: no se descargan de ningún registro)
docker build -t reservas-backend:1.0 ./backend
docker build -t reservas-frontend:1.0 ./frontend     # VITE_API_URL=/api por defecto
minikube image load reservas-backend:1.0
minikube image load reservas-frontend:1.0
minikube image ls | grep reservas

# 2. Namespace y ConfigMap
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/01-configmap.yaml

# 3. Secret con los valores del .env (no se guarda ningún archivo con contraseñas)
kubectl create secret generic reservas-secret -n reservas \
  --from-literal=DB_PASSWORD=... --from-literal=JWT_SECRETO=... (etc.) \
  --dry-run=client -o yaml | kubectl apply -f -

# 4. Base de datos, backend y frontend
kubectl apply -f k8s/02-postgres.yaml
kubectl apply -f k8s/03-backend.yaml
kubectl apply -f k8s/04-frontend.yaml

# 5. Esperar a que estén listos (si el sistema ya estaba desplegado, antes reinicia los pods
#    con "kubectl rollout restart" para que tomen las imágenes nuevas)
kubectl rollout status deployment/backend -n reservas

# 6. Abrir el sistema en el navegador (dejar la terminal abierta)
minikube service frontend -n reservas
```

> El frontend se construye **sin** `--build-arg VITE_API_URL=/api`: en Git Bash ese `/api` se convierte
> automáticamente en la ruta `C:/Program Files/Git/api` y el navegador no encuentra la API. El Dockerfile
> ya usa `/api` por defecto.
>
> `minikube image build` no sirve aquí: falla si la ruta del proyecto tiene espacios
> ("UMSA INFORMATICA"). Por eso se construye con Docker y se usa `minikube image load`.
>
> En Windows con el driver Docker, `minikube service` abre un túnel en un puerto de `127.0.0.1`
> (por ejemplo `http://127.0.0.1:54321`) y la terminal debe quedar abierta mientras se usa.

### Las 3 probes del backend

| Probe | Pregunta | Si falla |
|---|---|---|
| `startupProbe` | ¿Ya terminó de arrancar? (migraciones, datos iniciales, esperar el candado). Hasta 150 s. | Mientras no pase, las otras dos no se evalúan: no se reinicia por lento. |
| `readinessProbe` | ¿Puede recibir tráfico? | El Service deja de enviarle peticiones (no se reinicia). |
| `livenessProbe` | ¿Sigue vivo? | Después de 3 fallos seguidos Kubernetes reinicia el contenedor. |

### Comandos para mostrar y revisar

```bash
# Todo lo que hay en el namespace
kubectl get all -n reservas

# Los pods: deben verse 2 de backend, 1 de frontend y 1 de postgres, todos Running y READY 1/1
kubectl get pods -n reservas -o wide

# ConfigMap, Secret y disco persistente
kubectl get configmap,secret,pvc -n reservas
kubectl describe configmap reservas-config -n reservas

# Detalle de un pod (eventos, probes de readiness/liveness)
kubectl describe pod -n reservas -l app=backend

# Logs de las 2 réplicas a la vez (--prefix muestra de qué pod viene cada línea).
# Al arrancar, solo uno dice "Migración aplicada" y "ADMIN por defecto creado"
kubectl logs -n reservas -l app=backend --prefix --tail=30

# Las 2 réplicas detrás del Service backend
kubectl get endpoints backend -n reservas

# Cargar los datos de demostración desde una de las réplicas
kubectl exec -n reservas deploy/backend -- node scripts/seed-demo.js

# Entrar a PostgreSQL
kubectl exec -it -n reservas deploy/postgres -- psql -U reservas -d reservas_db -c "\dt"
```

### Demostraciones

```bash
# Escalar: subir a 3 réplicas y volver a 2
kubectl scale deployment/backend -n reservas --replicas=3
kubectl get pods -n reservas -l app=backend
kubectl scale deployment/backend -n reservas --replicas=2

# Autorrecuperación: borrar un pod del backend; Kubernetes crea otro solo
kubectl delete pod -n reservas -l app=backend --wait=false
kubectl get pods -n reservas -l app=backend -w      # Ctrl+C para salir

# Persistencia: borrar el pod de PostgreSQL; el nuevo usa el mismo PVC y los datos siguen ahí
kubectl delete pod -n reservas -l app=postgres

# Actualizar después de cambiar código: reconstruir la imagen y reiniciar los pods
docker build -t reservas-backend:1.0 ./backend
minikube image load reservas-backend:1.0
kubectl rollout restart deployment/backend -n reservas
```

### Apagar y limpiar

```bash
kubectl delete namespace reservas   # borra todo el sistema (pods, services, secret, PVC)
minikube stop                       # apaga Minikube (minikube start para volver)
```

> **Ojo con los datos:** en Minikube el disco de PostgreSQL es la carpeta
> `/tmp/hostpath-provisioner/reservas/postgres-datos` del nodo, y **no se borra** al eliminar el namespace:
> si se vuelve a desplegar, el PVC nuevo usa la misma carpeta y los datos siguen ahí. Para empezar con la
> base **vacía** (por ejemplo, para ver la migración y el candado en acción):
>
> ```bash
> kubectl delete namespace reservas
> kubectl delete pv --all                                   # volúmenes que quedaron "Released"
> minikube ssh -- "sudo rm -rf /tmp/hostpath-provisioner/reservas"
> bash k8s/desplegar.sh
> kubectl logs -n reservas -l app=backend --prefix | grep -E "Starting|Migración|ADMIN|started"
> ```
>
> Los 2 pods dicen "Starting" a la vez, pero solo uno dice "Migración aplicada" y "ADMIN por defecto
> creado"; el otro arranca unos segundos después, cuando el primero suelta el candado.
> (`minikube stop` + `minikube start` también vacía `/tmp`, y con eso la base.)

---

## 3. Probar el login con varias réplicas

Con 2 réplicas, el Service reparte las peticiones: el `GET /api/auth/captcha` puede llegar a un pod y el
`POST /api/auth/login` al otro. Como el CAPTCHA está en PostgreSQL, el login funciona igual.
Para verlo: iniciar y cerrar sesión varias veces seguidas en el navegador (todas deben funcionar)
y mostrar los CAPTCHA guardados en la base, ya marcados como usados:

```bash
kubectl exec -n reservas deploy/postgres -- psql -U reservas -d reservas_db \
  -c "SELECT id, usado, expira_en FROM captchas ORDER BY creado_en DESC LIMIT 5"
```

Para probar que un CAPTCHA no se puede usar dos veces, enviar de nuevo un id que ya aparece con
`usado = t`: el backend responde 400 "El CAPTCHA es incorrecto o ya venció".

---

## 4. Problemas comunes

| Síntoma | Causa y solución |
|---|---|
| Pods en `ErrImageNeverPull` | La imagen no está dentro de Minikube. Ejecutar `minikube image load reservas-backend:1.0` (y la del frontend) o volver a correr el script. |
| El login dice "No se pudo conectar con el servidor" | La imagen del frontend se construyó con `--build-arg VITE_API_URL=/api` desde Git Bash (ver la nota de arriba). Reconstruir sin ese argumento. |
| Después de actualizar se sigue viendo la versión anterior | nginx manda `index.html` con `Cache-Control: no-cache`, pero si el navegador guardó una versión de antes de ese cambio, recargar una vez con **Ctrl+Shift+R**. |
| `Error: connect ECONNREFUSED ...:5432` en los logs del backend al arrancar | PostgreSQL todavía no aceptaba conexiones. TypeORM reintenta solo; no hace falta hacer nada si después aparece "API lista". |
| `kubectl` no responde ("connection refused") | Minikube está apagado (por ejemplo, después de reiniciar la PC): `minikube start --driver=docker`. |
| `minikube service` abre una página que no carga | La terminal de `minikube service` se cerró: el túnel solo funciona mientras está abierta. Alternativa: `kubectl port-forward -n reservas svc/frontend 8081:80` y abrir http://localhost:8081. |
