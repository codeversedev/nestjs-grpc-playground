import { type AddressInfo, createServer } from 'node:net';
import type { INestApplication, INestMicroservice } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { GatewayModule } from '../src/gateway/gateway.module.js';
import { tasksGrpcOptions } from '../src/proto/tasks.js';
import { ServerModule } from '../src/server/server.module.js';

async function freePort(): Promise<number> {
  const probe = createServer();
  await new Promise<void>((resolve) => probe.listen(0, resolve));
  const { port } = probe.address() as AddressInfo;
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

// Real HTTP -> gateway -> real gRPC -> server, on a free port.
describe('Tasks (e2e)', () => {
  let server: INestMicroservice;
  let gateway: INestApplication<App>;

  beforeEach(async () => {
    vi.stubEnv('GRPC_URL', `localhost:${await freePort()}`);

    const serverRef = await Test.createTestingModule({
      imports: [ServerModule],
    }).compile();
    server = serverRef.createNestMicroservice(tasksGrpcOptions());
    await server.listen();

    const gatewayRef = await Test.createTestingModule({
      imports: [GatewayModule],
    }).compile();
    gateway = gatewayRef.createNestApplication();
    await gateway.init();
  });

  afterEach(async () => {
    await gateway.close();
    await server.close();
    vi.unstubAllEnvs();
  });

  const http = () => request(gateway.getHttpServer());

  it('creates and fetches a task (unary)', async () => {
    const task = { id: 1, title: 'Learn gRPC', done: false };
    await http().post('/tasks').send({ title: 'Learn gRPC' }).expect(201, task);
    await http().get('/tasks/1').expect(200, task);
  });

  it('imports, toggles and lists tasks (streaming)', async () => {
    await http()
      .post('/tasks/import')
      .send({ titles: ['a', 'b', 'c'] })
      .expect(201, { imported: 3 });

    await http()
      .post('/tasks/toggle')
      .send({ ids: [1, 3] })
      .expect(200, [
        { id: 1, title: 'a', done: true },
        { id: 3, title: 'c', done: true },
      ]);

    const all = await http().get('/tasks').expect(200);
    expect(all.body).toHaveLength(3);
    await http()
      .get('/tasks?done=false')
      .expect(200, [{ id: 2, title: 'b', done: false }]);
  });

  it('maps gRPC errors to HTTP statuses', async () => {
    await http()
      .get('/tasks/99')
      .expect(404, { statusCode: 404, message: 'Task 99 not found' });
    await http()
      .post('/tasks')
      .send({ title: ' ' })
      .expect(400, { statusCode: 400, message: 'title must not be empty' });
    await http()
      .post('/tasks/toggle')
      .send({ ids: [99] })
      .expect(404);
  });

  it('rejects malformed input at the gateway', async () => {
    await http().get('/tasks/abc').expect(400);
    await http().post('/tasks').send({}).expect(400);
    await http().post('/tasks/import').send({ titles: 'a' }).expect(400);
  });

  it('returns 503 when the gRPC server is down', async () => {
    await server.close();
    await http().get('/tasks').expect(503, {
      statusCode: 503,
      message: 'Tasks service is unavailable',
    });
  });
});
