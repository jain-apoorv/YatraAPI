const User = require('./../models/userModel');
const Tour = require('./../models/tourModel');
const Booking = require('./../models/bookingModel');
const Review = require('./../models/reviewModel');
const AppError = require('./../utils/appError');
const catchAsync = require('./../utils/catchAsync');

const filterObj = (obj, ...allowedFields) => {
  const newObj = {};
  Object.keys(obj).forEach((key) => {
    if (allowedFields.includes(key)) newObj[key] = obj[key];
  });
  return newObj;
};

const ALLOWED_STANDARD_TRANSITIONS = {
  trainee: ['guide', 'user'],
  guide: ['user'],
  'lead-guide': ['guide'],
};

const detachGuideFromOpenTours = async (guideId) => {
  const openTours = await Tour.find({
    status: { $ne: 'completed' },
    guides: guideId,
  });

  for (const tour of openTours) {
    tour.guides = tour.guides.filter(
      (g) => g.toString() !== guideId.toString()
    );
    if (tour.guides.length === 0) {
      const bookingCount = await Booking.countDocuments({ tour: tour._id });
      if (bookingCount > 0 || (tour.trainees && tour.trainees.length > 0)) {
        tour.needsGuideAlert = true;
      }
    }
    await tour.save({ validateBeforeSave: false });
  }
};

exports.getMe = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user.id).populate(
    'roleHistory.changedBy',
    'name email role'
  );

  res.status(200).json({
    status: 'success',
    data: {
      user,
    },
  });
});

exports.getUsers = catchAsync(async function (req, res, next) {
  const filter = {};
  if (req.query.scope === 'staff') {
    filter.role = { $in: ['trainee', 'guide', 'lead-guide'] };
  } else if (req.query.role) {
    filter.role = req.query.role;
  }

  const users = await User.find(filter)
    .populate('roleHistory.changedBy', 'name email role')
    .populate('guideApplication.reviewedBy', 'name email role')
    .lean();

  const reviewStats = await Review.aggregate([
    {
      $group: {
        _id: { targetUser: '$targetUser', type: '$type' },
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
        recommendations: {
          $sum: { $cond: ['$recommendedForPromotion', 1, 0] },
        },
      },
    },
  ]);

  const statsMap = {};
  reviewStats.forEach((row) => {
    const uid = row._id.targetUser.toString();
    if (!statsMap[uid]) statsMap[uid] = {};
    statsMap[uid][row._id.type] = {
      avgRating: Number(row.avgRating.toFixed(2)),
      count: row.count,
      recommendations: row.recommendations,
    };
  });

  const enrichedUsers = users.map((u) => ({
    ...u,
    reviewSummary: statsMap[u._id.toString()] || {},
  }));

  res.status(200).json({
    status: 'success',
    results: enrichedUsers.length,
    data: {
      allUsers: enrichedUsers,
    },
  });
});

exports.applyForTrainee = catchAsync(async (req, res, next) => {
  const { bio = '', experience = '' } = req.body;

  if (!bio.trim() || !experience.trim()) {
    return next(
      new AppError(
        'Please provide both your bio and relevant experience to apply.',
        400
      )
    );
  }

  const user = await User.findById(req.user.id);
  if (!user) return next(new AppError('User not found', 404));

  if (user.role !== 'user') {
    return next(
      new AppError('Only standard users can submit a trainee application.', 400)
    );
  }

  if (user.guideApplication?.status === 'pending') {
    return next(
      new AppError('You already have a pending trainee application.', 400)
    );
  }

  user.guideApplication = {
    status: 'pending',
    bio: bio.trim(),
    experience: experience.trim(),
    appliedAt: new Date(),
    reviewedBy: null,
    reviewedAt: null,
    reviewNote: '',
  };

  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    status: 'success',
    message: 'Trainee application submitted for admin review.',
    data: { user },
  });
});

exports.getTraineeApplications = catchAsync(async (req, res, next) => {
  const filter =
    req.query.status && req.query.status !== 'all'
      ? { 'guideApplication.status': req.query.status }
      : {
          'guideApplication.status': {
            $in: ['pending', 'approved', 'rejected'],
          },
        };

  const applications = await User.find(filter)
    .populate('guideApplication.reviewedBy', 'name email role')
    .sort({ 'guideApplication.appliedAt': -1 });

  res.status(200).json({
    status: 'success',
    results: applications.length,
    data: { applications },
  });
});

exports.reviewTraineeApplication = catchAsync(async (req, res, next) => {
  const { decision, reviewNote = '' } = req.body;

  if (!['approved', 'rejected'].includes(decision)) {
    return next(
      new AppError('Decision must be either "approved" or "rejected".', 400)
    );
  }

  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found', 404));

  if (user.guideApplication?.status !== 'pending') {
    return next(
      new AppError('This user does not have a pending trainee application.', 400)
    );
  }

  user.guideApplication.status = decision;
  user.guideApplication.reviewedBy = req.user._id;
  user.guideApplication.reviewedAt = new Date();
  user.guideApplication.reviewNote = reviewNote.trim();

  if (decision === 'approved') {
    user.changeRole(
      'trainee',
      req.user._id,
      reviewNote.trim() || 'Trainee application approved by admin'
    );
  }

  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    status: 'success',
    message: `Application ${decision}.`,
    data: { user },
  });
});

exports.updateUserRole = catchAsync(async (req, res, next) => {
  const { role, reason = '', override = false } = req.body;
  const allowedRoles = ['user', 'trainee', 'guide', 'admin'];

  if (!allowedRoles.includes(role)) {
    return next(
      new AppError(`Role must be one of: ${allowedRoles.join(', ')}`, 400)
    );
  }

  if (req.params.id === req.user.id && role !== 'admin') {
    return next(
      new AppError('You cannot demote your own admin account.', 400)
    );
  }

  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found', 404));

  const previousRole = user.role;
  if (previousRole === role) {
    return next(new AppError(`User already has the "${role}" role.`, 400));
  }

  const allowedNext = ALLOWED_STANDARD_TRANSITIONS[previousRole] || [];
  if (!allowedNext.includes(role)) {
    if (!override) {
      return next(
        new AppError(
          `Direct transition from "${previousRole}" to "${role}" is not allowed. Use Trainee Applications or an explicit Admin Override with a reason.`,
          400
        )
      );
    }
    if (!reason.trim()) {
      return next(
        new AppError('A non-empty reason is required for an Admin Override.', 400)
      );
    }
  }

  const auditReason = override
    ? `[ADMIN OVERRIDE] ${reason.trim()}`
    : reason.trim() || `Role updated from ${previousRole} to ${role} by admin`;

  user.changeRole(role, req.user._id, auditReason);

  if (role === 'guide' && user.guideApplication?.status === 'pending') {
    user.guideApplication.status = 'approved';
    user.guideApplication.reviewedBy = req.user._id;
    user.guideApplication.reviewedAt = new Date();
    user.guideApplication.reviewNote = auditReason;
  }

  await user.save({ validateBeforeSave: false });

  if (previousRole === 'guide' && role !== 'guide') {
    await detachGuideFromOpenTours(user._id);
  }

  res.status(200).json({
    status: 'success',
    message: `User role updated to ${role}.`,
    data: { user },
  });
});

exports.overrideUserRoleByEmail = catchAsync(async (req, res, next) => {
  const { email = '', role, reason = '' } = req.body;
  const allowedRoles = ['user', 'trainee', 'guide', 'admin'];

  if (!email.trim()) {
    return next(new AppError('Please provide the user email address.', 400));
  }
  if (!allowedRoles.includes(role)) {
    return next(
      new AppError(`Role must be one of: ${allowedRoles.join(', ')}`, 400)
    );
  }
  if (!reason.trim()) {
    return next(
      new AppError('A reason is required for an Admin Role Override.', 400)
    );
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user) {
    return next(new AppError('No user found with that email address.', 404));
  }

  if (user._id.toString() === req.user.id && role !== 'admin') {
    return next(
      new AppError('You cannot demote your own admin account.', 400)
    );
  }

  const previousRole = user.role;
  if (previousRole === role) {
    return next(new AppError(`User already has the "${role}" role.`, 400));
  }

  const auditReason = `[ADMIN OVERRIDE] ${reason.trim()}`;
  user.changeRole(role, req.user._id, auditReason);
  await user.save({ validateBeforeSave: false });

  if (previousRole === 'guide' && role !== 'guide') {
    await detachGuideFromOpenTours(user._id);
  }

  res.status(200).json({
    status: 'success',
    message: `Override applied: ${user.email} is now "${role}".`,
    data: { user },
  });
});

exports.updateMe = catchAsync(async (req, res, next) => {
  if (req.body.password || req.body.passwordConfirm) {
    return next(new AppError('This route is not for password updates!', 400));
  }

  const filteredBody = filterObj(req.body, 'name', 'email', 'photo');

  const updatedUser = await User.findByIdAndUpdate(req.user.id, filteredBody, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    status: 'success',
    data: {
      user: updatedUser,
    },
  });
});

exports.deleteMe = catchAsync(async (req, res, next) => {
  await User.findByIdAndUpdate(req.user.id, { active: false });

  res.status(204).json({
    status: 'success',
    data: null,
  });
});
