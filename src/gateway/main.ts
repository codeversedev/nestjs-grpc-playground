import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { GatewayModule } from './gateway.module.js';

const app = await NestFactory.create(GatewayModule);
app.enableShutdownHooks();
await app.listen(process.env.PORT ?? 3000);
Logger.log(`HTTP gateway listening on ${await app.getUrl()}`, 'Gateway');
