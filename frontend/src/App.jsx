import { useCallback, useEffect, useRef, useState } from 'react';
import AnalyticsDeck from './components/AnalyticsDeck';
import HudHeader from './components/HudHeader';
import StudentDrawer from './components/StudentDrawer';
import StudentFormModal from './components/StudentFormModal';
import StudentRoster, { exportFilteredRosterToCsv } from './components/StudentRoster';
import TelemetryKpis from './components/TelemetryKpis';
import ToastStack from './components/Toast';
import {
  computeFallbackStats,
  FALLBACK_STATS,
  FALLBACK_STUDENTS,
} from './data/fallbackStudents';
import {
  bulkDeleteStudents,
  bulkPromoteStudents,
  createStudent,
  deleteStudent,
  getStats,
  getStudents,
  updateStudent,
} from './services/api';

const THEME_STORAGE_KEY = 'sms_theme';

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [backendStatus, setBackendStatus] = useState('waking');
  const [students, setStudents] = useState(FALLBACK_STUDENTS);
  const [stats, setStats] = useState(FALLBACK_STATS);

  const [drawerStudent, setDrawerStudent] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  const [toasts, setToasts] = useState([]);
  const toastTimersRef = useRef(new Map());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    ({ type = 'info', title, message, duration = 4000, onUndo }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, message, duration, onUndo }]);
      const timer = setTimeout(() => {
        dismissToast(id);
      }, duration);
      toastTimersRef.current.set(id, timer);
      return id;
    },
    [dismissToast]
  );

  const refreshFromBackend = useCallback(async () => {
    try {
      const [studentsRes, statsRes] = await Promise.all([
        getStudents({ limit: 100 }),
        getStats(),
      ]);

      if (Array.isArray(studentsRes?.students)) {
        setStudents(studentsRes.students);
      }
      if (statsRes && typeof statsRes.totalStudents === 'number') {
        setStats(statsRes);
      }
      setBackendStatus('online');
      return true;
    } catch {
      setBackendStatus('offline');
      return false;
    }
  }, []);

  useEffect(() => {
    refreshFromBackend();
  }, [refreshFromBackend]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleOpenAddModal = () => {
    setEditingStudent(null);
    setIsFormOpen(true);
  };

  const handleOpenEditModal = (student) => {
    setEditingStudent(student);
    setIsFormOpen(true);
  };

  const handleViewStudent = (student) => {
    setDrawerStudent(student);
    setIsDrawerOpen(true);
  };

  const handleSaveStudent = async (payload, targetStudent) => {
    const isEdit = Boolean(targetStudent?._id);

    if (backendStatus === 'online') {
      if (isEdit) {
        const updated = await updateStudent(targetStudent._id, payload);
        await refreshFromBackend();
        if (drawerStudent?._id === targetStudent._id) {
          setDrawerStudent(updated);
        }
        pushToast({
          type: 'success',
          title: 'Record Updated',
          message: `${updated.fullName} (${updated.usn}) has been updated.`,
        });
      } else {
        const created = await createStudent(payload);
        await refreshFromBackend();
        pushToast({
          type: 'success',
          title: 'Student Registered',
          message: `${created.fullName} (${created.usn}) added to registry.`,
        });
      }
      return;
    }

    // Fallback offline/cold-start mode
    if (isEdit) {
      const updated = {
        ...targetStudent,
        ...payload,
        updatedAt: new Date().toISOString(),
        auditLog: [
          ...(targetStudent.auditLog || []),
          {
            action: 'UPDATED',
            details: 'Updated in local showroom session',
            timestamp: new Date().toISOString(),
          },
        ],
      };
      const next = students.map((s) => (s._id === targetStudent._id ? updated : s));
      setStudents(next);
      setStats(computeFallbackStats(next));
      if (drawerStudent?._id === targetStudent._id) {
        setDrawerStudent(updated);
      }
      pushToast({
        type: 'success',
        title: 'Record Updated',
        message: `${updated.fullName} updated locally.`,
      });
    } else {
      const created = {
        _id: `local-${Date.now()}`,
        ...payload,
        sgpaHistory: [{ semester: payload.semester, sgpa: payload.cgpa }],
        auditLog: [
          {
            action: 'CREATED',
            details: `Student profile created for ${payload.fullName} (${payload.usn})`,
            timestamp: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const next = [created, ...students];
      setStudents(next);
      setStats(computeFallbackStats(next));
      pushToast({
        type: 'success',
        title: 'Student Registered',
        message: `${created.fullName} added locally.`,
      });
    }
  };

  const handleRestoreDeletedStudent = async (deletedSnapshot, toastId) => {
    dismissToast(toastId);

    if (backendStatus === 'online') {
      try {
        const restorePayload = {
          usn: deletedSnapshot.usn,
          fullName: deletedSnapshot.fullName,
          email: deletedSnapshot.email,
          phone: deletedSnapshot.phone,
          branch: deletedSnapshot.branch,
          semester: deletedSnapshot.semester,
          cgpa: deletedSnapshot.cgpa,
          attendance: deletedSnapshot.attendance,
          status: deletedSnapshot.status,
          feeStatus: deletedSnapshot.feeStatus,
          skills: deletedSnapshot.skills || [],
          sgpaHistory: deletedSnapshot.sgpaHistory || [],
        };
        await createStudent(restorePayload);
        await refreshFromBackend();
        pushToast({
          type: 'info',
          title: 'Record Restored',
          message: `${deletedSnapshot.fullName} (${deletedSnapshot.usn}) was restored.`,
        });
        return;
      } catch {
        pushToast({
          type: 'error',
          title: 'Restore Failed',
          message: `Could not restore ${deletedSnapshot.fullName}.`,
        });
        return;
      }
    }

    setStudents((prev) => {
      const next = [deletedSnapshot, ...prev];
      setStats(computeFallbackStats(next));
      return next;
    });
    pushToast({
      type: 'info',
      title: 'Record Restored',
      message: `${deletedSnapshot.fullName} restored locally.`,
    });
  };

  const handleDeleteStudent = async (student) => {
    const snapshot = { ...student };

    if (drawerStudent?._id === student._id) {
      setIsDrawerOpen(false);
      setDrawerStudent(null);
    }

    if (backendStatus === 'online') {
      try {
        await deleteStudent(student._id);
        await refreshFromBackend();
        pushToast({
          type: 'warning',
          title: 'Student Deleted',
          message: `${student.fullName} (${student.usn}) removed.`,
          duration: 5000,
          onUndo: (toastId) => handleRestoreDeletedStudent(snapshot, toastId),
        });
        return;
      } catch (err) {
        pushToast({
          type: 'error',
          title: 'Delete Failed',
          message: err?.response?.data?.message || 'Unable to delete student record.',
        });
        return;
      }
    }

    const next = students.filter((s) => s._id !== student._id);
    setStudents(next);
    setStats(computeFallbackStats(next));
    pushToast({
      type: 'warning',
      title: 'Student Deleted',
      message: `${student.fullName} removed locally.`,
      duration: 5000,
      onUndo: (toastId) => handleRestoreDeletedStudent(snapshot, toastId),
    });
  };

  const handleBulkPromote = async (ids) => {
    if (backendStatus === 'online') {
      try {
        const res = await bulkPromoteStudents(ids);
        await refreshFromBackend();
        pushToast({
          type: 'success',
          title: 'Bulk Promotion Complete',
          message: res?.message || `Promoted ${ids.length} student(s).`,
        });
        return;
      } catch (err) {
        pushToast({
          type: 'error',
          title: 'Promotion Failed',
          message: err?.response?.data?.message || 'Bulk promotion failed.',
        });
        return;
      }
    }

    const idSet = new Set(ids);
    let promoted = 0;
    const next = students.map((s) => {
      if (idSet.has(s._id) && s.semester < 8) {
        promoted += 1;
        return { ...s, semester: s.semester + 1 };
      }
      return s;
    });
    setStudents(next);
    setStats(computeFallbackStats(next));
    pushToast({
      type: 'success',
      title: 'Bulk Promotion Complete',
      message: `Promoted ${promoted} student(s) locally.`,
    });
  };

  const handleBulkDelete = async (ids) => {
    if (backendStatus === 'online') {
      try {
        const res = await bulkDeleteStudents(ids);
        await refreshFromBackend();
        pushToast({
          type: 'warning',
          title: 'Bulk Delete Complete',
          message: res?.message || `Deleted ${ids.length} student(s).`,
        });
        return;
      } catch (err) {
        pushToast({
          type: 'error',
          title: 'Bulk Delete Failed',
          message: err?.response?.data?.message || 'Bulk delete failed.',
        });
        return;
      }
    }

    const idSet = new Set(ids);
    const next = students.filter((s) => !idSet.has(s._id));
    setStudents(next);
    setStats(computeFallbackStats(next));
    pushToast({
      type: 'warning',
      title: 'Bulk Delete Complete',
      message: `Deleted ${ids.length} student(s) locally.`,
    });
  };

  return (
    <div className="hud-grid-bg min-h-screen">
      <HudHeader
        theme={theme}
        onToggleTheme={handleToggleTheme}
        backendStatus={backendStatus}
        onExportCsv={() => exportFilteredRosterToCsv(students, 'sms-all-students')}
        onAddStudent={handleOpenAddModal}
        totalStudents={stats.totalStudents}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <TelemetryKpis stats={stats} students={students} />
        <AnalyticsDeck stats={stats} theme={theme} />
        <StudentRoster
          students={students}
          onViewStudent={handleViewStudent}
          onEditStudent={handleOpenEditModal}
          onDeleteStudent={handleDeleteStudent}
          onBulkPromote={handleBulkPromote}
          onBulkDelete={handleBulkDelete}
        />
      </main>

      <StudentDrawer
        student={drawerStudent}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onEdit={(student) => {
          setIsDrawerOpen(false);
          handleOpenEditModal(student);
        }}
        onDelete={handleDeleteStudent}
      />

      <StudentFormModal
        isOpen={isFormOpen}
        initialStudent={editingStudent}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleSaveStudent}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
