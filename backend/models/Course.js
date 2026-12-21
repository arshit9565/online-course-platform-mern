const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Course title is required'],
      trim: true,
      minlength: 3,
      maxlength: 160
    },
    description: {
      type: String,
      required: [true, 'Course description is required'],
      trim: true,
      maxlength: 2000
    },
    category: {
      type: String,
      required: [true, 'Course category is required'],
      trim: true,
      index: true
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
      default: 0
    },
    thumbnailUrl: {
      type: String,
      trim: true,
      default: 'https://placehold.co/800x450/0f172a/38bdf8?text=Course+Thumbnail'
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 10,
        message: 'A course can have at most 10 tags'
      }
    },
    instructorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Instructor reference is required'],
      index: true
    },
    isPublished: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  {
    timestamps: true
  }
);

// Compound & text indexes for fast catalog search and filtering
courseSchema.index({ title: 'text', description: 'text', category: 'text' });
courseSchema.index({ isPublished: 1, category: 1, createdAt: -1 });

courseSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Course', courseSchema);
