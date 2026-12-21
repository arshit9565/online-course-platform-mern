const mongoose = require('mongoose');

const quizOptionSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: 240
    },
    isCorrect: {
      type: Boolean,
      default: false
    }
  },
  { _id: false }
);

const lessonSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course reference is required'],
      index: true
    },
    title: {
      type: String,
      required: [true, 'Lesson title is required'],
      trim: true,
      minlength: 2,
      maxlength: 160
    },
    contentType: {
      type: String,
      enum: ['video', 'article', 'quiz'],
      required: [true, 'Content type is required'],
      default: 'video'
    },
    mediaUrl: {
      type: String,
      trim: true,
      default: ''
    },
    body: {
      type: String,
      trim: true,
      maxlength: 10000,
      default: ''
    },
    quizOptions: {
      type: [quizOptionSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 6,
        message: 'A quiz lesson can embed at most 6 options'
      }
    },
    duration: {
      type: Number,
      required: [true, 'Duration (in minutes) is required'],
      min: [1, 'Duration must be at least 1 minute'],
      default: 10
    },
    order: {
      type: Number,
      required: [true, 'Lesson order is required'],
      min: [1, 'Lesson order starts at 1'],
      default: 1
    }
  },
  {
    timestamps: true
  }
);

lessonSchema.index({ courseId: 1, order: 1 });

lessonSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Lesson', lessonSchema);
