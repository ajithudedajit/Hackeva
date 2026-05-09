const router = require('express').Router();
const { getDashboardStats, getAllUsers, approveTeacher, deleteUser } = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));
router.get('/stats', getDashboardStats);
router.get('/users', getAllUsers);
router.put('/users/:id/approve', approveTeacher);
router.delete('/users/:id', deleteUser);

module.exports = router;
