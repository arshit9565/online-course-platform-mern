const express = require('express');
const {
  getInstructorCourses,
  createCourse,
  updateCourse,
  deleteCourse
} = require('../controllers/courseController');
const { addLesson, deleteLesson } = require('../controllers/lessonController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { createPresignedUploadUrl } = require('../config/storage');

const router = express.Router();

router.use(authenticate, authorizeRoles('instructor'));

router.get('/courses', getInstructorCourses);
router.post('/courses', createCourse);
router.put('/courses/:id', updateCourse);
router.delete('/courses/:id', deleteCourse);

router.post('/courses/:courseId/lessons', addLesson);
router.delete('/courses/:courseId/lessons/:lessonId', deleteLesson);

router.post('/media/presign', (req, res) => {
  const { filename, contentType, folder } = req.body || {};
  if (!filename) {
    return res.status(400).json({ error: 'filename is required to generate an upload URL.' });
  }
  const metadata = createPresignedUploadUrl({ filename, contentType, folder });
  return res.json(metadata);
});

module.exports = router;
