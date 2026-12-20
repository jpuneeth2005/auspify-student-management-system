import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Save, UserPlus, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const BRANCHES = ['ISE', 'CSE', 'ECE', 'AIML', 'MECH', 'CIVIL'];
const STATUSES = ['ACTIVE', 'PROBATION', 'ALUMNI', 'DEBARRED'];
const FEE_STATUSES = ['PAID', 'PENDING', 'SCHOLARSHIP'];

const studentFormSchema = z.object({
  usn: z
    .string()
    .trim()
    .min(3, 'USN must be at least 3 characters')
    .max(20, 'USN cannot exceed 20 characters')
    .regex(/^[A-Za-z0-9]+$/, 'USN must contain only letters and numbers')
    .transform((v) => v.toUpperCase()),
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name cannot exceed 100 characters'),
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address')
    .transform((v) => v.toLowerCase()),
  phone: z
    .string()
    .trim()
    .regex(
      /^[+]?[\d\s-]{10,15}$/,
      'Phone must be 10–15 digits (optional +, spaces, or hyphens)'
    ),
  branch: z.enum(BRANCHES, {
    errorMap: () => ({ message: 'Select a valid branch' }),
  }),
  semester: z.coerce
    .number({ invalid_type_error: 'Semester must be a number' })
    .int('Semester must be a whole number')
    .min(1, 'Semester must be between 1 and 8')
    .max(8, 'Semester must be between 1 and 8'),
  cgpa: z.coerce
    .number({ invalid_type_error: 'CGPA must be a number' })
    .min(0, 'CGPA must be between 0 and 10')
    .max(10, 'CGPA must be between 0 and 10'),
  attendance: z.coerce
    .number({ invalid_type_error: 'Attendance must be a number' })
    .min(0, 'Attendance must be between 0 and 100')
    .max(100, 'Attendance must be between 0 and 100'),
  status: z.enum(STATUSES),
  feeStatus: z.enum(FEE_STATUSES),
  skillsInput: z.string().optional().default(''),
});

function getAcademicStanding(cgpaValue, attendanceValue) {
  const cgpa = Number(cgpaValue);
  const attendance = Number(attendanceValue);
  if (Number.isNaN(cgpa)) {
    return { label: 'PENDING INPUT', badgeClass: 'border-slate-400/40 bg-slate-500/10 text-slate-400' };
  }
  if (cgpa < 6.0 || (!Number.isNaN(attendance) && attendance < 75)) {
    return {
      label: 'AT-RISK',
      badgeClass: 'border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-300',
    };
  }
  if (cgpa >= 8.5) {
    return {
      label: 'DISTINCTION',
      badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    };
  }
  if (cgpa >= 6.5) {
    return {
      label: 'FIRST CLASS',
      badgeClass: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
    };
  }
  return {
    label: 'SECOND CLASS',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  };
}

export default function StudentFormModal({
  isOpen,
  initialStudent = null,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(initialStudent?._id);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(studentFormSchema),
    defaultValues: {
      usn: '',
      fullName: '',
      email: '',
      phone: '+91 ',
      branch: 'CSE',
      semester: 1,
      cgpa: 8.0,
      attendance: 85,
      status: 'ACTIVE',
      feeStatus: 'PAID',
      skillsInput: '',
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    if (initialStudent) {
      reset({
        usn: initialStudent.usn || '',
        fullName: initialStudent.fullName || '',
        email: initialStudent.email || '',
        phone: initialStudent.phone || '',
        branch: initialStudent.branch || 'CSE',
        semester: initialStudent.semester ?? 1,
        cgpa: initialStudent.cgpa ?? 8.0,
        attendance: initialStudent.attendance ?? 85,
        status: initialStudent.status || 'ACTIVE',
        feeStatus: initialStudent.feeStatus || 'PAID',
        skillsInput: Array.isArray(initialStudent.skills) ? initialStudent.skills.join(', ') : '',
      });
    } else {
      reset({
        usn: '',
        fullName: '',
        email: '',
        phone: '+91 ',
        branch: 'CSE',
        semester: 1,
        cgpa: 8.0,
        attendance: 85,
        status: 'ACTIVE',
        feeStatus: 'PAID',
        skillsInput: '',
      });
    }
  }, [isOpen, initialStudent, reset]);

  const watchedCgpa = watch('cgpa');
  const watchedAttendance = watch('attendance');
  const standing = getAcademicStanding(watchedCgpa, watchedAttendance);

  const handleFormSubmit = async (values) => {
    const skills = (values.skillsInput || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      usn: values.usn,
      fullName: values.fullName,
      email: values.email,
      phone: values.phone,
      branch: values.branch,
      semester: values.semester,
      cgpa: values.cgpa,
      attendance: values.attendance,
      status: values.status,
      feeStatus: values.feeStatus,
      skills,
    };

    try {
      await onSubmit(payload, initialStudent);
      onClose();
    } catch (err) {
      const serverErrors = err?.response?.data?.errors;
      if (serverErrors && typeof serverErrors === 'object') {
        for (const [field, msg] of Object.entries(serverErrors)) {
          setError(field, { type: 'server', message: String(msg) });
        }
      } else {
        setError('root', {
          type: 'server',
          message: err?.response?.data?.message || err?.message || 'Failed to save student record',
        });
      }
    }
  };

  const inputClass =
    'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 outline-none transition-colors focus:border-cyan-500 dark:border-hud-border dark:bg-hud-bg/90 dark:text-slate-100 dark:focus:border-cyan-400';

  const labelClass =
    'mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            className="hud-card relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-hud-border">
              <div className="flex items-center gap-2.5">
                {isEditing ? (
                  <Save className="h-5 w-5 text-amber-500" />
                ) : (
                  <UserPlus className="h-5 w-5 text-cyan-500" />
                )}
                <div>
                  <h2 className="font-mono text-sm font-bold uppercase tracking-widest text-slate-900 dark:text-white">
                    {isEditing ? `Edit Student // ${initialStudent.usn}` : 'Register New Student'}
                  </h2>
                  <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    Validated against SMS Registry Schema
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider ${standing.badgeClass}`}
                >
                  {standing.label}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-hud-elevated"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit(handleFormSubmit)}
              className="flex-1 space-y-4 overflow-y-auto p-5"
            >
              {errors.root && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 font-mono text-xs text-rose-600 dark:text-rose-300">
                  {errors.root.message}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>USN *</label>
                  <input
                    type="text"
                    placeholder="e.g. 1RV22CS001"
                    {...register('usn')}
                    className={`${inputClass} uppercase`}
                  />
                  {errors.usn && (
                    <p className="mt-1 font-mono text-[11px] text-rose-500">{errors.usn.message}</p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Full Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Aarav Sharma"
                    {...register('fullName')}
                    className={inputClass}
                  />
                  {errors.fullName && (
                    <p className="mt-1 font-mono text-[11px] text-rose-500">
                      {errors.fullName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Email *</label>
                  <input
                    type="email"
                    placeholder="student@rvce.edu.in"
                    {...register('email')}
                    className={inputClass}
                  />
                  {errors.email && (
                    <p className="mt-1 font-mono text-[11px] text-rose-500">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Phone *</label>
                  <input
                    type="text"
                    placeholder="+91 9845011223"
                    {...register('phone')}
                    className={inputClass}
                  />
                  {errors.phone && (
                    <p className="mt-1 font-mono text-[11px] text-rose-500">{errors.phone.message}</p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Branch *</label>
                  <select {...register('branch')} className={inputClass}>
                    {BRANCHES.map((b) => (
                      <option key={b} value={b} className="dark:bg-hud-surface">
                        {b}
                      </option>
                    ))}
                  </select>
                  {errors.branch && (
                    <p className="mt-1 font-mono text-[11px] text-rose-500">
                      {errors.branch.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Semester (1–8) *</label>
                  <input type="number" min="1" max="8" {...register('semester')} className={inputClass} />
                  {errors.semester && (
                    <p className="mt-1 font-mono text-[11px] text-rose-500">
                      {errors.semester.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>CGPA (0–10) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    {...register('cgpa')}
                    className={inputClass}
                  />
                  {errors.cgpa && (
                    <p className="mt-1 font-mono text-[11px] text-rose-500">{errors.cgpa.message}</p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Attendance % (0–100) *</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    {...register('attendance')}
                    className={inputClass}
                  />
                  {errors.attendance && (
                    <p className="mt-1 font-mono text-[11px] text-rose-500">
                      {errors.attendance.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Status</label>
                  <select {...register('status')} className={inputClass}>
                    {STATUSES.map((st) => (
                      <option key={st} value={st} className="dark:bg-hud-surface">
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Fee Status</label>
                  <select {...register('feeStatus')} className={inputClass}>
                    {FEE_STATUSES.map((fs) => (
                      <option key={fs} value={fs} className="dark:bg-hud-surface">
                        {fs}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelClass}>Skills (comma-separated)</label>
                <input
                  type="text"
                  placeholder="React, Node.js, TypeScript, Docker"
                  {...register('skillsInput')}
                  className={inputClass}
                />
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-hud-border">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-mono text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-hud-border dark:text-slate-300 dark:hover:bg-hud-elevated"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="hud-chamfer-btn inline-flex items-center gap-2 bg-cyan-600 px-5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-cyan-500 disabled:opacity-60 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
                >
                  {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{isEditing ? 'Save Changes' : 'Create Student'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
