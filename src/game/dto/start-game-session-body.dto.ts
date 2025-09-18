export class StartGameSessionBodyDto {
  game_id: number;
  locale: string;
  client_type: string;
  ip: string;
  currency: string;
  rtp: number;
  url: {
    return_url: string;
    deposit_url: string;
  };
}
