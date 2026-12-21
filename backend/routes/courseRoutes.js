const express = require('express');
const { listCourses, getCourseById } = require('../controllers/courseController');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', listCourses);
router.get('/:id', optionalAuth, getCourseById);

module.exports = router;
