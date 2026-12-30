const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const tourRouter = require('./routers/tourRouter');
const userRouter = require('./routers/userRouter');
const bookingRouter = require('./routers/bookingRouter');
const reviewRouter = require('./routers/reviewRouter');
const AppError = require('./utils/appError');

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);

app.use(morgan('dev'));
app.use(express.json());
app.use(express.static(`${__dirname}/public`));

app.use('/api/v1/tours', tourRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/bookings', bookingRouter);
app.use('/api/v1/reviews', reviewRouter);

app.all('*', (req, res, next) => {
  next(new AppError(`${req.url} is not a valid endpoint`, 404));
});

// global error handling middleware
app.use((err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';
  res.status(err.statusCode).json({
    status: err.status,
    message: err.message,
  });
});

module.exports = app;
