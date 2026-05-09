const router = require('express').Router();
const { createAssignment, getAssignments, getAssignment, submitAssignment, gradeSubmission, submitQuiz, getStudentXP } = require('../controllers/assignmentController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.route('/').get(getAssignments).post(authorize('teacher', 'admin'), createAssignment);
router.get('/xp/:studentId?', getStudentXP);
router.route('/:id').get(getAssignment);
router.post('/:id/submit', authorize('student'), submitAssignment);
router.post('/:id/quiz-submit', authorize('student'), submitQuiz);
router.put('/:id/grade/:studentId', authorize('teacher', 'admin'), gradeSubmission);

module.exports = router;
