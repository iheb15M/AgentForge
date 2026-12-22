import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';

type ErrorBody = {
  detail?: unknown;
  message?: unknown;
};

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      if (status === HttpStatus.UNAUTHORIZED) {
        response.setHeader('WWW-Authenticate', 'Bearer');
      }
      response.status(status).json({ detail: this.detailFrom(exception.getResponse()) });
      return;
    }
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({ detail: 'Internal server error' });
  }

  private detailFrom(payload: string | object): unknown {
    if (typeof payload === 'string') {
      return payload;
    }
    const body = payload as ErrorBody;
    if (body.detail !== undefined) {
      return body.detail;
    }
    if (Array.isArray(body.message)) {
      return body.message.map((item) => (typeof item === 'string' ? { msg: item } : item));
    }
    if (typeof body.message === 'string') {
      return body.message;
    }
    return 'Request failed';
  }
}
