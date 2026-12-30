const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['guide_rating', 'trainee_evaluation'],
    required: [true, 'Review type is required'],
  },
  tour: {
    type: mongoose.Schema.ObjectId,
    ref: 'Tour',
    required: [true, 'Review must belong to a tour'],
  },
  reviewer: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: [true, 'Review must have a reviewer'],
  },
  targetUser: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: [true, 'Review must have a target user'],
  },
  rating: {
    type: Number,
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating must be at most 5'],
    required: [true, 'Rating is required'],
  },
  comment: {
    type: String,
    trim: true,
    default: '',
  },
  recommendedForPromotion: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

reviewSchema.index(
  { type: 1, tour: 1, reviewer: 1, targetUser: 1 },
  { unique: true }
);

const Review = mongoose.model('Review', reviewSchema);
module.exports = Review;
