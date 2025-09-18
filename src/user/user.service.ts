import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { MeResponseDto } from './dto';
import { UserDto, UserBodyDto } from './dto';
import { AuthService } from '../auth/auth.service';
import { AuthResponseDto } from 'src/auth/dto';

@Injectable()
export class UserService {
  private readonly logger = new Logger('UserService');

  constructor(
    private readonly redisService: RedisService,
    private readonly authService: AuthService,
  ) {}

  async createUser(user: UserBodyDto): Promise<AuthResponseDto> {
    const createdUser = await this.redisService.createUser(user);
    const token = await this.authService.generateToken(createdUser.user_id);
    
    return {
      access_token: token,
      user_id: createdUser.user_id,
    };
  }

  async getMe(userId: string): Promise<MeResponseDto> {
    const [user, balance] = await Promise.all([
      this.getUser(userId),
      this.getBalance(userId),
    ]);

    return {
      ...user,
      balance,
    };
  }

  async getUser(userId: string): Promise<UserDto> {
    try {
      return await this.redisService.getUser(userId);
    } catch (error) {
      this.logger.error(`Failed to get user`, error);
      throw new HttpException(
        'User not found',
        HttpStatus.NOT_FOUND,
      );
    }
  }

  async getBalance(userId: string): Promise<number> {
    try {
      return await this.redisService.getBalance(userId);
    } catch (error) {
      this.logger.error(`Failed to get balance for user ${userId}`, error);
      throw new HttpException(
        'Failed to get balance',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
