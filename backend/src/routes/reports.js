const router = require('express').Router();
const { getStudentReport, sendStudentReport, getStudentsList } = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/students', authorize('teacher', 'admin'), getStudentsList);
router.get('/student/:studentId', authorize('teacher', 'admin'), getStudentReport);
router.post('/send', authorize('teacher', 'admin'), sendStudentReport);

module.exports = router;
