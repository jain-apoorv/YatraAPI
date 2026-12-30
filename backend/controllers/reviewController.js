const Review = require('../models/reviewModel');
const Tour = require('../models/tourModel');
const Booking = require('../models/bookingModel');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');

exports.submitGuideRating = catchAsync(async (req, res, next) => {
  const { tourId, guideId, rating, comment = '' } = req.body;

  if (!tourId || !guideId || !rating) {
    return next(
      new AppError('tourId, guideId, and rating (1-5) are required.', 400)
    );
  }

  const tour = await Tour.findById(tourId);
  if (!tour) return next(new AppError('Tour not found.', 404));

  if (tour.status !== 'completed') {
    return next(
      new AppError('You can only rate a guide after the tour is completed.', 400)
    );
  }

  const booking = await Booking.findOne({ tour: tourId, user: req.user._id });
  if (!booking) {
    return next(
      new AppError(
        'Only users who booked and completed this tour can rate its guide.',
        403
      )
    );
  }

  const isTourGuide = tour.guides.some((g) => g.toString() === guideId);
  if (!isTourGuide) {
    return next(
      new AppError('The selected user was not a guide on this tour.', 400)
    );
  }

  const review = await Review.create({
    type: 'guide_rating',
    tour: tourId,
    reviewer: req.user._id,
    targetUser: guideId,
    rating: Number(rating),
    comment: comment.trim(),
  });

  res.status(201).json({
    status: 'success',
    message: 'Internal guide rating submitted. Thank you for your feedback!',
    data: { review },
  });
});

exports.submitTraineeEvaluation = catchAsync(async (req, res, next) => {
  const {
    tourId,
    traineeId,
    rating,
    comment = '',
    recommendedForPromotion = false,
  } = req.body;

  if (!tourId || !traineeId || !rating) {
    return next(
      new AppError('tourId, traineeId, and rating (1-5) are required.', 400)
    );
  }

  const tour = await Tour.findById(tourId);
  if (!tour) return next(new AppError('Tour not found.', 404));

  if (tour.status !== 'completed') {
    return next(
      new AppError(
        'Trainee evaluations can only be submitted after the tour is completed.',
        400
      )
    );
  }

  const isAssignedGuide = tour.guides.some(
    (g) => g.toString() === req.user.id
  );
  if (!isAssignedGuide) {
    return next(
      new AppError(
        'Only guides assigned to this tour can evaluate its trainees.',
        403
      )
    );
  }

  const isTourTrainee = tour.trainees.some((t) => t.toString() === traineeId);
  if (!isTourTrainee) {
    return next(
      new AppError('The selected user was not a trainee on this tour.', 400)
    );
  }

  const review = await Review.create({
    type: 'trainee_evaluation',
    tour: tourId,
    reviewer: req.user._id,
    targetUser: traineeId,
    rating: Number(rating),
    comment: comment.trim(),
    recommendedForPromotion: Boolean(recommendedForPromotion),
  });

  res.status(201).json({
    status: 'success',
    message: 'Trainee evaluation submitted for admin review.',
    data: { review },
  });
});

exports.getAllReviews = catchAsync(async (req, res, next) => {
  const filter = {};
  if (req.query.type) filter.type = req.query.type;
  if (req.query.targetUser) filter.targetUser = req.query.targetUser;
  if (req.query.tour) filter.tour = req.query.tour;

  const reviews = await Review.find(filter)
    .populate('tour', 'name status')
    .populate('reviewer', 'name email role')
    .populate('targetUser', 'name email role')
    .sort('-createdAt');

  res.status(200).json({
    status: 'success',
    results: reviews.length,
    data: { reviews },
  });
});

exports.getMySubmittedReviews = catchAsync(async (req, res, next) => {
  const reviews = await Review.find({ reviewer: req.user._id })
    .populate('tour', 'name')
    .populate('targetUser', 'name role')
    .sort('-createdAt');

  res.status(200).json({
    status: 'success',
    results: reviews.length,
    data: { reviews },
  });
});

exports.getMyGuideSummary = catchAsync(async (req, res, next) => {
  const stats = await Review.aggregate([
    {
      $match: {
        type: 'guide_rating',
        targetUser: req.user._id,
      },
    },
    {
      $group: {
        _id: '$targetUser',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const summary = stats[0]
    ? {
        avgRating: Number(stats[0].avgRating.toFixed(2)),
        count: stats[0].count,
      }
    : { avgRating: null, count: 0 };

  res.status(200).json({
    status: 'success',
    data: { summary },
  });
});
