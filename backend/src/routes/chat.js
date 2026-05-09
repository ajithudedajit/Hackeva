const router = require('express').Router();
const { createRoom, getRooms, getMessages, sendMessage } = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.route('/rooms').get(getRooms).post(createRoom);
router.route('/rooms/:roomId/messages').get(getMessages).post(sendMessage);

module.exports = router;
