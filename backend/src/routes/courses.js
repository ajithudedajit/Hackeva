const router = require('express').Router();
const { createCourse, getCourses, getCourse, enrollStudent, updateCourse, deleteCourse } = require('../controllers/courseController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.route('/').get(getCourses).post(authorize('teacher', 'admin'), createCourse);
router.route('/:id').get(getCourse).put(authorize('teacher', 'admin'), updateCourse).delete(authorize('teacher', 'admin'), deleteCourse);
router.post('/:id/enroll', authorize('student', 'admin'), enrollStudent);

module.exports = router;
