const router = require('express').Router();
const { markAttendance, getAttendance, getStudentAttendance } = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.route('/').get(getAttendance).post(authorize('teacher', 'admin'), markAttendance);
router.get('/student/:studentId', getStudentAttendance);

module.exports = router;
