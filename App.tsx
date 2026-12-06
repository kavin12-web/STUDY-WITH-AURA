import React, { Suspense, lazy, useState } from 'react';
import { ShieldCheck, Sparkles, X } from 'lucide-react';
import { AuraToolbox } from './components/AuraToolbox';
import { BrowserAccessModal } from './components/BrowserAccessModal';
import { CommandPalette } from './components/CommandPalette';
import { ConfirmDialog } from './components/ConfirmDialog';
import { GlobalFooter } from './components/GlobalFooter';
import { LeaveGuardModal } from './components/LeaveGuardModal';
import { Sidebar } from './components/Sidebar';
import { ToastStack } from './components/ToastStack';
import { StudyProvider, useStudy } from './context/StudyContext';
import { loadLightweightPrefs, saveLightweightPrefs } from './db/indexedDb';
import { DashboardModule } from './modules/DashboardModule';

const CommandCentreModule = lazy(() =>
  import('./modules/CommandCentreModule').then((m) => ({ default: m.CommandCentreModule }))
);
const DailyBriefingModule = lazy(() =>
  import('./modules/DailyBriefingModule').then((m) => ({ default: m.DailyBriefingModule }))
);
const StudySpaceModule = lazy(() =>
  import('./modules/StudySpaceModule').then((m) => ({ default: m.StudySpaceModule }))
);
const FocusZoneModule = lazy(() =>
  import('./modules/FocusZoneModule').then((m) => ({ default: m.FocusZoneModule }))
);
const ExamCentreModule = lazy(() =>
  import('./modules/ExamCentreModule').then((m) => ({ default: m.ExamCentreModule }))
);
const MemoryLabModule = lazy(() =>
  import('./modules/MemoryLabModule').then((m) => ({ default: m.MemoryLabModule }))
);
const RevisionPlannerModule = lazy(() =>
  import('./modules/RevisionPlannerModule').then((m) => ({ default: m.RevisionPlannerModule }))
);
const TaskManagerModule = lazy(() =>
  import('./modules/TaskManagerModule').then((m) => ({ default: m.TaskManagerModule }))
);
const TimetableModule = lazy(() =>
  import('./modules/TimetableModule').then((m) => ({ default: m.TimetableModule }))
);
const StudentToolsModule = lazy(() =>
  import('./modules/StudentToolsModule').then((m) => ({ default: m.StudentToolsModule }))
);
const ProgressCentreModule = lazy(() =>
  import('./modules/ProgressCentreModule').then((m) => ({ default: m.ProgressCentreModule }))
);
const WorkspaceModule = lazy(() =>
  import('./modules/WorkspaceModule').then((m) => ({ default: m.WorkspaceModule }))
);
const BrainGamesModule = lazy(() =>
  import('./modules/BrainGamesModule').then((m) => ({ default: m.BrainGamesModule }))
);
const AchievementsModule = lazy(() =>
  import('./modules/AchievementsModule').then((m) => ({ default: m.AchievementsModule }))
);
const AuraWorldModule = lazy(() =>
  import('./modules/AuraWorldModule').then((m) => ({ default: m.AuraWorldModule }))
);
const AuraConnectModule = lazy(() =>
  import('./modules/AuraConnectModule').then((m) => ({ default: m.AuraConnectModule }))
);
const FeedbackModule = lazy(() =>
  import('./modules/FeedbackModule').then((m) => ({ default: m.FeedbackModule }))
);
const DoubtBridgeModule = lazy(() =>
  import('./modules/DoubtBridgeModule').then((m) => ({ default: m.DoubtBridgeModule }))
);
const ExtraStudioModule = lazy(() =>
  import('./modules/ExtraStudioModule').then((m) => ({ default: m.ExtraStudioModule }))
);
const SettingsModule = lazy(() =>
  import('./modules/SettingsModule').then((m) => ({ default: m.SettingsModule }))
);

const AppShell: React.FC = () => {
  const {
    activeRoute,
    loading,
    dbError,
    notificationPermission,
    requestBrowserNotifications,
    requestStoragePersistence,
    setBrowserAccessOpen,
    recentLevelUpLabel,
    dismissLevelUpBanner,
  } = useStudy();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(() =>
    Boolean(loadLightweightPrefs().browserAccessPromptDismissed)
  );

  const dismissBanner = () => {
    setBannerDismissed(true);
    saveLightweightPrefs({ browserAccessPromptDismissed: true });
  };

  const acceptChromeFeatures = async () => {
    await requestStoragePersistence();
    await requestBrowserNotifications();
    dismissBanner();
  };

  const renderActivePage = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardModule />;
      case 'command-centre':
        return <CommandCentreModule />;
      case 'daily-briefing':
        return <DailyBriefingModule />;
      case 'study-space':
        return <StudySpaceModule />;
      case 'focus-zone':
        return <FocusZoneModule />;
      case 'exam-centre':
        return <ExamCentreModule />;
      case 'memory-lab':
        return <MemoryLabModule />;
      case 'revision-planner':
        return <RevisionPlannerModule />;
      case 'task-manager':
        return <TaskManagerModule />;
      case 'timetable':
        return <TimetableModule />;
      case 'student-tools':
        return <StudentToolsModule />;
      case 'progress-centre':
        return <ProgressCentreModule />;
      case 'workspace':
        return <WorkspaceModule />;
      case 'brain-games':
        return <BrainGamesModule />;
      case 'achievements':
        return <AchievementsModule />;
      case 'aura-world':
        return <AuraWorldModule />;
      case 'aura-connect':
        return <AuraConnectModule />;
      case 'feedback':
        return <FeedbackModule />;
      case 'doubt-bridge':
        return <DoubtBridgeModule />;
      case 'extra-studio':
        return <ExtraStudioModule />;
      case 'settings':
        return <SettingsModule />;
      default:
        return <DashboardModule />;
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col lg:flex-row transition-colors"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <Sidebar
        mobileOpen={mobileOpen}
        onOpenMobile={() => setMobileOpen(true)}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <main className="flex-1 min-w-0 flex flex-col">
        <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {/* Rank Promotion Highlight Banner */}
          {recentLevelUpLabel && (
            <div
              className="mb-4 flex items-center justify-between rounded-2xl border px-4 py-3 text-xs font-bold shadow-sm no-print"
              style={{
                backgroundColor: 'var(--accent-yellow)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-700" />
                {recentLevelUpLabel}
              </span>
              <button
                type="button"
                onClick={dismissLevelUpBanner}
                className="rounded-lg p-1 hover:bg-black/5"
                aria-label="Dismiss promotion notice"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Chrome Feature Access Strip (Shown after loading if permissions aren't granted & not dismissed) */}
          {!loading && !dbError && !bannerDismissed && notificationPermission !== 'granted' && (
            <div
              className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs no-print"
              style={{
                backgroundColor: 'var(--bg-card-ivory)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                <span>
                  Chrome Access Ready (100% Free Local): Enable reminders, timer chime audio, and persistent IndexedDB storage.
                </span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void acceptChromeFeatures()}
                  className="rounded-xl px-3 py-1.5 font-bold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Accept Features
                </button>
                <button
                  type="button"
                  onClick={() => setBrowserAccessOpen(true)}
                  className="rounded-xl border px-2.5 py-1.5 font-semibold hover:bg-black/5"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Help
                </button>
                <button
                  type="button"
                  onClick={dismissBanner}
                  className="rounded-lg p-1 opacity-60 hover:opacity-100"
                  aria-label="Dismiss browser access helper"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="mx-auto max-w-md space-y-4 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
                <Sparkles className="h-6 w-6 animate-pulse" style={{ color: 'var(--accent-primary)' }} />
              </div>
              <h2 className="text-lg font-extrabold tracking-tight">Loading STUDY WITH AURA</h2>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Initializing your 100% free local IndexedDB workspace and checking Chrome browser permissions...
              </p>
              <button
                type="button"
                onClick={() => void acceptChromeFeatures()}
                className="rounded-xl px-4 py-2 text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Enable Chrome Notifications & Sound
              </button>
            </div>
          ) : dbError ? (
            <div className="rounded-2xl border border-red-300 bg-red-50 p-6 text-sm text-red-800">
              <h2 className="font-bold">Local Database Error</h2>
              <p className="mt-1">{dbError}</p>
            </div>
          ) : (
            <Suspense
              fallback={
                <div className="py-12 text-center text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Opening module...
                </div>
              }
            >
              {renderActivePage()}
            </Suspense>
          )}
        </div>

        <div className="mx-auto w-full max-w-7xl px-4 pb-24 sm:px-6 lg:px-8 lg:pb-20">
          <GlobalFooter />
        </div>
      </main>

      <AuraToolbox />
      <CommandPalette />
      <LeaveGuardModal />
      <BrowserAccessModal />
      <ToastStack />
      <ConfirmDialog />
    </div>
  );
};

export default function App() {
  return (
    <StudyProvider>
      <AppShell />
    </StudyProvider>
  );
}
