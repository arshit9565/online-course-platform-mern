const express = require('express');
const {
  enrollInCourse,
  getMyEnrollments,
  markLessonComplete
} = require('../controllers/enrollmentController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/my', getMyEnrollments);
router.post('/:courseId', enrollInCourse);
router.patch('/:courseId/lessons/:lessonId/complete', markLessonComplete);

module.exports = router;
