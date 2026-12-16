# nestjs-grpc-playground

An example [NestJS](https://nestjs.com) 12 gRPC project: a Tasks service that uses all four kinds of RPC, and an HTTP gateway that calls it.

```
curl ──HTTP──> gateway (:3000) ──gRPC──> server (:50051)
```

## Run it

Requires Node.js 22.12 or newer (except 23).

```bash
npm install
npm run build
```

Then start each app in its own terminal:

```bash
npm run start:server
```

```bash
npm run start:gateway
```

To rebuild and restart on changes, run `npm run build:watch`, `npm run dev:server` and `npm run dev:gateway` in three terminals. Restart the server and gateway by hand after editing the `.proto` file.

## Try it

| RPC           | Kind                    | HTTP request                                                          |
| ------------- | ----------------------- | --------------------------------------------------------------------- |
| `CreateTask`  | Unary                   | `curl localhost:3000/tasks --json '{"title":"Learn gRPC"}'`           |
| `GetTask`     | Unary                   | `curl localhost:3000/tasks/1`                                         |
| `ListTasks`   | Server streaming        | `curl 'localhost:3000/tasks?done=false'`                              |
| `ImportTasks` | Client streaming        | `curl localhost:3000/tasks/import --json '{"titles":["one","two"]}'`  |
| `ToggleTasks` | Bidirectional streaming | `curl localhost:3000/tasks/toggle --json '{"ids":[1,2]}'`             |

The gateway collects streamed tasks into one JSON array. To watch messages arrive one by one, call the server directly with [grpcurl](https://github.com/fullstorydev/grpcurl):

```bash
grpcurl -plaintext -import-path src/proto -proto tasks.proto localhost:50051 tasks.TasksService/ListTasks
```

Errors keep their meaning across the gateway: `NOT_FOUND` becomes 404, `INVALID_ARGUMENT` 400 and `UNAVAILABLE` 503.

## Layout

- `src/proto/`: the `.proto` contract, matching TypeScript types (written by hand, so update both together) and the shared transport options
- `src/server/`: the gRPC server, with an in-memory store that empties on restart
- `src/gateway/`: the HTTP gateway and gRPC client

## Configuration

| Variable   | Used by         | Default           |
| ---------- | --------------- | ----------------- |
| `GRPC_URL` | server, gateway | `localhost:50051` |
| `PORT`     | gateway         | `3000`            |

Connections are unencrypted. Set `credentials` in `tasksGrpcOptions()` before using this outside your machine.

## Test

```bash
npm test
npm run test:e2e
```
