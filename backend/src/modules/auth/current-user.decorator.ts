import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { User } from '../users/entities/user.entity.js';
import type { AuthenticatedRequest } from './auth.guard.js';

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): User => {
  return context.switchToHttp().getRequest<AuthenticatedRequest>().user;
});
