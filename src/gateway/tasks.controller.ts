import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  type OnModuleInit,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { from, map, type Observable, toArray } from 'rxjs';
import { z } from 'zod';
import type {
  ImportSummary,
  Task,
  TasksServiceClient,
} from '../proto/tasks.js';

export const TASKS_CLIENT = Symbol('TASKS_CLIENT');

const idParam = z.coerce.number().pipe(z.int32());
const createBody = z.object({ title: z.string() });
const listQuery = z.object({ done: z.stringbool().optional() });
const importBody = z.object({ titles: z.array(z.string()) });
const toggleBody = z.object({ ids: z.array(z.int32()) });

/** Exposes the gRPC service over HTTP. */
@Controller('tasks')
export class GatewayTasksController implements OnModuleInit {
  private tasks: TasksServiceClient;

  constructor(@Inject(TASKS_CLIENT) private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.tasks = this.client.getService<TasksServiceClient>('TasksService');
  }

  @Post()
  create(
    @Body({ schema: createBody }) body: z.infer<typeof createBody>,
  ): Observable<Task> {
    return this.tasks.createTask(body);
  }

  // An HTTP response is a single value, so streamed tasks become an array.
  @Get()
  list(
    @Query({ schema: listQuery }) query: z.infer<typeof listQuery>,
  ): Observable<Task[]> {
    return this.tasks.listTasks(query).pipe(toArray());
  }

  @Get(':id')
  get(@Param('id', { schema: idParam }) id: number): Observable<Task> {
    return this.tasks.getTask({ id });
  }

  @Post('import')
  import(
    @Body({ schema: importBody }) { titles }: z.infer<typeof importBody>,
  ): Observable<ImportSummary> {
    return this.tasks.importTasks(
      from(titles).pipe(map((title) => ({ title }))),
    );
  }

  @Post('toggle')
  @HttpCode(200)
  toggle(
    @Body({ schema: toggleBody }) { ids }: z.infer<typeof toggleBody>,
  ): Observable<Task[]> {
    return this.tasks
      .toggleTasks(from(ids).pipe(map((id) => ({ id }))))
      .pipe(toArray());
  }
}
