import { Controller, UseFilters } from '@nestjs/common';
import {
  GrpcExceptionFilter,
  GrpcMethod,
  GrpcStreamMethod,
} from '@nestjs/microservices';
import { from, map, type Observable, toArray } from 'rxjs';
import type {
  CreateTaskRequest,
  ImportSummary,
  ListTasksRequest,
  Task,
  TaskById,
} from '../proto/tasks.js';
import { TasksService } from './tasks.service.js';

// Handlers bind to the rpc of the same name: createTask -> CreateTask.
@Controller()
@UseFilters(new GrpcExceptionFilter())
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @GrpcMethod('TasksService')
  createTask({ title }: CreateTaskRequest): Task {
    return this.tasks.create(title);
  }

  @GrpcMethod('TasksService')
  getTask({ id }: TaskById): Task {
    return this.tasks.get(id);
  }

  @GrpcMethod('TasksService')
  listTasks({ done }: ListTasksRequest): Observable<Task> {
    return from(this.tasks.list(done));
  }

  @GrpcStreamMethod('TasksService')
  importTasks(
    requests: Observable<CreateTaskRequest>,
  ): Observable<ImportSummary> {
    return requests.pipe(
      map(({ title }) => title),
      toArray(),
      map((titles) => ({ imported: this.tasks.createMany(titles).length })),
    );
  }

  @GrpcStreamMethod('TasksService')
  toggleTasks(requests: Observable<TaskById>): Observable<Task> {
    return requests.pipe(map(({ id }) => this.tasks.toggle(id)));
  }
}
