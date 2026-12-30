const express = require('express');
const reviewController = require('../controllers/reviewController');
const authController = require('../controllers/authController');

const reviewRouter = express.Router();

reviewRouter.use(authController.protect);

reviewRouter.post(
  '/guide',
  authController.restrictTo('user'),
  reviewController.submitGuideRating
);

reviewRouter.post(
  '/trainee',
  authController.restrictTo('guide'),
  reviewController.submitTraineeEvaluation
);

reviewRouter.get('/my-submitted', reviewController.getMySubmittedReviews);

reviewRouter.get(
  '/my-summary',
  authController.restrictTo('guide'),
  reviewController.getMyGuideSummary
);

reviewRouter.get(
  '/',
  authController.restrictTo('admin'),
  reviewController.getAllReviews
);

module.exports = reviewRouter;
