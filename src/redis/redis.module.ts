import { Module, forwardRef } from '@nestjs/common';
import { RedisService } from './redis.service';
import { WebSocketModule } from '../websocket/websocket.module';

@Module({
  imports: [forwardRef(() => WebSocketModule)],
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}
