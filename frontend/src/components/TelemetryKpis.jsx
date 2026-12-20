import { motion } from 'framer-motion';
import { Activity, AlertTriangle, GraduationCap, Users } from 'lucide-react';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: 'easeOut' },
  },
};

export default function TelemetryKpis({ stats, students = [] }) {
  const totalStudents = stats?.totalStudents ?? students.length ?? 0;
  const avgCgpa = Number(stats?.avgCgpa ?? 0).toFixed(2);
  const attendanceHealthPct = Number(stats?.attendanceHealthPct ?? 0).toFixed(1);

  // Align at-risk count with attendance < 75% or CGPA < 6.5 (or backend stat when larger)
  const computedAtRisk = students.filter(
    (s) =>
      Number(s.attendance) < 75 ||
      Number(s.cgpa) < 6.5 ||
      s.status === 'PROBATION' ||
      s.status === 'DEBARRED'
  ).length;
  const atRiskCount = students.length > 0 ? computedAtRisk : (stats?.atRiskCount ?? 0);

  const cards = [
    {
      id: 'total',
      label: 'Total Enrolled Students',
      value: totalStudents,
      subtext: 'Active academic registry',
      Icon: Users,
      accentText: 'text-slate-900 dark:text-white',
      iconBg: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
      barColor: 'bg-cyan-500',
      barWidth: '100%',
    },
    {
      id: 'cgpa',
      label: 'Average Cohort CGPA',
      value: avgCgpa,
      subtext: 'Scale 0.00 — 10.00',
      Icon: GraduationCap,
      accentText: 'text-cyan-600 dark:text-cyan-400',
      iconBg: 'border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400',
      barColor: 'bg-sky-500',
      barWidth: `${Math.min(100, (Number(avgCgpa) / 10) * 100)}%`,
    },
    {
      id: 'attendance',
      label: 'Attendance Health %',
      value: `${attendanceHealthPct}%`,
      subtext: 'Students meeting ≥ 75% threshold',
      Icon: Activity,
      accentText: 'text-emerald-600 dark:text-emerald-400',
      iconBg: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
      barColor: 'bg-emerald-500',
      barWidth: `${Math.min(100, Number(attendanceHealthPct))}%`,
    },
    {
      id: 'atrisk',
      label: 'At-Risk Alerts',
      value: atRiskCount,
      subtext: 'Attendance < 75% or CGPA < 6.5',
      Icon: AlertTriangle,
      accentText:
        atRiskCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400',
      iconBg:
        atRiskCount > 0
          ? 'border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400'
          : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
      barColor: atRiskCount > 0 ? 'bg-rose-500' : 'bg-emerald-500',
      barWidth:
        totalStudents > 0 ? `${Math.min(100, (atRiskCount / totalStudents) * 100)}%` : '0%',
    },
  ];

  return (
    <motion.section
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.Icon;
        return (
          <motion.div
            key={card.id}
            variants={cardVariants}
            whileHover={{ y: -2 }}
            className="hud-card flex flex-col justify-between p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  {card.label}
                </p>
                <p className={`mt-2 font-mono text-3xl font-bold tracking-tight ${card.accentText}`}>
                  {card.value}
                </p>
              </div>
              <div className={`hud-chamfer-btn flex h-10 w-10 shrink-0 items-center justify-center border ${card.iconBg}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: card.barWidth }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className={`h-full rounded-full ${card.barColor}`}
                />
              </div>
              <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                {card.subtext}
              </p>
            </div>
          </motion.div>
        );
      })}
    </motion.section>
  );
}
