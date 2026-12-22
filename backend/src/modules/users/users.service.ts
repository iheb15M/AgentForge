import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { hashPassword } from '../auth/password.js';
import { User } from './entities/user.entity.js';

export type UserPublic = {
  id: number;
  email: string;
  name: string;
};

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  toPublic(user: User): UserPublic {
    return { id: user.id, email: user.email, name: user.name };
  }

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOne({ where: { email } });
  }

  findById(id: number): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  async register(email: string, password: string, name: string): Promise<User> {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await this.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictException('Email already registered');
    }
    const user = this.users.create({
      email: normalizedEmail,
      name: name.trim(),
      hashedPassword: await hashPassword(password),
    });
    try {
      return await this.users.save(user);
    } catch (error) {
      if (error instanceof QueryFailedError && (error as QueryFailedError & { driverError?: { code?: string } }).driverError?.code === '23505') {
        throw new ConflictException('Email already registered');
      }
      throw error;
    }
  }
}
