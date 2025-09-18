import { Injectable, Logger, HttpException, HttpStatus, Inject, forwardRef } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { GameDto, StartGameSessionBodyDto } from './dto';
import { WebSocketGateway } from '../websocket/websocket.gateway';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class GameService {
  private readonly logger = new Logger(GameService.name);
  private readonly CACHE_KEY = 'games:list';
  private readonly CACHE_TTL = 3600; // 1 hour

  constructor(
    private readonly redisService: RedisService,
    @Inject(forwardRef(() => WebSocketGateway))
    private readonly webSocketGateway: WebSocketGateway,
  ) {}

  async getGames(): Promise<GameDto[]> {
    try {
      const cachedGames = await this.redisService.getCache(this.CACHE_KEY);
      if (cachedGames) {
        this.logger.log('Games retrieved from cache');
        return cachedGames;
      }

      const gamesPath = path.join(__dirname, 'db', 'games.json');
      const gamesData = fs.readFileSync(gamesPath, 'utf8');
      const games: GameDto[] = JSON.parse(gamesData);

      await this.redisService.setCache(this.CACHE_KEY, games, this.CACHE_TTL);
      this.logger.log('Games loaded from file and cached');

      return games;
    } catch (error) {
      this.logger.error('Error retrieving games', error);
      throw new HttpException(
        'Failed to retrieve games',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async startGameSession(userId: string, sessionData: StartGameSessionBodyDto): Promise<void> {
    const game = await this.getGames().then(games => games.find(game => game.id === sessionData.game_id));
    if (!game) {
      throw new HttpException('Game not found', HttpStatus.NOT_FOUND);
    }

    await this.redisService.startGameSession(userId, sessionData);
    
    this.logger.log(`Game session started for user ${userId} with game ${sessionData.game_id}`);
  }
}
