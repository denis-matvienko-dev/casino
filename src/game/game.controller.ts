import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { GameService } from './game.service';
import { GameDto, StartGameSessionBodyDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('games')
export class GameController {
  constructor(private readonly gameService: GameService) {}

  @Get()
  async getGames(): Promise<GameDto[]> {
    return await this.gameService.getGames();
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  async startGameSession(
    @Body() sessionData: StartGameSessionBodyDto,
    @Request() req,
  ): Promise<void> {
    const userId = req.user.user_id;
    await this.gameService.startGameSession(userId, sessionData);
  }
}
