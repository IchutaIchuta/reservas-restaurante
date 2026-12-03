import { MigrationInterface, QueryRunner } from 'typeorm';

// Esquema inicial completo (todas las tablas). Se genera a partir de las entidades;
// en producción (Docker / Kubernetes) se ejecuta al arrancar en lugar de synchronize.
export class EsquemaInicial1796180822008 implements MigrationInterface {
  name = 'EsquemaInicial1796180822008';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "captchas" ("id" uuid NOT NULL, "texto_hash" character varying(64) NOT NULL, "expira_en" TIMESTAMP WITH TIME ZONE NOT NULL, "usado" boolean NOT NULL DEFAULT false, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_897703cbd18f8ee4d7ed8753adb" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE INDEX "IDX_53a682e0192f07f1f68e3c139d" ON "captchas"  ("expira_en")`);
    await queryRunner.query(`CREATE TABLE "platos" ("id" SERIAL NOT NULL, "categoria_id" integer NOT NULL, "nombre" character varying(80) NOT NULL, "descripcion" character varying(255), "precio" numeric(10,2) NOT NULL, "imagen_url" character varying(500), "fecha_agotado" date, "activo" boolean NOT NULL DEFAULT true, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "actualizado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_b851bff3237683ba320a110787d" UNIQUE ("nombre"), CONSTRAINT "PK_a0a7e4e57175d45f3494200555a" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE TABLE "categorias" ("id" SERIAL NOT NULL, "nombre" character varying(50) NOT NULL, "orden" integer NOT NULL DEFAULT '0', "activo" boolean NOT NULL DEFAULT true, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "actualizado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_ccdf6cd1a34ea90a7233325063d" UNIQUE ("nombre"), CONSTRAINT "PK_3886a26251605c571c6b4f861fe" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE TABLE "mesas" ("id" SERIAL NOT NULL, "numero" integer NOT NULL, "capacidad" integer NOT NULL, "ubicacion" character varying(50) NOT NULL, "activo" boolean NOT NULL DEFAULT true, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "actualizado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_bf3308bfc83976c146d9fd2cf79" UNIQUE ("numero"), CONSTRAINT "PK_ccff054bd3dad6539869d03350c" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE TABLE "configuracion" ("id" integer NOT NULL DEFAULT '1', "nombre_restaurante" character varying(100) NOT NULL, "hora_apertura" TIME NOT NULL, "hora_cierre" TIME NOT NULL, "duracion_turno_min" integer NOT NULL, "dias_maximos_reserva" integer NOT NULL, "anticipacion_minima_min" integer NOT NULL, "anticipacion_cancelacion_min" integer NOT NULL, "tolerancia_min" integer NOT NULL, "minutos_bloqueo" integer NOT NULL, "actualizado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_42615c5e55d08746ae5accfc295" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE TYPE "public"."usuarios_rol_enum" AS ENUM('ADMIN', 'RECEPCION', 'CLIENTE')`);
    await queryRunner.query(`CREATE TABLE "usuarios" ("id" SERIAL NOT NULL, "nombre_completo" character varying(120) NOT NULL, "correo" character varying(120) NOT NULL, "celular" character varying(20), "password_hash" character varying NOT NULL, "rol" "public"."usuarios_rol_enum" NOT NULL DEFAULT 'CLIENTE', "intentos_fallidos" integer NOT NULL DEFAULT '0', "bloqueado_hasta" TIMESTAMP WITH TIME ZONE, "token_recuperacion_hash" character varying, "token_recuperacion_expira" TIMESTAMP WITH TIME ZONE, "activo" boolean NOT NULL DEFAULT true, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "actualizado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_63665765c1a778a770c9bd585d3" UNIQUE ("correo"), CONSTRAINT "PK_d7281c63c176e152e4c531594a8" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE TYPE "public"."reservas_estado_enum" AS ENUM('PENDIENTE', 'CONFIRMADA', 'RECHAZADA', 'CANCELADA', 'ASISTIO', 'NO_ASISTIO')`);
    await queryRunner.query(`CREATE TYPE "public"."reservas_origen_enum" AS ENUM('ONLINE', 'TELEFONO')`);
    await queryRunner.query(`CREATE TABLE "reservas" ("id" SERIAL NOT NULL, "codigo" character varying(20), "cliente_id" integer, "nombre_contacto" character varying(120) NOT NULL, "celular_contacto" character varying(20), "fecha" date NOT NULL, "hora_inicio" TIME NOT NULL, "hora_fin" TIME NOT NULL, "personas" integer NOT NULL, "observacion" character varying(200), "mesa_id" integer, "estado" "public"."reservas_estado_enum" NOT NULL DEFAULT 'PENDIENTE', "motivo_rechazo" character varying(255), "origen" "public"."reservas_origen_enum" NOT NULL, "registrado_por_id" integer, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "actualizado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_f1168a0adfa9811118846cc8fb5" UNIQUE ("codigo"), CONSTRAINT "PK_309c659053bcf5e56f8e40a2b42" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE INDEX "IDX_d8b14610f25e54183f33ff5e59" ON "reservas"  ("fecha", "estado")`);
    await queryRunner.query(`CREATE TYPE "public"."log_accesos_evento_enum" AS ENUM('INGRESO', 'SALIDA', 'INTENTO_FALLIDO', 'BLOQUEO')`);
    await queryRunner.query(`CREATE TABLE "log_accesos" ("id" SERIAL NOT NULL, "correo" character varying(120) NOT NULL, "ip" character varying(60) NOT NULL, "evento" "public"."log_accesos_evento_enum" NOT NULL, "navegador" character varying(120) NOT NULL, "fecha_hora" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "usuario_id" integer, CONSTRAINT "PK_c0c41118ff8ede802cc1363c27a" PRIMARY KEY ("id"))`);
    await queryRunner.query(`ALTER TABLE "platos" ADD CONSTRAINT "FK_be6e8638edd534907940152485d" FOREIGN KEY ("categoria_id") REFERENCES "categorias"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "reservas" ADD CONSTRAINT "FK_f5a0559320f5dec880533a41d2e" FOREIGN KEY ("cliente_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "reservas" ADD CONSTRAINT "FK_d4d544979009adb460c6c97c52e" FOREIGN KEY ("mesa_id") REFERENCES "mesas"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "reservas" ADD CONSTRAINT "FK_27edeb28c78d139681bab875d5f" FOREIGN KEY ("registrado_por_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "log_accesos" ADD CONSTRAINT "FK_88006c23f7058ee739787568913" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "captchas"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_53a682e0192f07f1f68e3c139d"`);
    await queryRunner.query(`DROP TABLE "platos"`);
    await queryRunner.query(`DROP TABLE "categorias"`);
    await queryRunner.query(`DROP TABLE "mesas"`);
    await queryRunner.query(`DROP TABLE "configuracion"`);
    await queryRunner.query(`DROP TYPE "public"."usuarios_rol_enum"`);
    await queryRunner.query(`DROP TABLE "usuarios"`);
    await queryRunner.query(`DROP TYPE "public"."reservas_estado_enum"`);
    await queryRunner.query(`DROP TYPE "public"."reservas_origen_enum"`);
    await queryRunner.query(`DROP TABLE "reservas"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d8b14610f25e54183f33ff5e59"`);
    await queryRunner.query(`DROP TYPE "public"."log_accesos_evento_enum"`);
    await queryRunner.query(`DROP TABLE "log_accesos"`);
    await queryRunner.query(`ALTER TABLE "platos" DROP CONSTRAINT "FK_be6e8638edd534907940152485d"`);
    await queryRunner.query(`ALTER TABLE "reservas" DROP CONSTRAINT "FK_f5a0559320f5dec880533a41d2e"`);
    await queryRunner.query(`ALTER TABLE "reservas" DROP CONSTRAINT "FK_d4d544979009adb460c6c97c52e"`);
    await queryRunner.query(`ALTER TABLE "reservas" DROP CONSTRAINT "FK_27edeb28c78d139681bab875d5f"`);
    await queryRunner.query(`ALTER TABLE "log_accesos" DROP CONSTRAINT "FK_88006c23f7058ee739787568913"`);
  }
}
