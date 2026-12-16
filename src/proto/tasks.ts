import { join } from 'node:path';
import { type GrpcOptions, Transport } from '@nestjs/microservices';
import type { Observable } from 'rxjs';

// These types mirror tasks.proto by hand: update both together.

export interface Task {
  id: number;
  title: string;
  done: boolean;
}

export interface CreateTaskRequest {
  title: string;
}

export interface TaskById {
  id: number;
}

export interface ListTasksRequest {
  done?: boolean;
}

export interface ImportSummary {
  imported: number;
}

/** The service as seen by a client: every method returns an Observable. */
export interface TasksServiceClient {
  createTask(request: CreateTaskRequest): Observable<Task>;
  getTask(request: TaskById): Observable<Task>;
  listTasks(request: ListTasksRequest): Observable<Task>;
  importTasks(
    requests: Observable<CreateTaskRequest>,
  ): Observable<ImportSummary>;
  toggleTasks(requests: Observable<TaskById>): Observable<Task>;
}

/** Transport options shared by the server and its clients. */
export function tasksGrpcOptions(): GrpcOptions {
  return {
    transport: Transport.GRPC,
    options: {
      package: 'tasks',
      protoPath: join(import.meta.dirname, 'tasks.proto'),
      url: process.env.GRPC_URL ?? 'localhost:50051',
      // Send false, 0 and '' explicitly instead of leaving the fields out.
      loader: { defaults: true },
    },
  };
}
