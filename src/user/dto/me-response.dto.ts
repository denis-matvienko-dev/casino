import { UserDto } from "./user.dto";

export class MeResponseDto extends UserDto {
  balance: number;
}
