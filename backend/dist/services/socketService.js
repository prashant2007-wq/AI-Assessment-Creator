"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.socketService = void 0;
const socket_io_1 = require("socket.io");
class SocketService {
    io = null;
    init(server) {
        this.io = new socket_io_1.Server(server, {
            cors: {
                origin: '*',
                methods: ['GET', 'POST']
            }
        });
        this.io.on('connection', (socket) => {
            console.log(`🔌 Client connected to WebSocket: ${socket.id}`);
            // Allow a client to join a specific room for an assignment ID
            socket.on('join_assignment', (assignmentId) => {
                socket.join(assignmentId);
                console.log(`👤 Client ${socket.id} joined room for assignment: ${assignmentId}`);
            });
            socket.on('disconnect', () => {
                console.log(`🔌 Client disconnected: ${socket.id}`);
            });
        });
        return this.io;
    }
    emitToAssignment(assignmentId, eventName, data) {
        if (this.io) {
            this.io.to(assignmentId).emit(eventName, data);
            console.log(`📡 WebSocket emit to room [${assignmentId}] - Event: [${eventName}]`);
        }
        else {
            console.warn('⚠️ Cannot emit WebSocket event. Socket.io not initialized.');
        }
    }
}
exports.socketService = new SocketService();
