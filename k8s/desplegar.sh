#!/usr/bin/env bash
# Despliega el sistema en Minikube. Ejecutar desde la raíz del proyecto (en Git Bash):
#   bash k8s/desplegar.sh
# Requisitos: Docker Desktop encendido, "minikube start" hecho y el archivo .env de la raíz.
set -euo pipefail

# Lee una variable del .env de la raíz
leer() { grep -E "^$1=" .env | head -1 | cut -d= -f2-; }

echo "== 1. Minikube encendido"
minikube status >/dev/null || { echo "Minikube no está encendido: ejecuta 'minikube start --driver=docker'"; exit 1; }

echo "== 2. Construir las imágenes con Docker y cargarlas en Minikube (imagePullPolicy: Never)"
# (minikube image build falla si la ruta del proyecto tiene espacios; por eso se construye
#  con el Docker de la PC y se copia la imagen al nodo de Minikube con "minikube image load")
docker build -t reservas-backend:1.0 ./backend
# (sin --build-arg VITE_API_URL=/api: Git Bash lo convertiría en "C:/Program Files/Git/api";
#  el Dockerfile ya usa /api por defecto)
docker build -t reservas-frontend:1.0 ./frontend
minikube image load reservas-backend:1.0
minikube image load reservas-frontend:1.0
minikube image ls | grep -q "reservas-backend:1.0" || { echo "La imagen no llegó a Minikube"; exit 1; }

echo "== 3. Namespace y ConfigMap"
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/01-configmap.yaml

echo "== 4. Secret con las contraseñas (tomadas del .env, no se guardan en git)"
kubectl create secret generic reservas-secret -n reservas \
  --from-literal=DB_PASSWORD="$(leer DB_PASSWORD)" \
  --from-literal=JWT_SECRETO="$(leer JWT_SECRETO)" \
  --from-literal=SEED_ADMIN_CORREO="$(leer SEED_ADMIN_CORREO)" \
  --from-literal=SEED_ADMIN_PASSWORD="$(leer SEED_ADMIN_PASSWORD)" \
  --from-literal=CORREO_USUARIO="$(leer CORREO_USUARIO)" \
  --from-literal=CORREO_PASSWORD="$(leer CORREO_PASSWORD)" \
  --dry-run=client -o yaml | kubectl apply -f -

echo "== 5. PostgreSQL, backend (2 réplicas) y frontend"
# ¿Ya estaba desplegado? (entonces habrá que reiniciar los pods para que tomen la imagen nueva)
YA_DESPLEGADO=$(kubectl get deployment backend -n reservas --ignore-not-found -o name)
kubectl apply -f k8s/02-postgres.yaml
kubectl apply -f k8s/03-backend.yaml
kubectl apply -f k8s/04-frontend.yaml

echo "== 6. Esperar a que todo esté listo"
kubectl rollout status deployment/postgres -n reservas --timeout=180s
if [ -n "$YA_DESPLEGADO" ]; then
  kubectl rollout restart deployment/backend deployment/frontend -n reservas
fi
kubectl rollout status deployment/backend -n reservas --timeout=240s
kubectl rollout status deployment/frontend -n reservas --timeout=120s
kubectl get pods -n reservas -o wide

echo "== 7. Abrir el sistema (deja esta terminal abierta mientras lo usas)"
minikube service frontend -n reservas
