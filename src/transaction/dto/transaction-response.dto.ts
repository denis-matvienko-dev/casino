export class TransactionResponseDto {
  id: string;
  userId: string;
  type: 'bet' | 'win' | 'rollback';
  amount: number;
  gameId?: string;
  timestamp: Date;
  status: 'pending' | 'completed' | 'failed';
}
