import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

// CAPTCHA pendiente de validar. Se guarda en la base (no en la memoria del proceso) para que
// funcione con varias réplicas del backend: un pod puede generarlo y otro validarlo.
@Entity('captchas')
export class Captcha {
  @PrimaryColumn('uuid')
  id: string;

  // SHA-256 de (id + texto en minúsculas): el texto nunca se guarda en claro
  @Column({ name: 'texto_hash', length: 64 })
  textoHash: string;

  @Index()
  @Column({ name: 'expira_en', type: 'timestamptz' })
  expiraEn: Date;

  @Column({ default: false })
  usado: boolean;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;
}
