import { Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import type { Algorithm } from 'jsonwebtoken';
import { AppConfigService } from '../../config/app-config.service.js';
import { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { hashPassword, verifyPassword } from './password.js';
import { createAccessToken, decodeSubject } from './tokens.js';

@Injectable()
export class AuthService implements OnModuleInit {
  private dummyPasswordHash = '';

  constructor(
    private readonly users: UsersService,
    private readonly config: AppConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.dummyPasswordHash = await hashPassword('not-a-real-password');
  }

  async authenticate(email: string, password: string): Promise<string> {
    const user = await this.users.findByEmail(email.trim().toLowerCase());
    const hashedPassword = user?.hashedPassword ?? this.dummyPasswordHash;
    const passwordMatches = await verifyPassword(password, hashedPassword);
    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const env = this.config.values;
    return createAccessToken(
      String(user.id),
      env.secretKey,
      env.accessTokenExpireMinutes,
      env.jwtAlgorithm as Algorithm,
    );
  }

  async getUserFromToken(token: string): Promise<User | null> {
    try {
      const env = this.config.values;
      const subject = decodeSubject(token, env.secretKey, env.jwtAlgorithm as Algorithm);
      const userId = Number.parseInt(subject, 10);
      if (!Number.isInteger(userId)) {
        return null;
      }
      return await this.users.findById(userId);
    } catch {
      return null;
    }
  }
}
