const express = require('express');
const tourControllers = require('./../controllers/tourControllers');
const authController = require('./../controllers/authController');
const bookingController = require('../controllers/bookingController');

const tourRouter = express.Router();

const top5cheap = (req, res, next) => {
  req.query.limit = 5;
  req.query.sort = 'price';
  next();
};

tourRouter.route('/tour-stats').get(tourControllers.getTourStats);
tourRouter
  .route('/top-5-cheap')
  .get(authController.protect, top5cheap, tourControllers.getAllTours);
tourRouter.route('/monthly-plan/:year').get(tourControllers.getMonthlyPlan);

tourRouter
  .route('/')
  .get(authController.protect, tourControllers.getAllTours)
  .post(
    authController.protect,
    authController.restrictTo('admin'),
    tourControllers.postTour
  );

tourRouter
  .route('/:tourId/createBooking')
  .post(authController.protect, bookingController.createBooking);

tourRouter
  .route('/:id/opt-in')
  .post(
    authController.protect,
    authController.restrictTo('guide'),
    tourControllers.optInGuide
  );

tourRouter
  .route('/:id/opt-out-request')
  .post(
    authController.protect,
    authController.restrictTo('guide'),
    tourControllers.requestOptOut
  );

tourRouter
  .route('/:id/opt-out-requests/:requestId')
  .patch(
    authController.protect,
    authController.restrictTo('admin'),
    tourControllers.reviewOptOutRequest
  );

tourRouter
  .route('/:id/trainee-apply')
  .post(
    authController.protect,
    authController.restrictTo('trainee'),
    tourControllers.applyAsTrainee
  );

tourRouter
  .route('/:id/trainee-requests/:requestId')
  .patch(
    authController.protect,
    authController.restrictTo('guide', 'admin'),
    tourControllers.reviewTraineeRequest
  );

tourRouter
  .route('/:id/complete')
  .patch(
    authController.protect,
    authController.restrictTo('guide', 'admin'),
    tourControllers.markTourCompleted
  );

tourRouter
  .route('/:id/passengers')
  .get(
    authController.protect,
    authController.restrictTo('guide', 'admin'),
    tourControllers.getTourPassengers
  );

tourRouter
  .route('/:id')
  .get(authController.protect, tourControllers.getTour)
  .patch(
    authController.protect,
    authController.restrictTo('admin'),
    tourControllers.patchTour
  )
  .delete(
    authController.protect,
    authController.restrictTo('admin'),
    tourControllers.deleteTour
  );

module.exports = tourRouter;
