const router = require('express').Router();
const { register, login, getMe, updateProfile, googleLogin } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { registerValidation, loginValidation, handleValidation } = require('../middleware/validation');

router.post('/register', registerValidation, handleValidation, register);
router.post('/login', loginValidation, handleValidation, login);
router.post('/google', googleLogin);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

module.exports = router;
