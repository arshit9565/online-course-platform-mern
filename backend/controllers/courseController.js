const mongoose = require('mongoose');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listCourses(req, res, next) {
  try {
    const search = (req.query.search || '').trim();
    const category = (req.query.category || '').trim();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 6));

    const filter = { isPublished: true };

    if (category && category.toLowerCase() !== 'all') {
      filter.category = new RegExp(`^${escapeRegex(category)}$`, 'i');
    }

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ title: rx }, { description: rx }, { category: rx }];
    }

    const [totalCount, courses, categories] = await Promise.all([
      Course.countDocuments(filter),
      Course.find(filter)
        .populate('instructorId', 'name email role')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Course.distinct('category', { isPublished: true })
    ]);

    const courseIds = courses.map((c) => c._id);
    const [lessonCounts, enrollmentCounts] = await Promise.all([
      Lesson.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: '$courseId', count: { $sum: 1 }, totalMinutes: { $sum: '$duration' } } }
      ]),
      Enrollment.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: '$courseId', count: { $sum: 1 } } }
      ])
    ]);

    const lessonMap = new Map(lessonCounts.map((item) => [item._id.toString(), item]));
    const enrollmentMap = new Map(enrollmentCounts.map((item) => [item._id.toString(), item.count]));

    const items = courses.map((course) => {
      const id = course._id.toString();
      const lessonInfo = lessonMap.get(id) || { count: 0, totalMinutes: 0 };
      return {
        ...course,
        lessonCount: lessonInfo.count,
        totalDuration: lessonInfo.totalMinutes,
        enrollmentCount: enrollmentMap.get(id) || 0
      };
    });

    const totalPages = Math.max(1, Math.ceil(totalCount / limit));

    return res.json({
      items,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      },
      categories: categories.sort()
    });
  } catch (err) {
    return next(err);
  }
}

async function getCourseById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid course ID.' });
    }

    const course = await Course.findById(id)
      .populate('instructorId', 'name email role')
      .lean();

    if (!course) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    const isOwner =
      req.user &&
      course.instructorId &&
      course.instructorId._id.toString() === req.user._id.toString();

    if (!course.isPublished && !isOwner) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    const [lessons, enrollmentCount] = await Promise.all([
      Lesson.find({ courseId: course._id }).sort({ order: 1, createdAt: 1 }).lean(),
      Enrollment.countDocuments({ courseId: course._id })
    ]);

    let enrollment = null;
    if (req.user) {
      enrollment = await Enrollment.findOne({
        studentId: req.user._id,
        courseId: course._id
      }).lean();
    }

    return res.json({
      course: {
        ...course,
        enrollmentCount,
        lessonCount: lessons.length,
        totalDuration: lessons.reduce((sum, l) => sum + (l.duration || 0), 0)
      },
      lessons,
      enrollment
    });
  } catch (err) {
    return next(err);
  }
}

async function getInstructorCourses(req, res, next) {
  try {
    const courses = await Course.find({ instructorId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    const courseIds = courses.map((c) => c._id);

    const [lessonCounts, enrollmentCounts] = await Promise.all([
      Lesson.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: '$courseId', count: { $sum: 1 } } }
      ]),
      Enrollment.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: '$courseId', count: { $sum: 1 } } }
      ])
    ]);

    const lessonMap = new Map(lessonCounts.map((i) => [i._id.toString(), i.count]));
    const enrollmentMap = new Map(enrollmentCounts.map((i) => [i._id.toString(), i.count]));

    const items = courses.map((c) => {
      const id = c._id.toString();
      return {
        ...c,
        lessonCount: lessonMap.get(id) || 0,
        enrollmentCount: enrollmentMap.get(id) || 0
      };
    });

    const totalEnrollments = items.reduce((sum, c) => sum + c.enrollmentCount, 0);
    const totalLessons = items.reduce((sum, c) => sum + c.lessonCount, 0);

    return res.json({
      items,
      summary: {
        totalCourses: items.length,
        publishedCourses: items.filter((c) => c.isPublished).length,
        totalLessons,
        totalEnrollments
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function createCourse(req, res, next) {
  try {
    const {
      title,
      description,
      category,
      price = 0,
      thumbnailUrl,
      tags = [],
      isPublished = true
    } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({ error: 'Title, description, and category are required.' });
    }

    const course = await Course.create({
      title: String(title).trim(),
      description: String(description).trim(),
      category: String(category).trim(),
      price: Number(price) || 0,
      thumbnailUrl: thumbnailUrl && String(thumbnailUrl).trim()
        ? String(thumbnailUrl).trim()
        : undefined,
      tags: Array.isArray(tags)
        ? tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10)
        : [],
      instructorId: req.user._id,
      isPublished: Boolean(isPublished)
    });

    return res.status(201).json({ course });
  } catch (err) {
    return next(err);
  }
}

async function updateCourse(req, res, next) {
  try {
    const { id } = req.params;
    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found.' });
    }
    if (course.instructorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only edit your own courses.' });
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'price',
      'thumbnailUrl',
      'tags',
      'isPublished'
    ];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        course[field] = req.body[field];
      }
    }

    await course.save();
    return res.json({ course });
  } catch (err) {
    return next(err);
  }
}

async function deleteCourse(req, res, next) {
  try {
    const { id } = req.params;
    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found.' });
    }
    if (course.instructorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only delete your own courses.' });
    }

    await Promise.all([
      Lesson.deleteMany({ courseId: course._id }),
      Enrollment.deleteMany({ courseId: course._id }),
      course.deleteOne()
    ]);

    return res.json({ message: 'Course and associated records deleted.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listCourses,
  getCourseById,
  getInstructorCourses,
  createCourse,
  updateCourse,
  deleteCourse
};
