import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { ClientsModule } from '@nestjs/microservices';
import { tasksGrpcOptions } from '../proto/tasks.js';
import { GrpcErrorFilter } from './grpc-error.filter.js';
import { GatewayTasksController, TASKS_CLIENT } from './tasks.controller.js';

@Module({
  imports: [
    ClientsModule.registerAsync([
      { name: TASKS_CLIENT, useFactory: tasksGrpcOptions },
    ]),
  ],
  controllers: [GatewayTasksController],
  providers: [
    { provide: APP_PIPE, useValue: new StandardSchemaValidationPipe() },
    { provide: APP_FILTER, useClass: GrpcErrorFilter },
  ],
})
export class GatewayModule {}
