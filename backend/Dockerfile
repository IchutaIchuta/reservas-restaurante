# Backend NestJS — imagen en 3 etapas (multi-stage)

# 1) build: instala TODAS las dependencias y compila TypeScript a JavaScript (carpeta dist/)
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# 2) dependencias: solo las de producción (sin TypeScript, Nest CLI, pruebas...)
FROM node:24-alpine AS dependencias
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# 3) produccion: imagen final, pequeña, con el código compilado y las dependencias de producción
FROM node:24-alpine AS produccion
ENV NODE_ENV=production
WORKDIR /app
COPY package.json ./
COPY --from=dependencias /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# Script de datos de demostración (opcional): node scripts/seed-demo.js
COPY scripts ./scripts
# No correr como root
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
