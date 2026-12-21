const mongoose = require('mongoose');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');

async function enrollInCourse(req, res, next) {
  try {
    const { courseId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ error: 'Invalid course ID.' });
    }

    const course = await Course.findOne({ _id: courseId, isPublished: true });
    if (!course) {
      return res.status(404).json({ error: 'Published course not found.' });
    }

    const existing = await Enrollment.findOne({
      studentId: req.user._id,
      courseId: course._id
    });
    if (existing) {
      return res.status(409).json({
        error: 'You are already enrolled in this course.',
        enrollment: existing
      });
    }

    const enrollment = await Enrollment.create({
      studentId: req.user._id,
      courseId: course._id,
      enrolledAt: new Date(),
      completedLessonIds: [],
      progressPercent: 0
    });

    return res.status(201).json({ enrollment });
  } catch (err) {
    return next(err);
  }
}

async function getMyEnrollments(req, res, next) {
  try {
    const enrollments = await Enrollment.find({ studentId: req.user._id })
      .populate({
        path: 'courseId',
        populate: { path: 'instructorId', select: 'name email' }
      })
      .sort({ enrolledAt: -1 })
      .lean();

    const valid = enrollments.filter((e) => e.courseId);
    const courseIds = valid.map((e) => e.courseId._id);
    const lessonCounts = await Lesson.aggregate([
      { $match: { courseId: { $in: courseIds } } },
      { $group: { _id: '$courseId', count: { $sum: 1 } } }
    ]);
    const lessonMap = new Map(lessonCounts.map((i) => [i._id.toString(), i.count]));

    const items = valid.map((e) => ({
      ...e,
      totalLessons: lessonMap.get(e.courseId._id.toString()) || 0
    }));

    return res.json({ items });
  } catch (err) {
    return next(err);
  }
}

async function markLessonComplete(req, res, next) {
  try {
    const { courseId, lessonId } = req.params;
    const completed = req.body.completed !== undefined ? Boolean(req.body.completed) : true;

    const [enrollment, lesson, totalLessons] = await Promise.all([
      Enrollment.findOne({ studentId: req.user._id, courseId }),
      Lesson.findOne({ _id: lessonId, courseId }),
      Lesson.countDocuments({ courseId })
    ]);

    if (!enrollment) {
      return res.status(404).json({ error: 'Enrollment not found for this course.' });
    }
    if (!lesson) {
      return res.status(404).json({ error: 'Lesson not found in this course.' });
    }

    const lessonIdStr = lesson._id.toString();
    const currentSet = new Set(enrollment.completedLessonIds.map((id) => id.toString()));

    if (completed) {
      currentSet.add(lessonIdStr);
    } else {
      currentSet.delete(lessonIdStr);
    }

    enrollment.completedLessonIds = Array.from(currentSet).map(
      (id) => new mongoose.Types.ObjectId(id)
    );
    enrollment.progressPercent =
      totalLessons === 0
        ? 0
        : Math.round((enrollment.completedLessonIds.length / totalLessons) * 100);

    await enrollment.save();

    return res.json({
      enrollment,
      totalLessons,
      completedCount: enrollment.completedLessonIds.length
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  enrollInCourse,
  getMyEnrollments,
  markLessonComplete
};
