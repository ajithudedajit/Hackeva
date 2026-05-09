const router = require('express').Router();
const { chatWithAI, summarize, getChatHistory } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.post('/chat', chatWithAI);
router.post('/summarize', summarize);
router.get('/history', getChatHistory);

module.exports = router;
