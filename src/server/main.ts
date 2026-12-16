import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { MicroserviceOptions } from '@nestjs/microservices';
import { tasksGrpcOptions } from '../proto/tasks.js';
import { ServerModule } from './server.module.js';

const grpc = tasksGrpcOptions();
const app = await NestFactory.createMicroservice<MicroserviceOptions>(
  ServerModule,
  grpc,
);
app.enableShutdownHooks();
await app.listen();
Logger.log(`gRPC server listening on ${grpc.options.url}`, 'Server');
