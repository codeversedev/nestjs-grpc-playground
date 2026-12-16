import { GrpcStatus } from '@nestjs/microservices';
import { TasksService } from './tasks.service.js';

describe('TasksService', () => {
  let service: TasksService;

  beforeEach(() => {
    service = new TasksService();
  });

  it('creates tasks with increasing ids and trimmed titles', () => {
    expect(service.create(' one ')).toEqual({
      id: 1,
      title: 'one',
      done: false,
    });
    expect(service.create('two').id).toBe(2);
  });

  it('imports nothing when one title is empty', () => {
    expect(() => service.createMany(['ok', '  '])).toThrow(
      expect.objectContaining({ code: GrpcStatus.INVALID_ARGUMENT }),
    );
    expect(service.list()).toEqual([]);
  });

  it('toggles and filters by done', () => {
    service.createMany(['one', 'two']);
    expect(service.toggle(1).done).toBe(true);
    expect(service.list(true).map(({ id }) => id)).toEqual([1]);
    expect(service.list(false).map(({ id }) => id)).toEqual([2]);
  });

  it('rejects an unknown id', () => {
    expect(() => service.get(99)).toThrow(
      expect.objectContaining({ code: GrpcStatus.NOT_FOUND }),
    );
  });
});
