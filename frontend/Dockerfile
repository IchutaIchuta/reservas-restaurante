# Frontend React + Vite — imagen en 2 etapas (multi-stage)

# 1) build: compila la aplicación a archivos estáticos (carpeta dist/)
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# URL de la API que usará el navegador. Por defecto "/api": nginx la reenvía al backend (ver nginx.conf.template)
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# 2) servidor: nginx sirve los archivos estáticos (sin Node.js en la imagen final)
FROM nginx:1.27-alpine AS servidor
# La imagen de nginx reemplaza ${BACKEND_URL} en las plantillas de /etc/nginx/templates al arrancar
ENV BACKEND_URL=http://backend:3000
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
