require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');

const app = express();
const server = http.createServer(app);

const ORIGIN = process.env.FRONTEND_URL || 'http://localhost:3000';

// Socket.IO setup
const io = new Server(server, {
  cors: { origin: ORIGIN, credentials: true },
});

const startServer = async () => {
  // Connect to database (falls back to in-memory if MongoDB unavailable)
  await connectDB();

  // Seed demo accounts
  const User = require('./models/User');
  const demoUsers = [
    { name: 'Admin User', email: 'admin@graamshiksha.in', password: 'admin123', role: 'admin', isApproved: true, college: 'GraamShiksha HQ' },
    { name: 'Teacher Ramesh', email: 'teacher@graamshiksha.in', password: 'teacher123', role: 'teacher', isApproved: true, college: 'Govt Degree College' },
    { name: 'Student Priya', email: 'student@graamshiksha.in', password: 'student123', role: 'student', isApproved: true, college: 'Govt Degree College' },
    { name: 'Parent Sharma', email: 'parent@graamshiksha.in', password: 'parent123', role: 'parent', isApproved: true },
  ];
  try {
    for (const u of demoUsers) {
      const existing = await User.findOne({ email: u.email });
      if (!existing) {
        await User.create(u);
      }
    }
  } catch (err) {
    console.log('Failed to seed demo users (in-memory DB proxy might lack some methods, ignoring)');
  }

  // Security middleware
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: ORIGIN, credentials: true }));
  app.use(compression()); // Compress responses for low-bandwidth
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true }));

  if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
  }

  // Rate limiting
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200, message: 'Too many requests' });
  app.use('/api/', limiter);

  // API Routes
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/courses', require('./routes/courses'));
  app.use('/api/assignments', require('./routes/assignments'));
  app.use('/api/attendance', require('./routes/attendance'));
  app.use('/api/chat', require('./routes/chat'));
  app.use('/api/notifications', require('./routes/notifications'));
  app.use('/api/ai', require('./routes/ai'));
  app.use('/api/admin', require('./routes/admin'));
  app.use('/api/reports', require('./routes/reports'));

  // Health check
  app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

  // Socket.IO real-time events
  const { Message, ChatRoom } = require('./models/Message');
  const jwt = require('jsonwebtoken');
  const onlineUsers = new Map();

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Try to identify user from auth token
    let socketUserId = null;
    try {
      const token = socket.handshake.auth?.token;
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'graamshiksha_secret_key_2024');
        socketUserId = decoded.id;
      }
    } catch (e) { /* ignore invalid tokens */ }

    socket.on('user_online', (userId) => {
      onlineUsers.set(userId, socket.id);
      io.emit('online_users', Array.from(onlineUsers.keys()));
    });

    // Also support the namespaced version
    socket.on('user:online', (userId) => {
      onlineUsers.set(userId, socket.id);
      io.emit('online_users', Array.from(onlineUsers.keys()));
    });

    socket.on('join_room', (roomId) => {
      socket.join(roomId);
      console.log(`Socket ${socket.id} joined room ${roomId}`);
    });

    // Also support namespaced version
    socket.on('chat:join', (roomId) => {
      socket.join(roomId);
    });

    socket.on('send_message', async (data) => {
      try {
        const senderId = data.senderId || socketUserId;
        if (!senderId || !data.roomId || !data.content) return;

        // Save message to database
        const message = await Message.create({
          chatRoom: data.roomId,
          sender: senderId,
          content: data.content,
          type: data.type || 'text',
        });

        // Update room's last message
        await ChatRoom.findByIdAndUpdate(data.roomId, { lastMessage: message._id });

        // Populate sender info
        const populated = await message.populate('sender', 'name avatar role');

        // Broadcast to everyone in the room (including sender for confirmation)
        io.to(data.roomId).emit('message', {
          _id: populated._id,
          sender: populated.sender,
          content: populated.content,
          type: populated.type,
          createdAt: populated.createdAt,
          chatRoom: data.roomId,
        });
      } catch (err) {
        console.error('Error saving socket message:', err.message);
      }
    });

    // Also support namespaced version
    socket.on('chat:message', async (data) => {
      try {
        const senderId = data.senderId || socketUserId;
        if (!senderId || !data.roomId || !data.content) return;
        const message = await Message.create({
          chatRoom: data.roomId, sender: senderId,
          content: data.content, type: data.type || 'text',
        });
        await ChatRoom.findByIdAndUpdate(data.roomId, { lastMessage: message._id });
        const populated = await message.populate('sender', 'name avatar role');
        io.to(data.roomId).emit('message', {
          _id: populated._id, sender: populated.sender,
          content: populated.content, type: populated.type,
          createdAt: populated.createdAt, chatRoom: data.roomId,
        });
      } catch (err) {
        console.error('Error saving socket message:', err.message);
      }
    });

    socket.on('chat:typing', (data) => {
      socket.to(data.roomId).emit('chat:typing', data);
    });

    socket.on('typing', (data) => {
      socket.to(data.roomId).emit('typing', data);
    });

    // ─── Live Class Signaling ───
    socket.on('live-class:start', (data) => {
      // data: { courseId, teacherName, teacherId }
      socket.join(`live-${data.courseId}`);
      io.emit('live-class:started', data);
      console.log(`Live class started for course ${data.courseId} by ${data.teacherName}`);
    });

    socket.on('live-class:stop', (data) => {
      io.emit('live-class:stopped', data);
      console.log(`Live class stopped for course ${data.courseId}`);
    });

    socket.on('live-class:join', (data) => {
      socket.join(`live-${data.courseId}`);
      socket.to(`live-${data.courseId}`).emit('live-class:viewer-joined', {
        studentName: data.studentName,
        studentId: data.studentId,
      });
    });

    socket.on('live-class:signal', (data) => {
      // WebRTC signaling relay
      const { courseId, signal, from, to } = data;
      if (to) {
        const targetSocketId = onlineUsers.get(to);
        if (targetSocketId) {
          io.to(targetSocketId).emit('live-class:signal', { signal, from, courseId });
        }
      } else {
        socket.to(`live-${courseId}`).emit('live-class:signal', { signal, from, courseId });
      }
    });

    socket.on('live-class:offer', (data) => {
      socket.to(`live-${data.courseId}`).emit('live-class:offer', data);
    });

    socket.on('live-class:answer', (data) => {
      socket.to(`live-${data.courseId}`).emit('live-class:answer', data);
    });

    socket.on('live-class:ice-candidate', (data) => {
      socket.to(`live-${data.courseId}`).emit('live-class:ice-candidate', data);
    });

    socket.on('disconnect', () => {
      for (const [userId, socketId] of onlineUsers.entries()) {
        if (socketId === socket.id) { onlineUsers.delete(userId); break; }
      }
      io.emit('online_users', Array.from(onlineUsers.keys()));
    });
  });

  // Error handling
  app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  });

  const PORT = process.env.PORT || 5000;
  server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
};

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
