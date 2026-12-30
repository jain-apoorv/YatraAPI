const express = require('express');
const userControllers = require('./../controllers/userControllers');
const authController = require('./../controllers/authController');
const { signup, login } = require('./../controllers/authController');

const userRouter = express.Router();

userRouter.route('/signup').post(signup);
userRouter.route('/login').post(login);
userRouter.route('/forgotPassword').post(authController.forgotPassword);
userRouter
  .route('/resetPassword/:resetToken')
  .patch(authController.resetPassword);

userRouter.use(authController.protect);

userRouter.route('/me').get(userControllers.getMe);
userRouter.route('/updateData').patch(userControllers.updateMe);
userRouter.route('/deleteAccount').delete(userControllers.deleteMe);

userRouter
  .route('/apply-trainee')
  .post(authController.restrictTo('user'), userControllers.applyForTrainee);

userRouter
  .route('/applications')
  .get(
    authController.restrictTo('admin'),
    userControllers.getTraineeApplications
  );

userRouter
  .route('/override-role')
  .patch(
    authController.restrictTo('admin'),
    userControllers.overrideUserRoleByEmail
  );

userRouter
  .route('/:id/review-application')
  .patch(
    authController.restrictTo('admin'),
    userControllers.reviewTraineeApplication
  );

userRouter
  .route('/:id/role')
  .patch(authController.restrictTo('admin'), userControllers.updateUserRole);

userRouter
  .route('/')
  .get(authController.restrictTo('admin'), userControllers.getUsers);

module.exports = userRouter;
