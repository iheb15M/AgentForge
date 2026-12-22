import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'tones' })
export class Tone {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 32, unique: true })
  name: string;
}
