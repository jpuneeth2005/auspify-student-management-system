import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Award,
  Clock,
  CreditCard,
  Edit3,
  Mail,
  Phone,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const STATUS_PILL_MAP = {
  ACTIVE: 'status-pill-active',
  PROBATION: 'status-pill-probation',
  ALUMNI: 'status-pill-alumni',
  DEBARRED: 'status-pill-debarred',
};

function SgpaTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="hud-card-sm px-2.5 py-1.5 font-mono text-[11px] shadow-lg">
      <span className="text-slate-500 dark:text-slate-400">Sem {label}: </span>
      <span className="font-bold text-cyan-600 dark:text-cyan-400">
        {Number(payload[0].value).toFixed(2)}
      </span>
    </div>
  );
}

function AttendanceGauge({ value = 0 }) {
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const isHealthy = clamped >= 75;

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-24 w-24 shrink-0">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 88 88">
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="7"
            className="text-slate-200 dark:text-slate-800"
          />
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke={isHealthy ? '#10b981' : '#f43f5e'}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center font-mono">
          <span
            className={`text-base font-bold ${
              isHealthy ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {clamped}%
          </span>
        </div>
      </div>
      <div className="space-y-1 font-mono text-xs">
        <p className="font-semibold text-slate-800 dark:text-slate-200">
          {isHealthy ? 'Attendance Nominal' : 'Below 75% Threshold'}
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {isHealthy
            ? 'Eligible for end-semester examinations.'
            : 'Requires immediate attendance recovery.'}
        </p>
      </div>
    </div>
  );
}

export default function StudentDrawer({
  student,
  isOpen,
  onClose,
  onEdit,
  onDelete,
}) {
  const sortedAuditLog = [...(student?.auditLog || [])].sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  );

  const sgpaData = [...(student?.sgpaHistory || [])].sort(
    (a, b) => Number(a.semester) - Number(b.semester)
  );

  return (
    <AnimatePresence>
      {isOpen && student && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          {/* Slide-over Dossier Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-hud-border dark:bg-hud-bg"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-hud-border">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-600 dark:text-cyan-400">
                  Student Dossier // {student.usn}
                </p>
                <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                  {student.fullName}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit?.(student)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs font-medium text-slate-700 transition-colors hover:border-amber-500/50 hover:text-amber-600 dark:border-hud-border dark:bg-hud-surface dark:text-slate-200 dark:hover:text-amber-300"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete?.(student)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 font-mono text-xs font-medium text-rose-600 transition-colors hover:bg-rose-500/20 dark:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close dossier"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-hud-surface"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Status & Quick Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <span className={STATUS_PILL_MAP[student.status] || 'status-pill-active'}>
                  {student.status}
                </span>
                <span className="rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
                  {student.branch} · SEM {student.semester}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:border-hud-border dark:bg-hud-surface dark:text-slate-300">
                  <CreditCard className="h-3 w-3" />
                  FEE: {student.feeStatus}
                </span>
              </div>

              {/* Contact & Academic Summary */}
              <div className="hud-card-sm grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
                <div className="flex items-center gap-2.5 font-mono text-xs">
                  <Mail className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
                  <span className="truncate text-slate-700 dark:text-slate-200">{student.email}</span>
                </div>
                <div className="flex items-center gap-2.5 font-mono text-xs">
                  <Phone className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
                  <span className="text-slate-700 dark:text-slate-200">{student.phone}</span>
                </div>
                <div className="flex items-center gap-2.5 font-mono text-xs">
                  <Award className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-slate-700 dark:text-slate-200">
                    CGPA: <strong>{Number(student.cgpa).toFixed(2)}</strong> / 10
                  </span>
                </div>
                <div className="flex items-center gap-2.5 font-mono text-xs">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-500" />
                  <span className="text-slate-700 dark:text-slate-200">
                    Standing:{' '}
                    <strong>
                      {Number(student.cgpa) >= 8.5
                        ? 'Distinction'
                        : Number(student.cgpa) >= 6.5
                          ? 'First Class'
                          : 'At-Risk'}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Attendance Gauge */}
              <div className="hud-card-sm p-4">
                <div className="mb-3 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-slate-700 dark:text-slate-300">
                  <Activity className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                  <span>Attendance Telemetry</span>
                </div>
                <AttendanceGauge value={student.attendance} />
              </div>

              {/* SGPA Sparkline */}
              <div className="hud-card-sm p-4">
                <div className="mb-2 flex items-center justify-between font-mono text-xs font-semibold uppercase tracking-widest text-slate-700 dark:text-slate-300">
                  <span>SGPA Progression</span>
                  <span className="text-[10px] text-slate-400">
                    {sgpaData.length} SEMESTERS
                  </span>
                </div>
                {sgpaData.length > 0 ? (
                  <div className="h-36 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={sgpaData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                        <defs>
                          <linearGradient id="drawerSgpaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.2)" vertical={false} />
                        <XAxis
                          dataKey="semester"
                          tickFormatter={(v) => `S${v}`}
                          tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'monospace' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[4, 10]}
                          tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'monospace' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip content={<SgpaTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="sgpa"
                          stroke="#06b6d4"
                          strokeWidth={2}
                          fill="url(#drawerSgpaGrad)"
                          dot={{ r: 3, fill: '#06b6d4' }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    No SGPA history recorded yet.
                  </p>
                )}
              </div>

              {/* Skills */}
              <div className="hud-card-sm p-4">
                <p className="mb-2.5 font-mono text-xs font-semibold uppercase tracking-widest text-slate-700 dark:text-slate-300">
                  Technical Skills
                </p>
                {student.skills && student.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {student.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-cyan-700 dark:text-cyan-300"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    No skills listed.
                  </p>
                )}
              </div>

              {/* Chronological Audit Log */}
              <div className="hud-card-sm p-4">
                <div className="mb-3 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-slate-700 dark:text-slate-300">
                  <Clock className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                  <span>Activity Audit Log</span>
                </div>
                {sortedAuditLog.length > 0 ? (
                  <div className="space-y-3">
                    {sortedAuditLog.map((entry, index) => (
                      <div
                        key={`${entry.timestamp}-${index}`}
                        className="relative border-l-2 border-cyan-500/40 pl-3.5"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                          <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-bold text-cyan-700 dark:text-cyan-300">
                            {entry.action}
                          </span>
                          <span className="text-slate-400">
                            {entry.timestamp
                              ? new Date(entry.timestamp).toLocaleString()
                              : 'Just now'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                          {entry.details}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    No audit entries recorded.
                  </p>
                )}
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
