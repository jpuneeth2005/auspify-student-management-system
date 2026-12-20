import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';

const BRANCH_COLORS = {
  CSE: '#06b6d4',
  ISE: '#38bdf8',
  AIML: '#8b5cf6',
  ECE: '#10b981',
  MECH: '#f59e0b',
  CIVIL: '#f43f5e',
};

const FALLBACK_COLORS = ['#06b6d4', '#38bdf8', '#8b5cf6', '#10b981', '#f59e0b', '#f43f5e'];

function BranchTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="hud-card-sm px-3 py-2 shadow-lg">
      <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">
        {item.branch} DEPARTMENT
      </p>
      <div className="mt-1 space-y-0.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
        <p>
          Students: <span className="font-semibold text-cyan-600 dark:text-cyan-400">{item.count}</span>
        </p>
        <p>
          Avg CGPA: <span className="font-semibold text-emerald-600 dark:text-emerald-400">{Number(item.avgCgpa || 0).toFixed(2)}</span>
        </p>
      </div>
    </div>
  );
}

function SemesterTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;

  return (
    <div className="hud-card-sm px-3 py-2 shadow-lg">
      <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">
        SEMESTER {label}
      </p>
      <div className="mt-1 space-y-0.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
        <p>
          Avg CGPA:{' '}
          <span className="font-semibold text-cyan-600 dark:text-cyan-400">
            {item?.avgCgpa !== null && item?.avgCgpa !== undefined
              ? Number(item.avgCgpa).toFixed(2)
              : 'N/A'}
          </span>
        </p>
        <p>
          Cohort Size: <span className="font-semibold">{item?.count ?? 0}</span>
        </p>
      </div>
    </div>
  );
}

export default function AnalyticsDeck({ stats, theme = 'dark' }) {
  const isDark = theme === 'dark';
  const branchData = stats?.branchDistribution || [];

  const semesterMap = new Map(
    (stats?.semesterAvgCgpa || []).map((entry) => [Number(entry.semester), entry])
  );
  const semesterData = Array.from({ length: 8 }, (_, idx) => {
    const sem = idx + 1;
    const found = semesterMap.get(sem);
    return {
      semester: sem,
      label: `S${sem}`,
      avgCgpa: found ? Number(found.avgCgpa) : null,
      count: found ? found.count : 0,
    };
  });

  const gridStroke = isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(15, 23, 42, 0.08)';
  const axisTickColor = isDark ? '#94a3b8' : '#475569';

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Department Distribution Donut */}
      <div className="hud-card flex flex-col p-5 lg:col-span-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-slate-800 dark:text-slate-200">
              Department Distribution
            </h2>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {branchData.length} BRANCHES
          </span>
        </div>

        <div className="grid flex-1 grid-cols-1 items-center gap-4 sm:grid-cols-12">
          <div className="h-56 sm:col-span-7">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={branchData}
                  dataKey="count"
                  nameKey="branch"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                  stroke={isDark ? '#0d1424' : '#ffffff'}
                  strokeWidth={2}
                >
                  {branchData.map((entry, idx) => (
                    <Cell
                      key={entry.branch}
                      fill={
                        BRANCH_COLORS[entry.branch] ||
                        FALLBACK_COLORS[idx % FALLBACK_COLORS.length]
                      }
                    />
                  ))}
                </Pie>
                <Tooltip content={<BranchTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 sm:col-span-5">
            {branchData.map((entry, idx) => {
              const color =
                BRANCH_COLORS[entry.branch] || FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
              return (
                <div
                  key={entry.branch}
                  className="flex items-center justify-between rounded border border-slate-200/70 bg-slate-50/70 px-2.5 py-1.5 font-mono text-xs dark:border-hud-border/80 dark:bg-hud-elevated/60"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: color }}
                    />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {entry.branch}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{entry.count}</span>
                    <span className="text-cyan-600 dark:text-cyan-400">
                      {Number(entry.avgCgpa || 0).toFixed(1)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Semester Average CGPA Area Chart */}
      <div className="hud-card flex flex-col p-5 lg:col-span-7">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-slate-800 dark:text-slate-200">
              Semester Average CGPA (Sem 1–8)
            </h2>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            COHORT TRAJECTORY
          </span>
        </div>

        <div className="h-56 w-full flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={semesterData} margin={{ top: 10, right: 16, left: -14, bottom: 0 }}>
              <defs>
                <linearGradient id="cgpaAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={isDark ? 0.42 : 0.3} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="semester"
                tickFormatter={(v) => `Sem ${v}`}
                tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'monospace' }}
                axisLine={{ stroke: gridStroke }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 10]}
                ticks={[0, 2, 4, 6, 8, 10]}
                tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'monospace' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<SemesterTooltip />} />
              <Area
                type="monotone"
                dataKey="avgCgpa"
                connectNulls
                stroke="#06b6d4"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#cgpaAreaGradient)"
                dot={{ r: 4, fill: '#06b6d4', strokeWidth: 2, stroke: isDark ? '#0d1424' : '#ffffff' }}
                activeDot={{ r: 6, fill: '#22d3ee', stroke: '#0891b2', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
