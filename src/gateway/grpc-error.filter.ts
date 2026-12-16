import {
  type ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { GrpcStatus } from '@nestjs/microservices';

const HTTP_STATUS: Partial<Record<number, HttpStatus>> = {
  [GrpcStatus.INVALID_ARGUMENT]: HttpStatus.BAD_REQUEST,
  [GrpcStatus.NOT_FOUND]: HttpStatus.NOT_FOUND,
  [GrpcStatus.UNAVAILABLE]: HttpStatus.SERVICE_UNAVAILABLE,
};

/** Turns gRPC errors into HTTP ones. Unmapped codes stay a generic 500. */
@Catch()
export class GrpcErrorFilter extends BaseExceptionFilter {
  override catch(exception: unknown, host: ArgumentsHost) {
    super.catch(toHttpException(exception) ?? exception, host);
  }
}

function toHttpException(exception: unknown): HttpException | undefined {
  if (!(exception instanceof Error) || !('code' in exception)) return;
  const status = HTTP_STATUS[exception.code as number];
  if (!status) return;
  // `details` is the server's message; `message` also has the code prefixed.
  const message =
    status === HttpStatus.SERVICE_UNAVAILABLE
      ? 'Tasks service is unavailable'
      : (exception as Error & { details?: string }).details;
  return new HttpException({ statusCode: status, message }, status);
}
