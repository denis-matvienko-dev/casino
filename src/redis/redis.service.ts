import { HttpException, HttpStatus, Injectable, Logger, OnModuleInit, Inject, forwardRef } from '@nestjs/common';
import { createClient, RedisClientType } from 'redis';
import { StartGameSessionBodyDto } from 'src/game/dto';
import { TransactionResponseDto } from 'src/transaction/dto';
import { UserBodyDto } from 'src/user/dto';
import { UserDto } from 'src/user/dto/user.dto';
import { v4 as uuidv4 } from 'uuid';
import { WebSocketGateway } from '../websocket/websocket.gateway';

@Injectable()
export class RedisService implements OnModuleInit {
  private readonly logger = new Logger(RedisService.name);
  private client: RedisClientType;

  constructor(
    @Inject(forwardRef(() => WebSocketGateway))
    private readonly webSocketGateway: WebSocketGateway,
  ) {}

  async onModuleInit() {
    this.client = createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
    });

    this.client.on('error', (err) => {
      this.logger.error('Redis Client Error', err);
    });

    this.client.on('connect', () => {
      this.logger.log('Connected to Redis');
    });

    await this.client.connect();
  }

  async createUser(user: UserBodyDto): Promise<UserDto> {
    const userId = uuidv4();
    const userWithId = { ...user, user_id: userId };
    await this.client.set(`user:${userId}`, JSON.stringify(userWithId));
    await this.initBalance(userId);

    return userWithId;
  }

  async getUser(userId: string): Promise<UserDto> {
    const user = await this.client.get(`user:${userId}`);

    return user ? JSON.parse(user) : null;
  }

  async initBalance(userId: string): Promise<void> {
    await this.client.set(`balance:${userId}`, '0');
  }

  async getBalance(userId: string): Promise<number> {
    const balance = await this.client.get(`balance:${userId}`);
    return balance ? parseFloat(balance) : 0;
  }

  async incrementBalance(userId: string, amount: number): Promise<number> {
    const newBalance = await this.client.incrByFloat(`balance:${userId}`, amount);
    
    this.webSocketGateway.broadcastBalanceUpdate(userId, newBalance);
    
    return newBalance;
  }

  async decrementBalance(userId: string, amount: number): Promise<number> {
    const newBalance = await this.client.incrByFloat(`balance:${userId}`, -amount);
    
    this.webSocketGateway.broadcastBalanceUpdate(userId, newBalance);
    
    return newBalance;
  }

  async addTransaction(transaction: TransactionResponseDto): Promise<void> {
    const key = `user_transactions:${transaction.userId}`;
    await this.client.lPush(key, transaction);
  }

  async getUserTransactions(userId: string, limit: number): Promise<TransactionResponseDto[]> {
    const transactions = await this.client.lRange(`user_transactions:${userId}`, 0, limit - 1);
    return transactions.map((transaction) => JSON.parse(transaction));
  }

  async setCache(key: string, value: any, ttlSeconds: number = 3600): Promise<void> {
    await this.client.setEx(key, ttlSeconds, JSON.stringify(value));
  }

  async startGameSession(user_id: string, sessionData: StartGameSessionBodyDto): Promise<void> {
    const existingSession = await this.client.get(`game_session:${user_id}:${sessionData.game_id}`);
    if (existingSession) {
      throw new HttpException('Game session already exists', HttpStatus.BAD_REQUEST);
    }

    const key = `game_session:${user_id}:${sessionData.game_id}`;
    await this.client.hSet(key, sessionData);
  }

  async getCache(key: string): Promise<any> {
    const value = await this.client.get(key);
    return value ? JSON.parse(value) : null;
  }

  async deleteGameSession(userId: string, gameId: string): Promise<void> {
    const sessionKey = `game_session:${userId}:${gameId}`;
    await this.client.del(sessionKey);
  }
}
