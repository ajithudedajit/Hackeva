const { Message, ChatRoom } = require('../models/Message');

const createRoom = async (req, res) => {
  try {
    const { name, type, participants, course } = req.body;
    if (type === 'direct' && participants.length === 2) {
      const existing = await ChatRoom.findOne({
        type: 'direct',
        participants: { $all: participants, $size: 2 },
      });
      if (existing) return res.json({ success: true, room: existing });
    }
    const room = await ChatRoom.create({ name, type, participants, course, createdBy: req.user.id });
    res.status(201).json({ success: true, room });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating chat room' });
  }
};

const getRooms = async (req, res) => {
  try {
    const rooms = await ChatRoom.find({
      $or: [
        { participants: req.user.id },
        { type: { $in: ['group', 'course', 'forum'] } }
      ]
    })
      .populate('participants', 'name email avatar role')
      .populate('lastMessage')
      .sort('-updatedAt');
    res.json({ success: true, rooms });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching rooms' });
  }
};

const getMessages = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const messages = await Message.find({ chatRoom: req.params.roomId })
      .populate('sender', 'name avatar role')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit);
    res.json({ success: true, messages: messages.reverse() });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching messages' });
  }
};

const sendMessage = async (req, res) => {
  try {
    const { content, type, fileUrl, fileName } = req.body;
    const message = await Message.create({
      chatRoom: req.params.roomId, sender: req.user.id,
      content, type: type || 'text', fileUrl, fileName,
    });
    await ChatRoom.findByIdAndUpdate(req.params.roomId, { lastMessage: message._id });
    const populated = await message.populate('sender', 'name avatar role');
    res.status(201).json({ success: true, message: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error sending message' });
  }
};

module.exports = { createRoom, getRooms, getMessages, sendMessage };
