import React, { useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type { NavRoute } from '../types/study';
import { ModuleIconBadge } from './ModuleIconBadge';
import { RankEmblem } from './RankEmblem';

interface NavGroup {
  heading: string;
  items: Array<{ id: NavRoute; label: string }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'OVERVIEW',
    items: [
      { id: 'dashboard', label: 'Aura Home' },
      { id: 'command-centre', label: 'Command Centre' },
      { id: 'daily-briefing', label: 'Daily Briefing' },
    ],
  },
  {
    heading: 'STUDY',
    items: [
      { id: 'study-space', label: 'My Study Space' },
      { id: 'focus-zone', label: 'Focus Zone' },
      { id: 'exam-centre', label: 'Exam Centre' },
      { id: 'memory-lab', label: 'Memory Lab' },
      { id: 'revision-planner', label: 'Revision Planner' },
      { id: 'doubt-bridge', label: 'Doubt Bridge' },
    ],
  },
  {
    heading: 'PRODUCTIVITY',
    items: [
      { id: 'task-manager', label: 'Task Manager' },
      { id: 'timetable', label: 'Timetable' },
      { id: 'workspace', label: 'My Workspace' },
      { id: 'student-tools', label: 'Student Tools' },
      { id: 'extra-studio', label: 'Productivity Hub' },
    ],
  },
  {
    heading: 'GROWTH',
    items: [
      { id: 'brain-games', label: 'Brain Games' },
      { id: 'achievements', label: 'Trophy Room & Rank' },
      { id: 'aura-world', label: 'Aura World' },
      { id: 'progress-centre', label: 'Progress & Analytics' },
    ],
  },
  {
    heading: 'COMMUNITY',
    items: [
      { id: 'aura-connect', label: 'Aura Connect' },
      { id: 'feedback', label: 'Feedback & Ideas' },
      { id: 'settings', label: 'Settings & Studio' },
    ],
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  mobileOpen,
  onCloseMobile,
  onOpenMobile,
}) => {
  const {
    activeRoute,
    setActiveRoute,
    lifetimeXp,
    rankInfo,
    profile,
    settings,
    updateSettings,
    unreadNotificationCount,
    notificationPermission,
    setCommandPaletteOpen,
    setBrowserAccessOpen,
    triggerExitPrompt,
  } = useStudy();
  const [notifPopover, setNotifPopover] = useState(false);

  const compact = settings.sidebarCompact;

  const handleSelect = (id: NavRoute) => {
    setActiveRoute(id);
    onCloseMobile();
  };

  const toggleCompact = () => {
    void updateSettings({ sidebarCompact: !compact });
  };

  const sidebarContent = (
    <div
      className="flex h-full flex-col justify-between px-3 py-4 select-none"
      style={{
        backgroundColor: 'var(--bg-sidebar)',
        color: 'var(--text-sidebar)',
      }}
    >
      {/* Top Brand Header + Quick Launcher */}
      <div className="min-h-0 flex-1 flex flex-col">
        <div className="mb-3 flex items-center justify-between gap-2 px-1.5">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10"
              style={{ backgroundColor: 'var(--bg-sidebar-active)' }}
            >
              <Sparkles className="h-4.5 w-4.5" style={{ color: 'var(--accent-sage)' }} />
            </div>
            {!compact && (
              <div className="min-w-0">
                <div className="text-sm font-extrabold tracking-tight leading-tight text-white truncate">
                  STUDY WITH AURA
                </div>
                <div
                  className="mt-0.5 text-[10px] font-medium tracking-wider uppercase truncate"
                  style={{ color: 'var(--text-sidebar-muted)' }}
                >
                  Student Universe
                </div>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={toggleCompact}
            className="hidden lg:inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg hover:bg-white/10 transition-colors"
            title={compact ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {compact ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 lg:hidden hover:bg-white/10"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* CTRL+K Search Bar + Access + Leave row */}
        <div className="mb-3 space-y-1.5 px-1">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/12 px-2.5 py-1.5 text-xs transition-colors hover:bg-white/10"
            style={{ backgroundColor: 'rgba(255,255,255,0.06)' }}
            title="Quick Launcher (Ctrl+K)"
          >
            <span className="flex items-center gap-2 truncate opacity-90">
              <Search className="h-3.5 w-3.5 shrink-0" />
              {!compact && <span>Quick Search</span>}
            </span>
            {!compact && (
              <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] opacity-80">
                Ctrl K
              </kbd>
            )}
          </button>

          {!compact && (
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => {
                  setNotifPopover(false);
                  handleSelect('task-manager');
                }}
                className="relative flex items-center justify-center gap-1 rounded-lg bg-white/6 px-2 py-1.5 text-[11px] font-medium hover:bg-white/12 transition-colors"
                title="View Alerts & Reminders"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Alerts</span>
                {unreadNotificationCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-amber-400 px-1 text-[10px] font-bold text-slate-900 tabular-nums">
                    {unreadNotificationCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setBrowserAccessOpen(true)}
                className="flex items-center justify-center gap-1 rounded-lg bg-white/6 px-2 py-1.5 text-[11px] font-medium hover:bg-white/12 transition-colors"
                title="Browser & Chrome Permissions"
              >
                <ShieldCheck
                  className="h-3.5 w-3.5"
                  style={{
                    color: notificationPermission === 'granted' ? '#86EFAC' : '#FCD34D',
                  }}
                />
                <span>Access</span>
              </button>
              <button
                type="button"
                onClick={triggerExitPrompt}
                className="flex items-center justify-center gap-1 rounded-lg bg-white/6 px-2 py-1.5 text-[11px] font-medium hover:bg-white/12 transition-colors"
                title="Pause Session / Leave Prompt"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Leave</span>
              </button>
            </div>
          )}
        </div>

        {/* Organized 5-Section Navigation */}
        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto pr-1 space-y-3">
          {NAV_GROUPS.map((group) => (
            <div key={group.heading}>
              {!compact && (
                <div
                  className="px-2.5 pb-1 text-[10px] font-bold tracking-widest uppercase"
                  style={{ color: 'var(--text-sidebar-muted)' }}
                >
                  {group.heading}
                </div>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = activeRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      title={compact ? item.label : undefined}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-[13px] font-medium transition-colors whitespace-nowrap ${
                        compact ? 'justify-center' : ''
                      }`}
                      style={{
                        backgroundColor: isActive ? 'var(--bg-sidebar-active)' : 'transparent',
                        color: isActive ? '#FFFFFF' : 'var(--text-sidebar)',
                        opacity: isActive ? 1 : 0.88,
                      }}
                    >
                      <ModuleIconBadge route={item.id} size="sm" />
                      {!compact && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Rank & Profile Pill */}
      <div className="mt-3 space-y-2 pt-2.5 border-t border-white/10">
        <button
          type="button"
          onClick={() => handleSelect('achievements')}
          className="w-full rounded-xl p-2.5 text-left transition-colors hover:bg-white/10"
          style={{ backgroundColor: 'rgba(255,255,255,0.06)' }}
        >
          <div className="flex items-center gap-2">
            <RankEmblem tier={rankInfo.tier} size="sm" />
            {!compact && (
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1 text-xs">
                  <span className="font-bold text-white truncate">{rankInfo.fullLabel}</span>
                  <span className="font-mono-tabular text-[11px] font-semibold" style={{ color: 'var(--accent-sage)' }}>
                    {lifetimeXp} XP
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${rankInfo.progressPercent}%`,
                      backgroundColor: 'var(--accent-sage)',
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleSelect('settings')}
          className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-white/10"
        >
          {profile.avatarDataUrl ? (
            <img
              src={profile.avatarDataUrl}
              alt={profile.name}
              className="h-8 w-8 rounded-full object-cover shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
              style={{
                backgroundColor: 'var(--accent-sage)',
                color: '#193D32',
              }}
            >
              {profile.initials || 'SA'}
            </div>
          )}
          {!compact && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-white">{profile.name}</div>
              <div className="truncate text-[10px] opacity-75">
                {profile.auraUid || 'AURA-100001'} · {profile.grade}
              </div>
            </div>
          )}
        </button>
      </div>
      {notifPopover && null}
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <header
        className="sticky top-0 z-30 flex items-center justify-between border-b px-3 py-2.5 lg:hidden no-print"
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          color: 'var(--text-sidebar)',
          borderColor: 'rgba(255,255,255,0.1)',
        }}
      >
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          className="rounded-lg p-1.5 hover:bg-white/10"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="text-xs font-extrabold tracking-wide">STUDY WITH AURA</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label="Quick Search"
            className="rounded-lg p-1.5 hover:bg-white/10"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setBrowserAccessOpen(true)}
            aria-label="Chrome Permissions"
            className="rounded-lg p-1.5 hover:bg-white/10"
          >
            <ShieldCheck className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={triggerExitPrompt}
            aria-label="Leave Prompt"
            className="rounded-lg p-1.5 hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Desktop Permanent Collapsible Sidebar */}
      <aside
        className={`hidden lg:block lg:shrink-0 lg:sticky lg:top-0 lg:h-screen transition-all duration-200 no-print ${
          compact ? 'lg:w-[76px]' : 'lg:w-64'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw]">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
