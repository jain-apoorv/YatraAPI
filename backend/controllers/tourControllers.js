const Tour = require('./../models/tourModel');
const Booking = require('./../models/bookingModel');
const AppError = require('./../utils/appError');
const catchAsync = require('./../utils/catchAsync');

class APIfeatures {
  constructor(query, queryString) {
    this.query = query;
    this.queryString = queryString;
  }

  filter() {
    const queryExcluded = ['page', 'sort', 'limit', 'fields'];
    let x = { ...this.queryString };
    queryExcluded.forEach((el) => delete x[el]);
    let xString = JSON.stringify(x);
    xString = xString.replace(/\b(gte|lte|gt|lt)\b/g, (match) => `$${match}`);

    this.query.find(JSON.parse(xString));
    return this;
  }

  sort() {
    if (this.queryString.sort) {
      let sortBy = this.queryString.sort.split(',').join(' ');
      this.query = this.query.sort(sortBy);
    } else {
      this.query = this.query.sort('-createdAt');
    }
    return this;
  }

  field() {
    if (this.queryString.fields) {
      let fieldSelect = this.queryString.fields.split(',').join(' ');
      this.query = this.query.select(fieldSelect);
    } else {
      this.query = this.query.select('-__v');
    }
    return this;
  }

  paging() {
    const page = this.queryString.page * 1 || 1;
    const limit = this.queryString.limit * 1 || 100;
    const skip = (page - 1) * limit;

    this.query = this.query.skip(skip).limit(limit);
    return this;
  }
}

const populateTourQuery = (query) =>
  query
    .populate('guides', 'name email role photo')
    .populate('trainees', 'name email role photo')
    .populate('traineeRequests.trainee', 'name email role photo')
    .populate('traineeRequests.reviewedBy', 'name email role')
    .populate('optOutRequests.guide', 'name email role photo')
    .populate('optOutRequests.reviewedBy', 'name email role');

const getRoleVisibilityFilter = (user) => {
  if (!user || user.role === 'user') {
    return {
      status: { $nin: ['draft', 'completed'] },
      'guides.0': { $exists: true },
    };
  }
  if (user.role === 'trainee') {
    return {
      $or: [
        {
          status: { $nin: ['draft', 'completed'] },
          'guides.0': { $exists: true },
        },
        { trainees: user._id },
        { 'traineeRequests.trainee': user._id },
      ],
    };
  }
  if (user.role === 'guide') {
    return { status: { $ne: 'draft' } };
  }
  // admin sees all tours
  return {};
};

const stripInactiveGuides = (tour) => {
  if (!tour || tour.status === 'completed' || !Array.isArray(tour.guides)) {
    return tour;
  }
  const obj = typeof tour.toObject === 'function' ? tour.toObject() : { ...tour };
  obj.guides = obj.guides.filter(
    (g) => !g || typeof g !== 'object' || !g.role || g.role === 'guide' || g.role === 'lead-guide'
  );
  return obj;
};

exports.getAllTours = catchAsync(async function (req, res) {
  const roleFilter = getRoleVisibilityFilter(req.user);
  let query = populateTourQuery(Tour.find(roleFilter));

  const ans = new APIfeatures(query, req.query)
    .filter()
    .sort()
    .field()
    .paging();

  const rawTours = await ans.query;
  const allTours = rawTours.map(stripInactiveGuides);

  res.status(200).json({
    status: 'normal',
    results: allTours.length,
    data: {
      allTours,
    },
  });
});

exports.getTour = catchAsync(async function (req, res, next) {
  const rawTour = await populateTourQuery(Tour.findById(req.params.id));

  if (!rawTour) {
    return next(new AppError('No tour found with that ID', 404));
  }

  const tour = stripInactiveGuides(rawTour);

  const role = req.user?.role;
  const hasGuide = Array.isArray(tour.guides) && tour.guides.length > 0;

  if (role === 'user' && (tour.status === 'draft' || !hasGuide)) {
    const existingBooking = await Booking.findOne({
      tour: tour._id,
      user: req.user._id,
    });
    if (!existingBooking) {
      return next(
        new AppError('This tour is not currently available to view.', 403)
      );
    }
  }

  if (role === 'trainee' && (tour.status === 'draft' || !hasGuide)) {
    const isAssigned = tour.trainees.some(
      (t) => (t._id || t).toString() === req.user.id
    );
    if (!isAssigned) {
      return next(
        new AppError('This tour is not currently available to shadow.', 403)
      );
    }
  }

  if (role === 'guide' && tour.status === 'draft') {
    return next(new AppError('Draft tours are only visible to admins.', 403));
  }

  res.status(200).json({
    status: 'normal',
    data: {
      tour,
    },
  });
});

exports.postTour = catchAsync(async function (req, res, next) {
  const payload = {
    ...req.body,
    createdBy: req.user._id,
  };

  if (Array.isArray(payload.startDates) && payload.startDates.length > 0) {
    payload.spotsLeftPerDate = payload.startDates.map(
      () => Number(payload.maxGroupSize) || 10
    );
  }

  const newTour = await Tour.create(payload);

  res.status(201).json({
    status: 'success',
    data: {
      tour: newTour,
    },
  });
});

exports.deleteTour = catchAsync(async function (req, res, next) {
  const deleted = await Tour.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return next(new AppError('No tour found with that ID', 404));
  }
  res.status(204).json({
    status: 'success',
    data: null,
  });
});

exports.patchTour = catchAsync(async function (req, res, next) {
  const tour = await Tour.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!tour) {
    return next(new AppError('No tour found with that ID', 404));
  }

  res.status(200).json({
    status: 'success',
    data: { tour },
    tour,
  });
});

exports.optInGuide = catchAsync(async (req, res, next) => {
  const tour = await Tour.findById(req.params.id);
  if (!tour) return next(new AppError('No tour found with that ID', 404));

  if (tour.status !== 'open') {
    return next(new AppError('You can only opt in to open tours.', 400));
  }

  const alreadyGuide = tour.guides.some(
    (g) => g.toString() === req.user.id
  );
  if (alreadyGuide) {
    return next(new AppError('You are already assigned to this tour.', 400));
  }

  const maxGuides = tour.maxGuides || 2;
  if (tour.guides.length >= maxGuides) {
    return next(
      new AppError(
        `This tour already has the maximum number of guides (${maxGuides}).`,
        400
      )
    );
  }

  tour.guides.push(req.user._id);
  tour.needsGuideAlert = false;
  await tour.save();

  const updatedTour = await populateTourQuery(Tour.findById(tour._id));

  res.status(200).json({
    status: 'success',
    message: 'Successfully opted in as a guide for this tour.',
    data: { tour: updatedTour },
  });
});

exports.requestOptOut = catchAsync(async (req, res, next) => {
  const { reason = '' } = req.body;
  if (!reason.trim()) {
    return next(
      new AppError('Please provide a reason for your opt-out request.', 400)
    );
  }

  const tour = await Tour.findById(req.params.id);
  if (!tour) return next(new AppError('No tour found with that ID', 404));

  if (tour.status === 'completed') {
    return next(
      new AppError('Cannot opt out of a tour that is already completed.', 400)
    );
  }

  const isAssigned = tour.guides.some((g) => g.toString() === req.user.id);
  if (!isAssigned) {
    return next(new AppError('You are not assigned to this tour.', 400));
  }

  const existingPending = tour.optOutRequests.some(
    (r) => r.guide.toString() === req.user.id && r.status === 'pending'
  );
  if (existingPending) {
    return next(
      new AppError(
        'You already have a pending opt-out request for this tour.',
        400
      )
    );
  }

  tour.optOutRequests.push({
    guide: req.user._id,
    reason: reason.trim(),
    status: 'pending',
  });

  await tour.save();
  const updatedTour = await populateTourQuery(Tour.findById(tour._id));

  res.status(201).json({
    status: 'success',
    message: 'Opt-out request submitted for admin approval.',
    data: { tour: updatedTour },
  });
});

exports.reviewOptOutRequest = catchAsync(async (req, res, next) => {
  const { decision, adminNote = '' } = req.body;
  if (!['approved', 'rejected'].includes(decision)) {
    return next(
      new AppError('Decision must be either "approved" or "rejected".', 400)
    );
  }

  const tour = await Tour.findById(req.params.id);
  if (!tour) return next(new AppError('No tour found with that ID', 404));

  const optOutReq = tour.optOutRequests.id(req.params.requestId);
  if (!optOutReq) {
    return next(new AppError('Opt-out request not found.', 404));
  }
  if (optOutReq.status !== 'pending') {
    return next(new AppError('This opt-out request was already reviewed.', 400));
  }

  optOutReq.status = decision;
  optOutReq.reviewedBy = req.user._id;
  optOutReq.reviewedAt = new Date();
  optOutReq.adminNote = adminNote.trim();

  if (decision === 'approved') {
    tour.guides = tour.guides.filter(
      (g) => g.toString() !== optOutReq.guide.toString()
    );

    if (tour.guides.length === 0) {
      const bookingCount = await Booking.countDocuments({ tour: tour._id });
      if (bookingCount > 0 || tour.trainees.length > 0) {
        tour.needsGuideAlert = true;
      }
    }
  }

  await tour.save();
  const updatedTour = await populateTourQuery(Tour.findById(tour._id));

  res.status(200).json({
    status: 'success',
    message: `Opt-out request ${decision}.`,
    data: { tour: updatedTour },
  });
});

exports.applyAsTrainee = catchAsync(async (req, res, next) => {
  const { note = '' } = req.body;
  const tour = await Tour.findById(req.params.id);
  if (!tour) return next(new AppError('No tour found with that ID', 404));

  if (tour.status !== 'open') {
    return next(new AppError('You can only apply to shadow open tours.', 400));
  }

  if (!tour.guides || tour.guides.length === 0) {
    return next(
      new AppError(
        'Trainees can only apply to tours that already have an assigned guide.',
        400
      )
    );
  }

  const alreadyAssigned = tour.trainees.some(
    (t) => t.toString() === req.user.id
  );
  if (alreadyAssigned) {
    return next(
      new AppError('You are already assigned as a trainee on this tour.', 400)
    );
  }

  const maxTrainees = tour.maxTrainees ?? 2;
  if (tour.trainees.length >= maxTrainees) {
    return next(
      new AppError(
        `This tour already has the maximum number of trainees (${maxTrainees}).`,
        400
      )
    );
  }

  const existingPending = tour.traineeRequests.some(
    (r) => r.trainee.toString() === req.user.id && r.status === 'pending'
  );
  if (existingPending) {
    return next(
      new AppError('You already have a pending application for this tour.', 400)
    );
  }

  tour.traineeRequests.push({
    trainee: req.user._id,
    note: note.trim(),
    status: 'pending',
  });

  await tour.save();
  const updatedTour = await populateTourQuery(Tour.findById(tour._id));

  res.status(201).json({
    status: 'success',
    message: 'Trainee shadow request submitted.',
    data: { tour: updatedTour },
  });
});

exports.reviewTraineeRequest = catchAsync(async (req, res, next) => {
  const { decision } = req.body;
  if (!['approved', 'rejected'].includes(decision)) {
    return next(
      new AppError('Decision must be either "approved" or "rejected".', 400)
    );
  }

  const tour = await Tour.findById(req.params.id);
  if (!tour) return next(new AppError('No tour found with that ID', 404));

  if (req.user.role === 'guide') {
    const isAssignedGuide = tour.guides.some(
      (g) => g.toString() === req.user.id
    );
    if (!isAssignedGuide) {
      return next(
        new AppError(
          'Guides can only review trainee requests for tours they are assigned to.',
          403
        )
      );
    }
  }

  const traineeReq = tour.traineeRequests.id(req.params.requestId);
  if (!traineeReq) {
    return next(new AppError('Trainee request not found.', 404));
  }
  if (traineeReq.status !== 'pending') {
    return next(
      new AppError('This trainee request was already reviewed.', 400)
    );
  }

  if (decision === 'approved') {
    const maxTrainees = tour.maxTrainees ?? 2;
    if (tour.trainees.length >= maxTrainees) {
      return next(
        new AppError(
          `Cannot approve: tour already reached max trainees (${maxTrainees}).`,
          400
        )
      );
    }
    const alreadyIn = tour.trainees.some(
      (t) => t.toString() === traineeReq.trainee.toString()
    );
    if (!alreadyIn) {
      tour.trainees.push(traineeReq.trainee);
    }
  }

  traineeReq.status = decision;
  traineeReq.reviewedBy = req.user._id;
  traineeReq.reviewedAt = new Date();

  await tour.save();
  const updatedTour = await populateTourQuery(Tour.findById(tour._id));

  res.status(200).json({
    status: 'success',
    message: `Trainee request ${decision}.`,
    data: { tour: updatedTour },
  });
});

exports.markTourCompleted = catchAsync(async (req, res, next) => {
  const tour = await Tour.findById(req.params.id);
  if (!tour) return next(new AppError('No tour found with that ID', 404));

  if (req.user.role === 'guide') {
    const isAssigned = tour.guides.some((g) => g.toString() === req.user.id);
    if (!isAssigned) {
      return next(
        new AppError(
          'Guides can only mark their own assigned tours as completed.',
          403
        )
      );
    }
  }

  tour.status = 'completed';
  await tour.save();

  const updatedTour = await populateTourQuery(Tour.findById(tour._id));

  res.status(200).json({
    status: 'success',
    message: 'Tour marked as completed.',
    data: { tour: updatedTour },
  });
});

exports.getTourPassengers = catchAsync(async (req, res, next) => {
  const tour = await Tour.findById(req.params.id);
  if (!tour) return next(new AppError('No tour found with that ID', 404));

  if (req.user.role === 'guide') {
    const isAssigned = tour.guides.some((g) => g.toString() === req.user.id);
    if (!isAssigned) {
      return next(
        new AppError(
          'Guides can only view passengers for tours they are assigned to.',
          403
        )
      );
    }
  }

  const bookings = await Booking.find({ tour: tour._id }).populate(
    'user',
    'name email'
  );

  res.status(200).json({
    status: 'success',
    results: bookings.length,
    data: {
      tourName: tour.name,
      bookings,
    },
  });
});

exports.getTourStats = async (req, res) => {
  try {
    const stats = await Tour.aggregate([
      { $match: { ratingsAverage: { $gte: 4.7 } } },
      {
        $group: {
          _id: '$difficulty',
          tours: { $sum: 1 },
          avgRating: { $avg: '$ratingsAverage' },
          avgRatingQuantity: { $avg: '$ratingsQuantity' },
          avgPrice: { $avg: '$price' },
          maxPrice: { $max: '$price' },
        },
      },
      {
        $sort: {
          avgRating: -1,
        },
      },
    ]);

    res.status(200).json({
      status: 'normal',
      stats,
    });
  } catch (err) {
    res.status(404).json({
      err,
    });
  }
};

exports.getMonthlyPlan = async (req, res) => {
  try {
    const plan = await Tour.aggregate([
      {
        $unwind: '$startDates',
      },
    ]);

    res.status(200).json({
      status: 'normal',
      results: plan.length,
      plan,
    });
  } catch (err) {
    res.status(404).json({
      status: 'failed',
      err: err.message,
    });
  }
};
