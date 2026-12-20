import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpDown,
  Award,
  CheckSquare,
  Download,
  Edit3,
  Eye,
  LayoutGrid,
  Search,
  Table2,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';

const BRANCHES = ['ALL', 'ISE', 'CSE', 'ECE', 'AIML', 'MECH', 'CIVIL'];
const SEMESTERS = ['ALL', 1, 2, 3, 4, 5, 6, 7, 8];
const STANDINGS = [
  { id: 'ALL', label: 'All Standings' },
  { id: 'distinction', label: 'Distinction ≥ 8.5' },
  { id: 'firstclass', label: 'First Class' },
  { id: 'atrisk', label: 'At-Risk' },
];

const STATUS_PILL_MAP = {
  ACTIVE: 'status-pill-active',
  PROBATION: 'status-pill-probation',
  ALUMNI: 'status-pill-alumni',
  DEBARRED: 'status-pill-debarred',
};

export function exportFilteredRosterToCsv(students, filenamePrefix = 'sms-filtered-roster') {
  const headers = [
    'USN',
    'Full Name',
    'Email',
    'Phone',
    'Branch',
    'Semester',
    'CGPA',
    'Attendance %',
    'Status',
    'Fee Status',
    'Skills',
  ];

  const rows = students.map((s) => [
    s.usn || '',
    `"${String(s.fullName || '').replace(/"/g, '""')}"`,
    s.email || '',
    `"${String(s.phone || '').replace(/"/g, '""')}"`,
    s.branch || '',
    s.semester ?? '',
    s.cgpa ?? '',
    s.attendance ?? '',
    s.status || '',
    s.feeStatus || '',
    `"${(s.skills || []).join('; ').replace(/"/g, '""')}"`,
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function StudentRoster({
  students = [],
  onViewStudent,
  onEditStudent,
  onDeleteStudent,
  onBulkPromote,
  onBulkDelete,
}) {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [semesterFilter, setSemesterFilter] = useState('ALL');
  const [standingFilter, setStandingFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('-cgpa');
  const [viewMode, setViewMode] = useState('grid');
  const [selectedIds, setSelectedIds] = useState([]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim().toLowerCase());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Filter & sort students client-side for instant responsiveness
  const filteredStudents = useMemo(() => {
    const result = students.filter((s) => {
      if (debouncedQuery) {
        const matchesQuery =
          s.fullName?.toLowerCase().includes(debouncedQuery) ||
          s.usn?.toLowerCase().includes(debouncedQuery) ||
          s.email?.toLowerCase().includes(debouncedQuery);
        if (!matchesQuery) return false;
      }

      if (branchFilter !== 'ALL' && s.branch !== branchFilter) {
        return false;
      }

      if (semesterFilter !== 'ALL' && Number(s.semester) !== Number(semesterFilter)) {
        return false;
      }

      if (standingFilter === 'distinction' && Number(s.cgpa) < 8.5) {
        return false;
      }
      if (
        standingFilter === 'firstclass' &&
        (Number(s.cgpa) < 6.5 || Number(s.cgpa) >= 8.5)
      ) {
        return false;
      }
      if (
        standingFilter === 'atrisk' &&
        Number(s.attendance) >= 75 &&
        Number(s.cgpa) >= 6.5 &&
        s.status !== 'PROBATION' &&
        s.status !== 'DEBARRED'
      ) {
        return false;
      }

      return true;
    });

    return [...result].sort((a, b) => {
      if (sortBy === '-cgpa') return Number(b.cgpa) - Number(a.cgpa);
      if (sortBy === 'cgpa') return Number(a.cgpa) - Number(b.cgpa);
      if (sortBy === 'fullName') return (a.fullName || '').localeCompare(b.fullName || '');
      if (sortBy === 'semester') return Number(a.semester) - Number(b.semester);
      if (sortBy === '-semester') return Number(b.semester) - Number(a.semester);
      return 0;
    });
  }, [students, debouncedQuery, branchFilter, semesterFilter, standingFilter, sortBy]);

  const visibleIdSet = useMemo(
    () => new Set(filteredStudents.map((s) => s._id)),
    [filteredStudents]
  );

  const activeSelectedIds = useMemo(
    () => selectedIds.filter((id) => visibleIdSet.has(id)),
    [selectedIds, visibleIdSet]
  );

  const allVisibleSelected =
    filteredStudents.length > 0 && activeSelectedIds.length === filteredStudents.length;

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredStudents.map((s) => s._id));
    }
  };

  const handleSortHeaderClick = (field) => {
    if (field === 'cgpa') {
      setSortBy((prev) => (prev === '-cgpa' ? 'cgpa' : '-cgpa'));
    } else if (field === 'semester') {
      setSortBy((prev) => (prev === 'semester' ? '-semester' : 'semester'));
    } else if (field === 'fullName') {
      setSortBy('fullName');
    }
  };

  const handleBulkPromoteClick = async () => {
    if (activeSelectedIds.length === 0) return;
    await onBulkPromote?.(activeSelectedIds);
    setSelectedIds([]);
  };

  const handleBulkDeleteClick = async () => {
    if (activeSelectedIds.length === 0) return;
    await onBulkDelete?.(activeSelectedIds);
    setSelectedIds([]);
  };

  return (
    <section className="space-y-4">
      {/* Filter & Search Control Bar */}
      <div className="hud-card space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative flex-1 lg:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by Name, USN, or Email..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-9 font-mono text-xs text-slate-900 placeholder-slate-400 outline-none transition-colors focus:border-cyan-500 dark:border-hud-border dark:bg-hud-bg/80 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-cyan-400"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Sort, Export Filtered, View Mode Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 dark:border-hud-border dark:bg-hud-bg/80">
              <ArrowUpDown className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort students"
                className="bg-transparent font-mono text-xs text-slate-700 outline-none dark:text-slate-200"
              >
                <option value="-cgpa" className="dark:bg-hud-surface">
                  Sort: Highest CGPA
                </option>
                <option value="cgpa" className="dark:bg-hud-surface">
                  Sort: Lowest CGPA
                </option>
                <option value="fullName" className="dark:bg-hud-surface">
                  Sort: Name (A–Z)
                </option>
                <option value="semester" className="dark:bg-hud-surface">
                  Sort: Semester (1–8)
                </option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => exportFilteredRosterToCsv(filteredStudents)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs font-medium text-slate-700 transition-colors hover:border-cyan-500/50 hover:text-cyan-600 dark:border-hud-border dark:bg-hud-bg/80 dark:text-slate-200 dark:hover:border-cyan-400/50 dark:hover:text-cyan-300"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Filtered ({filteredStudents.length})</span>
            </button>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-hud-border dark:bg-hud-bg/80">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-all ${
                  viewMode === 'grid'
                    ? 'bg-white text-cyan-600 shadow-sm dark:bg-hud-elevated dark:text-cyan-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>HUD Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-all ${
                  viewMode === 'table'
                    ? 'bg-white text-cyan-600 shadow-sm dark:bg-hud-elevated dark:text-cyan-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>Command Table</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filter Pills Row */}
        <div className="flex flex-col gap-2.5 border-t border-slate-200/70 pt-3 dark:border-hud-border/70">
          {/* Branch Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Branch:
            </span>
            {BRANCHES.map((branch) => (
              <button
                key={branch}
                type="button"
                onClick={() => setBranchFilter(branch)}
                className={`rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-medium transition-all ${
                  branchFilter === branch
                    ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-700 dark:border-cyan-400/60 dark:bg-cyan-500/20 dark:text-cyan-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-hud-border dark:bg-hud-bg/60 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {branch}
              </button>
            ))}
          </div>

          {/* Semester + Standing Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                Sem:
              </span>
              {SEMESTERS.map((sem) => (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setSemesterFilter(sem)}
                  className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium transition-all ${
                    semesterFilter === sem
                      ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-700 dark:border-cyan-400/60 dark:bg-cyan-500/20 dark:text-cyan-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-hud-border dark:bg-hud-bg/60 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {sem === 'ALL' ? 'ALL' : `S${sem}`}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                Standing:
              </span>
              {STANDINGS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStandingFilter(st.id)}
                  className={`rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-medium transition-all ${
                    standingFilter === st.id
                      ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-700 dark:border-cyan-400/60 dark:bg-cyan-500/20 dark:text-cyan-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-hud-border dark:bg-hud-bg/60 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredStudents.length === 0 ? (
        <div className="hud-card flex flex-col items-center justify-center p-12 text-center">
          <Award className="h-10 w-10 text-slate-400 dark:text-slate-500" />
          <p className="mt-3 font-mono text-sm font-semibold text-slate-700 dark:text-slate-200">
            No matching student records found
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
            Adjust your search query or reset active branch, semester, or standing filters.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        /* HUD Grid View */
        <motion.div
          layout
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          {filteredStudents.map((student) => {
            const isSelected = activeSelectedIds.includes(student._id);
            const cgpaPct = Math.min(100, Math.max(0, (Number(student.cgpa || 0) / 10) * 100));
            const lowAttendance = Number(student.attendance) < 75;

            return (
              <motion.div
                key={student._id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
                className={`hud-card flex flex-col justify-between p-4 ${
                  isSelected ? 'ring-2 ring-cyan-500/70' : ''
                }`}
              >
                <div>
                  {/* Card Top */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => toggleSelectOne(student._id)}
                        title="Select for bulk action"
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border font-mono text-sm font-bold transition-colors ${
                          isSelected
                            ? 'border-cyan-500 bg-cyan-500 text-slate-950'
                            : 'border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                        }`}
                      >
                        {isSelected ? '✓' : getInitials(student.fullName)}
                      </button>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-700 dark:bg-hud-bg dark:text-cyan-400">
                            {student.usn}
                          </span>
                          <span className="rounded border border-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600 dark:border-hud-border dark:text-slate-300">
                            {student.branch} · S{student.semester}
                          </span>
                        </div>
                        <h3 className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {student.fullName}
                        </h3>
                      </div>
                    </div>

                    <span className={STATUS_PILL_MAP[student.status] || 'status-pill-active'}>
                      {student.status}
                    </span>
                  </div>

                  {/* Metrics */}
                  <div className="mt-4 space-y-2.5">
                    <div>
                      <div className="mb-1 flex items-center justify-between font-mono text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400">CGPA</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {Number(student.cgpa).toFixed(2)} / 10
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-sky-400"
                          style={{ width: `${cgpaPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="text-slate-500 dark:text-slate-400">Attendance</span>
                      <span
                        className={`font-semibold ${
                          lowAttendance
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {student.attendance}% {lowAttendance ? '(LOW)' : '(OK)'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3 dark:border-hud-border/70">
                  <span className="truncate font-mono text-[10px] text-slate-400">
                    {student.email}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onViewStudent?.(student)}
                      title="View Profile"
                      className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-cyan-500/10 hover:text-cyan-600 dark:text-slate-400 dark:hover:text-cyan-300"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditStudent?.(student)}
                      title="Edit Student"
                      className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-amber-500/10 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-300"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteStudent?.(student)}
                      title="Delete Student"
                      className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      ) : (
        /* Command Table View */
        <div className="hud-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/80 font-mono text-[11px] uppercase tracking-wider text-slate-600 dark:border-hud-border dark:bg-hud-bg/80 dark:text-slate-400">
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all visible students"
                      className="h-4 w-4 rounded border-slate-300 accent-cyan-500"
                    />
                  </th>
                  <th className="px-4 py-3">USN</th>
                  <th
                    className="cursor-pointer px-4 py-3 hover:text-cyan-600 dark:hover:text-cyan-300"
                    onClick={() => handleSortHeaderClick('fullName')}
                  >
                    Student
                  </th>
                  <th className="px-4 py-3">Branch</th>
                  <th
                    className="cursor-pointer px-4 py-3 hover:text-cyan-600 dark:hover:text-cyan-300"
                    onClick={() => handleSortHeaderClick('semester')}
                  >
                    Sem
                  </th>
                  <th
                    className="cursor-pointer px-4 py-3 hover:text-cyan-600 dark:hover:text-cyan-300"
                    onClick={() => handleSortHeaderClick('cgpa')}
                  >
                    CGPA
                  </th>
                  <th className="px-4 py-3">Attendance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 text-sm dark:divide-hud-border/70">
                {filteredStudents.map((student) => {
                  const isSelected = activeSelectedIds.includes(student._id);
                  const lowAttendance = Number(student.attendance) < 75;
                  return (
                    <tr
                      key={student._id}
                      className={`transition-colors hover:bg-cyan-500/5 ${
                        isSelected ? 'bg-cyan-500/10' : ''
                      }`}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOne(student._id)}
                          aria-label={`Select ${student.fullName}`}
                          className="h-4 w-4 rounded border-slate-300 accent-cyan-500"
                        />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                        {student.usn}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {student.fullName}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {student.email}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">
                        {student.branch}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">
                        S{student.semester}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900 dark:text-white">
                        {Number(student.cgpa).toFixed(2)}
                      </td>
                      <td
                        className={`px-4 py-3 font-mono text-xs font-semibold ${
                          lowAttendance
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {student.attendance}%
                      </td>
                      <td className="px-4 py-3">
                        <span className={STATUS_PILL_MAP[student.status] || 'status-pill-active'}>
                          {student.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onViewStudent?.(student)}
                            title="View Profile"
                            className="rounded p-1.5 text-slate-500 hover:bg-cyan-500/10 hover:text-cyan-600 dark:text-slate-400 dark:hover:text-cyan-300"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditStudent?.(student)}
                            title="Edit Student"
                            className="rounded p-1.5 text-slate-500 hover:bg-amber-500/10 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-300"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteStudent?.(student)}
                            title="Delete Student"
                            className="rounded p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sticky Bulk Action Bar */}
      <AnimatePresence>
        {activeSelectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="sticky bottom-4 z-30 mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/50 bg-white/95 px-4 py-3 shadow-xl backdrop-blur-xl dark:bg-hud-elevated/95"
          >
            <div className="flex items-center gap-2 font-mono text-xs font-semibold text-slate-800 dark:text-slate-100">
              <CheckSquare className="h-4 w-4 text-cyan-500" />
              <span>{activeSelectedIds.length} SELECTED</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleBulkPromoteClick}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-1.5 font-mono text-xs font-semibold text-white transition-colors hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
              >
                <TrendingUp className="h-3.5 w-3.5" />
                <span>Promote Semester</span>
              </button>
              <button
                type="button"
                onClick={handleBulkDeleteClick}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 font-mono text-xs font-semibold text-white transition-colors hover:bg-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Bulk Delete</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-600 hover:bg-slate-100 dark:border-hud-border dark:text-slate-300 dark:hover:bg-hud-bg"
              >
                <X className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
