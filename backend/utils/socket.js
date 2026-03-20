const jwt = require('jsonwebtoken');

// Map of userId -> socket id (for targeted notifications)
const onlineUsers = new Map();

const initSocket = (io) => {
  // Middleware: authenticate socket connection using access token
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication error'));

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`[Socket] User connected: ${socket.userId}`);
    onlineUsers.set(socket.userId, socket.id);

    // Join role-based rooms for broadcasting
    socket.join(`role:${socket.userRole}`);
    socket.join(`user:${socket.userId}`);

    socket.on('disconnect', () => {
      onlineUsers.delete(socket.userId);
      console.log(`[Socket] User disconnected: ${socket.userId}`);
    });
  });
};

// Send notification to a specific user
const notifyUser = (io, userId, event, data) => {
  io.to(`user:${userId}`).emit(event, data);
};

// Broadcast to all users with a specific role
const notifyRole = (io, role, event, data) => {
  io.to(`role:${role}`).emit(event, data);
};

module.exports = { initSocket, notifyUser, notifyRole, onlineUsers };