import { Server as SocketServer } from 'socket.io';
import { Server as HttpServer } from 'http';

class SocketService {
  private io: SocketServer | null = null;

  public init(server: HttpServer): SocketServer {
    this.io = new SocketServer(server, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST']
      }
    });

    this.io.on('connection', (socket) => {
      console.log(`🔌 Client connected to WebSocket: ${socket.id}`);

      // Allow a client to join a specific room for an assignment ID
      socket.on('join_assignment', (assignmentId: string) => {
        socket.join(assignmentId);
        console.log(`👤 Client ${socket.id} joined room for assignment: ${assignmentId}`);
      });

      socket.on('disconnect', () => {
        console.log(`🔌 Client disconnected: ${socket.id}`);
      });
    });

    return this.io;
  }

  public emitToAssignment(assignmentId: string, eventName: string, data: any): void {
    if (this.io) {
      this.io.to(assignmentId).emit(eventName, data);
      console.log(`📡 WebSocket emit to room [${assignmentId}] - Event: [${eventName}]`);
    } else {
      console.warn('⚠️ Cannot emit WebSocket event. Socket.io not initialized.');
    }
  }
}

export const socketService = new SocketService();
