import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { UserService } from './user.service';
import { MeResponseDto } from './dto';
import { UserDto } from './dto/user.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthResponseDto } from '../auth/dto';

@Controller('me')
export class UserController {
  constructor(
    private readonly userService: UserService,
  ) {}

  @Post('')
  async createUser(@Body() user: UserDto): Promise<AuthResponseDto> {
    return await this.userService.createUser(user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('')
  async getMe(@Request() req): Promise<MeResponseDto> {
    const userId = req.user.user_id;
    return await this.userService.getMe(userId);
  }
}
