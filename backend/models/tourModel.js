const mongoose = require('mongoose');

const traineeRequestSchema = new mongoose.Schema(
  {
    trainee: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    requestedAt: {
      type: Date,
      default: Date.now,
    },
    reviewedBy: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: true }
);

const optOutRequestSchema = new mongoose.Schema(
  {
    guide: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      required: [true, 'Please provide a reason for opting out'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    requestedAt: {
      type: Date,
      default: Date.now,
    },
    reviewedBy: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    adminNote: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: true }
);

const schemaa = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'A tour must have a name'],
      unique: true,
      trim: true,
    },

    duration: {
      type: Number,
      required: [true, 'A tour must have duration'],
    },

    maxGroupSize: {
      type: Number,
      required: [true, 'A tour must have a group size'],
    },

    difficulty: {
      type: String,
      required: [true, 'A tour must have difficulty'],
    },

    price: {
      type: Number,
      required: [true, 'A tour must have a price'],
    },

    priceDiscount: Number,

    summary: {
      type: String,
      trim: true,
      required: [true, 'A tour must have a summary'],
    },

    description: {
      type: String,
      trim: true,
    },

    imageCover: {
      type: String,
      required: [true, 'A tour must have an image'],
    },

    images: [String],

    startDates: [Date],

    spotsLeftPerDate: {
      type: [Number],
      default: function () {
        return this.startDates?.map(() => this.maxGroupSize) || [];
      },
    },

    ratingsAverage: {
      type: Number,
      default: 4.5,
    },

    ratingsQuantity: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ['draft', 'open', 'completed'],
      default: 'open',
    },

    maxGuides: {
      type: Number,
      default: 2,
      min: [1, 'A tour must allow at least 1 guide'],
    },

    maxTrainees: {
      type: Number,
      default: 2,
      min: [0, 'Max trainees cannot be negative'],
    },

    guides: [
      {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
      },
    ],

    trainees: [
      {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
      },
    ],

    traineeRequests: {
      type: [traineeRequestSchema],
      default: [],
    },

    optOutRequests: {
      type: [optOutRequestSchema],
      default: [],
    },

    needsGuideAlert: {
      type: Boolean,
      default: false,
    },

    createdBy: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      default: null,
    },

    startLocation: {
      // GeoJSON
      type: {
        type: String,
        default: 'Point',
        enum: ['Point'],
      },
      coordinates: [Number],
      address: String,
      description: String,
    },

    locations: [
      {
        type: {
          type: String,
          default: 'Point',
          enum: ['Point'],
        },
        coordinates: [Number],
        description: String,
        day: Number,
      },
    ],

    createdAt: {
      type: Date,
      default: Date.now,
      select: false,
    },
  },
  {
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

const Tour = mongoose.model('Tour', schemaa);
module.exports = Tour;
