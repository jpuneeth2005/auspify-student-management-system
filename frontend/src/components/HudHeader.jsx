import { Download, Loader2, Moon, Plus, Sun, Terminal, Wifi, WifiOff } from 'lucide-react';

export default function HudHeader({
  theme = 'dark',
  onToggleTheme,
  backendStatus = 'waking',
  onExportCsv,
  onAddStudent,
  totalStudents = 0,
}) {
  const statusConfig = {
    online: {
      label: 'ENGINE ONLINE',
      pillClass:
        'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300',
      dotClass: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]',
      Icon: Wifi,
    },
    waking: {
      label: 'Waking Backend Engine...',
      pillClass:
        'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-300',
      dotClass: 'bg-amber-400 animate-pulse',
      Icon: Loader2,
      spin: true,
    },
    offline: {
      label: 'Waking Backend Engine...',
      pillClass:
        'border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:border-cyan-400/35 dark:bg-cyan-500/15 dark:text-cyan-300',
      dotClass: 'bg-cyan-400 animate-pulse',
      Icon: WifiOff,
    },
  };

  const currentStatus = statusConfig[backendStatus] || statusConfig.waking;
  const StatusIcon = currentStatus.Icon;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl transition-colors duration-300 dark:border-hud-border/90 dark:bg-hud-bg/85">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand & Title */}
        <div className="flex items-center gap-3">
          <div className="hud-chamfer-btn flex h-10 w-10 items-center justify-center border border-cyan-500/40 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
            <Terminal className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-mono text-sm font-bold tracking-widest text-slate-900 dark:text-slate-100 sm:text-base">
                AUSPIFY // SMS COMMAND
              </h1>
              <span className="hidden rounded border border-slate-300/80 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600 dark:border-hud-border dark:bg-hud-elevated dark:text-slate-400 md:inline-block">
                {totalStudents} RECORDS
              </span>
            </div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
              Academic Telemetry &amp; Student Registry
            </p>
          </div>
        </div>

        {/* Status Pill & Actions */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] font-medium tracking-wide transition-all ${currentStatus.pillClass}`}
            title={
              backendStatus === 'online'
                ? 'Connected to live Express + MongoDB backend'
                : 'Using interactive fallback dataset while backend wakes'
            }
          >
            <span className={`h-2 w-2 rounded-full ${currentStatus.dotClass}`} />
            <StatusIcon className={`h-3.5 w-3.5 ${currentStatus.spin ? 'animate-spin' : ''}`} />
            <span>{currentStatus.label}</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:border-cyan-500/50 hover:text-cyan-600 dark:border-hud-border dark:bg-hud-surface dark:text-slate-300 dark:hover:border-cyan-400/50 dark:hover:text-cyan-300"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs font-medium text-slate-700 transition-colors hover:border-cyan-500/50 hover:text-cyan-600 dark:border-hud-border dark:bg-hud-surface dark:text-slate-200 dark:hover:border-cyan-400/50 dark:hover:text-cyan-300"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onAddStudent}
            className="hud-chamfer-btn inline-flex h-9 items-center gap-1.5 bg-cyan-600 px-3.5 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-sm transition-all hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
          >
            <Plus className="h-4 w-4" />
            <span>Add Student</span>
          </button>
        </div>
      </div>
    </header>
  );
}
