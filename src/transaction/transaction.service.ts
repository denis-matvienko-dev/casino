import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { TransactionQueryDto, TransactionResponseDto } from './dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class TransactionService {
  private readonly logger = new Logger(TransactionService.name);

  constructor(private readonly redisService: RedisService) {}

  async getUserTransactions(
    userId: string,
    query: TransactionQueryDto,
  ): Promise<TransactionResponseDto[]> {
    try {
      this.logger.log(`Getting transactions for user ${userId}`);
      
      const transactions = await this.redisService.getUserTransactions(userId, query.limit || 50);

      return transactions;
    } catch (error) {
      this.logger.error('Failed to get user transactions', error);
      throw new HttpException(
        'Failed to get user transactions',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async createTransaction(transaction: any): Promise<void> {
    try {
      const transactionId = uuidv4();
      this.logger.log(`Creating transaction ${transactionId}`);
      await this.redisService.addTransaction({ ...transaction, id: transactionId });
    } catch (error) {
      this.logger.error('Failed to create transaction', error);
      throw new HttpException(
        'Failed to create transaction',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
