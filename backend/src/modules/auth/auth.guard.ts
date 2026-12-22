import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { User } from '../users/entities/user.entity.js';
import { AuthService } from './auth.service.js';

export type AuthenticatedRequest = Request & { user: User };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : '';
    const user = token ? await this.auth.getUserFromToken(token) : null;
    if (!user) {
      throw new UnauthorizedException('Could not validate credentials');
    }
    request.user = user;
    return true;
  }
}
