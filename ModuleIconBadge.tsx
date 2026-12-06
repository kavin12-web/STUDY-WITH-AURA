import React from 'react';
import {
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  Brain,
  CalendarClock,
  CalendarDays,
  CheckSquare,
  Clock,
  Command,
  Compass,
  FileText,
  Gamepad2,
  Globe2,
  GraduationCap,
  Home,
  LayoutGrid,
  MessageSquareHeart,
  MessageSquareQuote,
  Settings,
  Sun,
  Users,
  Wrench,
} from 'lucide-react';
import type { NavRoute } from '../types/study';

const ROUTE_STYLE_MAP: Record<
  NavRoute,
  {
    icon: React.ComponentType<{ className?: string }>;
    bg: string;
    fg: string;
  }
> = {
  dashboard: { icon: Home, bg: '#E6EFE7', fg: '#193D32' },
  'command-centre': { icon: Command, bg: '#E4EEF7', fg: '#2C5985' },
  'daily-briefing': { icon: Sun, bg: '#F7ECD4', fg: '#9A6B1A' },
  'study-space': { icon: FileText, bg: '#DFEEF2', fg: '#1F5D6B' },
  'focus-zone': { icon: Clock, bg: '#E4F0E8', fg: '#2E6B47' },
  'exam-centre': { icon: GraduationCap, bg: '#F6E4DF', fg: '#A34A34' },
  'memory-lab': { icon: Brain, bg: '#EAE5F3', fg: '#5B468A' },
  timetable: { icon: CalendarDays, bg: '#E5EFE9', fg: '#28563F' },
  'revision-planner': { icon: CalendarClock, bg: '#E9EEF6', fg: '#395A8A' },
  'task-manager': { icon: CheckSquare, bg: '#F5ECDC', fg: '#8B651D' },
  'student-tools': { icon: Wrench, bg: '#EBECE6', fg: '#49544D' },
  workspace: { icon: LayoutGrid, bg: '#E5EFE2', fg: '#275849' },
  'extra-studio': { icon: BookOpen, bg: '#F2E7E0', fg: '#82503D' },
  'brain-games': { icon: Gamepad2, bg: '#E7E9F7', fg: '#454C96' },
  achievements: { icon: Award, bg: '#F7EBD5', fg: '#9D6A1A' },
  'aura-world': { icon: Compass, bg: '#E1F0EB', fg: '#1E6150' },
  'progress-centre': { icon: BarChart3, bg: '#E4EEF5', fg: '#2B5B7B' },
  'aura-connect': { icon: Users, bg: '#EAE9F6', fg: '#4E478C' },
  feedback: { icon: MessageSquareHeart, bg: '#F7E5EB', fg: '#963A5D' },
  'doubt-bridge': { icon: MessageSquareQuote, bg: '#E7F0EB', fg: '#2B5E48' },
  settings: { icon: Settings, bg: '#ECEAE3', fg: '#4B524A' },
};

interface ModuleIconBadgeProps {
  route: NavRoute;
  size?: 'sm' | 'md' | 'lg';
}

export const ModuleIconBadge: React.FC<ModuleIconBadgeProps> = ({ route, size = 'md' }) => {
  const meta = ROUTE_STYLE_MAP[route] ?? { icon: BookMarked, bg: '#E6EFE7', fg: '#193D32' };
  const Icon = meta.icon;
  const dims =
    size === 'sm'
      ? 'h-6 w-6 rounded-lg'
      : size === 'lg'
        ? 'h-11 w-11 rounded-2xl'
        : 'h-8 w-8 rounded-xl';
  const iconDims =
    size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${dims}`}
      style={{ backgroundColor: meta.bg, color: meta.fg }}
      aria-hidden="true"
    >
      <Icon className={iconDims} />
    </span>
  );
};

export const AuraWorldBadgeIcon = Globe2;
