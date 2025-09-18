import {
  Controller,
  Get,
  Request,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TransactionService } from './transaction.service';
import { TransactionQueryDto, TransactionResponseDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('transactions')
export class TransactionController {
  constructor(private readonly transactionService: TransactionService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async getUserTransactions(
    @Request() req,
    @Query() query: TransactionQueryDto,
  ): Promise<TransactionResponseDto[]> {
    const userId = req.user.user_id;
    return this.transactionService.getUserTransactions(userId, query);
  }
}
