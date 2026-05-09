const router = require('express').Router();
const { getNotifications, markAsRead, markAllRead } = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getNotifications);
// IMPORTANT: read-all MUST be before /:id/read — otherwise Express treats "read-all" as an :id param
router.put('/read-all', markAllRead);
router.put('/:id/read', markAsRead);

module.exports = router;
