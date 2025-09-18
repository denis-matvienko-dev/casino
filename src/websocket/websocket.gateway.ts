import {
  WebSocketGateway as WSGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

@WSGateway({
  cors: {
    origin: '*',
  },
  namespace: '/casino',
})
export class WebSocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(WebSocketGateway.name);
  private connectedClients = new Map<string, AuthenticatedSocket>();
  private gameSessions = new Map<string, Set<string>>();

  constructor(private readonly jwtService: JwtService) {}

  async handleConnection(client: AuthenticatedSocket) {
    this.logger.log(`Client attempting to connect: ${client.id}`);
    
    try {
      const token = client.handshake.auth?.token || client.handshake.query?.token;
      
      if (!token) {
        this.logger.warn(`Client ${client.id} connected without token`);
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token as string);
      client.userId = payload.sub;
      
      this.connectedClients.set(client.id, client);
      this.logger.log(`Client ${client.id} connected for user ${client.userId}`);
      
      client.join(`user:${client.userId}`);
      
    } catch (error) {
      this.logger.error(`Authentication failed for client ${client.id}:`, error);
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    
    if (client.userId) {
      const userSessions = this.gameSessions.get(client.userId);
      if (userSessions) {
        userSessions.delete(client.id);
        if (userSessions.size === 0) {
          this.gameSessions.delete(client.userId);
        }
      }
    }
    
    this.connectedClients.delete(client.id);
  }

  broadcastBalanceUpdate(userId: string, newBalance: number) {
    this.server.to(`user:${userId}`).emit('balance_updated', {
      userId,
      balance: newBalance,
      timestamp: new Date().toISOString(),
    });
    
    this.logger.log(`Balance update broadcasted for user ${userId}: ${newBalance}`);
  }
}
