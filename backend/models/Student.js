import mongoose from 'mongoose';

export const BRANCHES = ['ISE', 'CSE', 'ECE', 'AIML', 'MECH', 'CIVIL'];
export const STATUSES = ['ACTIVE', 'PROBATION', 'ALUMNI', 'DEBARRED'];
export const FEE_STATUSES = ['PAID', 'PENDING', 'SCHOLARSHIP'];

const sgpaHistorySchema = new mongoose.Schema(
  {
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 8,
    },
    sgpa: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
    },
  },
  { _id: false }
);

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
    },
    details: {
      type: String,
      required: true,
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const studentSchema = new mongoose.Schema(
  {
    usn: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    branch: {
      type: String,
      required: true,
      enum: BRANCHES,
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 8,
    },
    cgpa: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
    },
    attendance: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'ACTIVE',
    },
    feeStatus: {
      type: String,
      enum: FEE_STATUSES,
      default: 'PAID',
    },
    skills: {
      type: [String],
      default: [],
    },
    sgpaHistory: {
      type: [sgpaHistorySchema],
      default: [],
    },
    auditLog: {
      type: [auditLogSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

studentSchema.index({ branch: 1, semester: 1, status: 1 });
studentSchema.index({ cgpa: -1 });
studentSchema.index({ fullName: 'text', usn: 'text', email: 'text' });

const Student = mongoose.model('Student', studentSchema);

export default Student;
