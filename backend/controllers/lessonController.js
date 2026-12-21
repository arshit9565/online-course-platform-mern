const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');

async function recalculateCourseEnrollments(courseId) {
  const totalLessons = await Lesson.countDocuments({ courseId });
  const enrollments = await Enrollment.find({ courseId });
  const lessonIds = await Lesson.find({ courseId }).distinct('_id');
  const validSet = new Set(lessonIds.map((id) => id.toString()));

  await Promise.all(
    enrollments.map(async (enrollment) => {
      enrollment.completedLessonIds = enrollment.completedLessonIds.filter((lid) =>
        validSet.has(lid.toString())
      );
      enrollment.progressPercent =
        totalLessons === 0
          ? 0
          : Math.round((enrollment.completedLessonIds.length / totalLessons) * 100);
      await enrollment.save();
    })
  );
}

async function addLesson(req, res, next) {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found.' });
    }
    if (course.instructorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only add lessons to your own courses.' });
    }

    const {
      title,
      contentType = 'video',
      mediaUrl = '',
      body = '',
      quizOptions = [],
      duration = 10,
      order
    } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Lesson title is required.' });
    }

    const nextOrder =
      order !== undefined
        ? Number(order)
        : (await Lesson.countDocuments({ courseId: course._id })) + 1;

    const lesson = await Lesson.create({
      courseId: course._id,
      title: String(title).trim(),
      contentType,
      mediaUrl: String(mediaUrl || '').trim(),
      body: String(body || '').trim(),
      quizOptions: Array.isArray(quizOptions) ? quizOptions : [],
      duration: Math.max(1, Number(duration) || 10),
      order: Math.max(1, nextOrder)
    });

    await recalculateCourseEnrollments(course._id);
    return res.status(201).json({ lesson });
  } catch (err) {
    return next(err);
  }
}

async function deleteLesson(req, res, next) {
  try {
    const { courseId, lessonId } = req.params;
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found.' });
    }
    if (course.instructorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only delete lessons from your own courses.' });
    }

    const lesson = await Lesson.findOneAndDelete({ _id: lessonId, courseId: course._id });
    if (!lesson) {
      return res.status(404).json({ error: 'Lesson not found.' });
    }

    await recalculateCourseEnrollments(course._id);
    return res.json({ message: 'Lesson deleted successfully.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = { addLesson, deleteLesson };
