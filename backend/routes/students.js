import express from 'express';
import mongoose from 'mongoose';
import Student, { BRANCHES, STATUSES } from '../models/Student.js';
import {
  createStudentSchema,
  updateStudentSchema,
  bulkIdsSchema,
  formatZodErrors,
} from '../validators/student.js';

const router = express.Router();

const SORT_OPTIONS = {
  '-cgpa': { cgpa: -1 },
  cgpa: { cgpa: 1 },
  fullName: { fullName: 1 },
  '-fullName': { fullName: -1 },
  semester: { semester: 1 },
  '-semester': { semester: -1 },
  '-createdAt': { createdAt: -1 },
};

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildAtRiskFilter() {
  return {
    $or: [
      { cgpa: { $lt: 6.0 } },
      { attendance: { $lt: 75 } },
      { status: { $in: ['PROBATION', 'DEBARRED'] } },
    ],
  };
}

// GET /api/students
router.get('/', async (req, res, next) => {
  try {
    const { q, branch, semester, status, standing, sort, page = '1', limit = '20' } = req.query;

    const conditions = [];

    if (q && typeof q === 'string' && q.trim()) {
      const regex = new RegExp(escapeRegex(q.trim()), 'i');
      conditions.push({
        $or: [{ fullName: regex }, { usn: regex }, { email: regex }],
      });
    }

    if (branch && BRANCHES.includes(String(branch).toUpperCase())) {
      conditions.push({ branch: String(branch).toUpperCase() });
    }

    if (semester !== undefined && semester !== '') {
      const semNum = Number(semester);
      if (Number.isInteger(semNum) && semNum >= 1 && semNum <= 8) {
        conditions.push({ semester: semNum });
      }
    }

    if (status && STATUSES.includes(String(status).toUpperCase())) {
      conditions.push({ status: String(status).toUpperCase() });
    }

    if (standing) {
      const normalized = String(standing).toLowerCase();
      if (normalized === 'distinction') {
        conditions.push({ cgpa: { $gte: 8.5 } });
      } else if (normalized === 'firstclass') {
        conditions.push({ cgpa: { $gte: 6.5, $lt: 8.5 } });
      } else if (normalized === 'atrisk') {
        conditions.push(buildAtRiskFilter());
      }
    }

    const filter = conditions.length > 0 ? { $and: conditions } : {};
    const sortSpec = SORT_OPTIONS[sort] || { createdAt: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [students, total] = await Promise.all([
      Student.find(filter).sort(sortSpec).skip(skip).limit(limitNum).lean(),
      Student.countDocuments(filter),
    ]);

    res.json({
      students,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/students/stats
router.get('/stats', async (req, res, next) => {
  try {
    const [summaryResult, branchDistribution, semesterAvgCgpa] = await Promise.all([
      Student.aggregate([
        {
          $group: {
            _id: null,
            totalStudents: { $sum: 1 },
            avgCgpa: { $avg: '$cgpa' },
            healthyAttendanceCount: {
              $sum: { $cond: [{ $gte: ['$attendance', 75] }, 1, 0] },
            },
            atRiskCount: {
              $sum: {
                $cond: [
                  {
                    $or: [
                      { $lt: ['$cgpa', 6.0] },
                      { $lt: ['$attendance', 75] },
                      { $in: ['$status', ['PROBATION', 'DEBARRED']] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
      Student.aggregate([
        {
          $group: {
            _id: '$branch',
            count: { $sum: 1 },
            avgCgpa: { $avg: '$cgpa' },
          },
        },
        {
          $project: {
            _id: 0,
            branch: '$_id',
            count: 1,
            avgCgpa: { $round: ['$avgCgpa', 2] },
          },
        },
        { $sort: { count: -1, branch: 1 } },
      ]),
      Student.aggregate([
        {
          $group: {
            _id: '$semester',
            avgCgpa: { $avg: '$cgpa' },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            semester: '$_id',
            avgCgpa: { $round: ['$avgCgpa', 2] },
            count: 1,
          },
        },
        { $sort: { semester: 1 } },
      ]),
    ]);

    const summary = summaryResult[0] || {
      totalStudents: 0,
      avgCgpa: 0,
      healthyAttendanceCount: 0,
      atRiskCount: 0,
    };

    const attendanceHealthPct =
      summary.totalStudents > 0
        ? Number(((summary.healthyAttendanceCount / summary.totalStudents) * 100).toFixed(1))
        : 0;

    res.json({
      totalStudents: summary.totalStudents,
      avgCgpa: Number((summary.avgCgpa || 0).toFixed(2)),
      attendanceHealthPct,
      atRiskCount: summary.atRiskCount,
      branchDistribution,
      semesterAvgCgpa,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/students/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid student ID format' });
    }

    const student = await Student.findById(id).lean();
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json(student);
  } catch (err) {
    next(err);
  }
});

// POST /api/students
router.post('/', async (req, res, next) => {
  try {
    const parsed = createStudentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: formatZodErrors(parsed.error),
      });
    }

    const data = parsed.data;

    const existing = await Student.findOne({
      $or: [{ usn: data.usn }, { email: data.email }],
    }).lean();

    if (existing) {
      const conflictField = existing.usn === data.usn ? 'usn' : 'email';
      const conflictMsg =
        conflictField === 'usn'
          ? `A student with USN ${data.usn} already exists`
          : `A student with email ${data.email} already exists`;
      return res.status(409).json({
        message: conflictMsg,
        errors: { [conflictField]: conflictMsg },
      });
    }

    const student = new Student({
      ...data,
      auditLog: [
        {
          action: 'CREATED',
          details: `Student profile created for ${data.fullName} (${data.usn}) in ${data.branch} Sem ${data.semester}`,
          timestamp: new Date(),
        },
      ],
    });

    await student.save();
    res.status(201).json(student);
  } catch (err) {
    next(err);
  }
});

// PUT /api/students/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid student ID format' });
    }

    const parsed = updateStudentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: formatZodErrors(parsed.error),
      });
    }

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const updates = parsed.data;

    if (updates.usn || updates.email) {
      const orClauses = [];
      if (updates.usn) orClauses.push({ usn: updates.usn });
      if (updates.email) orClauses.push({ email: updates.email });

      const duplicate = await Student.findOne({
        _id: { $ne: id },
        $or: orClauses,
      }).lean();

      if (duplicate) {
        const conflictField =
          updates.usn && duplicate.usn === updates.usn ? 'usn' : 'email';
        const conflictMsg =
          conflictField === 'usn'
            ? `Another student already uses USN ${updates.usn}`
            : `Another student already uses email ${updates.email}`;
        return res.status(409).json({
          message: conflictMsg,
          errors: { [conflictField]: conflictMsg },
        });
      }
    }

    const changes = [];
    for (const [key, newVal] of Object.entries(updates)) {
      const oldVal = student[key];
      if (Array.isArray(newVal)) {
        if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
          changes.push(`${key} updated`);
          student[key] = newVal;
        }
      } else if (oldVal !== newVal) {
        changes.push(`${key}: ${oldVal} -> ${newVal}`);
        student[key] = newVal;
      }
    }

    student.auditLog.push({
      action: 'UPDATED',
      details:
        changes.length > 0
          ? `Updated ${changes.join('; ')}`
          : 'Profile saved with no field value changes',
      timestamp: new Date(),
    });

    await student.save();
    res.json(student);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/students/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid student ID format' });
    }

    const deleted = await Student.findByIdAndDelete(id).lean();
    if (!deleted) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json({
      message: `Student ${deleted.fullName} (${deleted.usn}) deleted`,
      id: deleted._id,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/students/bulk-delete
router.post('/bulk-delete', async (req, res, next) => {
  try {
    const parsed = bulkIdsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: formatZodErrors(parsed.error),
      });
    }

    const result = await Student.deleteMany({ _id: { $in: parsed.data.ids } });
    res.json({
      message: `Deleted ${result.deletedCount} student(s)`,
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/students/bulk-promote
router.post('/bulk-promote', async (req, res, next) => {
  try {
    const parsed = bulkIdsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: formatZodErrors(parsed.error),
      });
    }

    const students = await Student.find({ _id: { $in: parsed.data.ids } });
    let promotedCount = 0;
    let skippedCount = 0;

    const savePromises = [];
    for (const student of students) {
      if (student.semester < 8) {
        const previousSemester = student.semester;
        student.semester = previousSemester + 1;
        student.auditLog.push({
          action: 'PROMOTED',
          details: `Promoted from semester ${previousSemester} to semester ${student.semester}`,
          timestamp: new Date(),
        });
        promotedCount += 1;
        savePromises.push(student.save());
      } else {
        skippedCount += 1;
      }
    }

    await Promise.all(savePromises);

    res.json({
      message: `Promoted ${promotedCount} student(s)${skippedCount > 0 ? `, skipped ${skippedCount} already in semester 8` : ''}`,
      promotedCount,
      skippedCount,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
