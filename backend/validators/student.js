import { z } from 'zod';
import { BRANCHES, STATUSES, FEE_STATUSES } from '../models/Student.js';

const sgpaEntrySchema = z.object({
  semester: z.coerce
    .number({ invalid_type_error: 'SGPA semester must be a number' })
    .int('SGPA semester must be an integer')
    .min(1, 'SGPA semester must be between 1 and 8')
    .max(8, 'SGPA semester must be between 1 and 8'),
  sgpa: z.coerce
    .number({ invalid_type_error: 'SGPA must be a number' })
    .min(0, 'SGPA must be between 0 and 10')
    .max(10, 'SGPA must be between 0 and 10'),
});

const baseStudentFields = {
  usn: z
    .string({ required_error: 'USN is required', invalid_type_error: 'USN must be a string' })
    .trim()
    .min(3, 'USN must be at least 3 characters')
    .max(20, 'USN cannot exceed 20 characters')
    .regex(/^[A-Za-z0-9]+$/, 'USN must contain only letters and numbers')
    .transform((val) => val.toUpperCase()),
  fullName: z
    .string({ required_error: 'Full name is required', invalid_type_error: 'Full name must be a string' })
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name cannot exceed 100 characters'),
  email: z
    .string({ required_error: 'Email is required', invalid_type_error: 'Email must be a string' })
    .trim()
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase()),
  phone: z
    .string({ required_error: 'Phone number is required', invalid_type_error: 'Phone must be a string' })
    .trim()
    .regex(
      /^[+]?[\d\s-]{10,15}$/,
      'Phone number must be 10 to 15 digits (optional +, spaces, or hyphens)'
    ),
  branch: z.enum(BRANCHES, {
    errorMap: () => ({
      message: `Branch must be one of: ${BRANCHES.join(', ')}`,
    }),
  }),
  semester: z.coerce
    .number({ required_error: 'Semester is required', invalid_type_error: 'Semester must be a number' })
    .int('Semester must be a whole number')
    .min(1, 'Semester must be between 1 and 8')
    .max(8, 'Semester must be between 1 and 8'),
  cgpa: z.coerce
    .number({ required_error: 'CGPA is required', invalid_type_error: 'CGPA must be a number' })
    .min(0, 'CGPA must be between 0 and 10')
    .max(10, 'CGPA must be between 0 and 10'),
  attendance: z.coerce
    .number({ required_error: 'Attendance is required', invalid_type_error: 'Attendance must be a number' })
    .min(0, 'Attendance must be between 0 and 100')
    .max(100, 'Attendance must be between 0 and 100'),
  status: z
    .enum(STATUSES, {
      errorMap: () => ({
        message: `Status must be one of: ${STATUSES.join(', ')}`,
      }),
    })
    .default('ACTIVE'),
  feeStatus: z
    .enum(FEE_STATUSES, {
      errorMap: () => ({
        message: `Fee status must be one of: ${FEE_STATUSES.join(', ')}`,
      }),
    })
    .default('PAID'),
  skills: z
    .array(z.string().trim().min(1, 'Skill cannot be empty').max(50, 'Skill name too long'))
    .default([]),
  sgpaHistory: z.array(sgpaEntrySchema).default([]),
};

export const createStudentSchema = z.object(baseStudentFields);

export const updateStudentSchema = z
  .object(baseStudentFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const bulkIdsSchema = z.object({
  ids: z
    .array(z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid student ID format'))
    .min(1, 'At least one student ID is required'),
});

export function formatZodErrors(zodError) {
  const fieldErrors = {};
  for (const issue of zodError.issues) {
    const field = issue.path.length > 0 ? issue.path.join('.') : '_root';
    if (!fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }
  return fieldErrors;
}
