import { Injectable } from '@nestjs/common';
import {
  GrpcInvalidArgumentException,
  GrpcNotFoundException,
} from '@nestjs/microservices';
import type { Task } from '../proto/tasks.js';

/** In-memory store: tasks are lost when the server restarts. */
@Injectable()
export class TasksService {
  private readonly tasks = new Map<number, Task>();
  private nextId = 1;

  create(title: string): Task {
    return this.createMany([title])[0];
  }

  /** Validates every title first, so a bad one leaves nothing half-imported. */
  createMany(titles: string[]): Task[] {
    const trimmed = titles.map((title) => title.trim());
    if (trimmed.includes('')) {
      throw new GrpcInvalidArgumentException('title must not be empty');
    }
    return trimmed.map((title) => {
      const task: Task = { id: this.nextId++, title, done: false };
      this.tasks.set(task.id, task);
      return task;
    });
  }

  get(id: number): Task {
    const task = this.tasks.get(id);
    if (!task) {
      throw new GrpcNotFoundException(`Task ${id} not found`);
    }
    return task;
  }

  list(done?: boolean): Task[] {
    const tasks = [...this.tasks.values()];
    return done === undefined
      ? tasks
      : tasks.filter((task) => task.done === done);
  }

  toggle(id: number): Task {
    const task = this.get(id);
    const updated = { ...task, done: !task.done };
    this.tasks.set(id, updated);
    return updated;
  }
}
