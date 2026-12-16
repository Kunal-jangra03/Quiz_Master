const express = require('express');
const router = express.Router();
const multer = require('multer');
const questionController = require('../controllers/questionController');
const { protect, authorize } = require('../middleware/auth');
const { questionValidator } = require('../validators/requestValidators');

// Multer memory storage for CSV upload
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  },
});

router.use(protect);
router.use(authorize('instructor', 'admin'));

router.get('/sample-csv', questionController.getSampleCSVTemplate);
router.get('/', questionController.getQuestions);
router.get('/:id', questionController.getQuestionById);
router.post('/', questionValidator, questionController.createQuestion);
router.put('/:id', questionController.updateQuestion);
router.delete('/:id', questionController.deleteQuestion);
router.post('/import', upload.single('file'), questionController.importQuestions);

module.exports = router;
