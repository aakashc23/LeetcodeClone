import React from 'react';
import { MessageSquare, AtSign, ThumbsUp, UserPlus, Trophy, ShieldCheck, Megaphone } from 'lucide-react';
import type { NotificationItem } from './notificationStore';

export const TYPE_META: Record<
  NotificationItem['type'],
  { icon: React.ComponentType<{ className?: string }>; label: string; tone: string }
> = {
  comment: { icon: MessageSquare, label: 'Comment', tone: 'bg-sky-500/15 text-sky-600 dark:text-sky-300' },
  mention: { icon: AtSign, label: 'Mention', tone: 'bg-violet-500/15 text-violet-600 dark:text-violet-300' },
  upvote: { icon: ThumbsUp, label: 'Upvote', tone: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' },
  follow: { icon: UserPlus, label: 'Follow', tone: 'bg-gold-400/20 text-gold-700 dark:text-gold-300' },
  contest: { icon: Trophy, label: 'Contest', tone: 'bg-orange-500/15 text-orange-600 dark:text-orange-300' },
  report_resolved: { icon: ShieldCheck, label: 'Report', tone: 'bg-teal-500/15 text-teal-600 dark:text-teal-300' },
  system: { icon: Megaphone, label: 'Update', tone: 'bg-gray-500/15 text-gray-600 dark:text-gray-300' },
};

export const TypeIcon: React.FC<{ type: NotificationItem['type']; className?: string }> = ({ type, className = '' }) => {
  const m = TYPE_META[type] || TYPE_META.system;
  const Icon = m.icon;
  return (
    <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${m.tone} ${className}`} aria-hidden="true">
      <Icon className="h-4 w-4" />
    </span>
  );
};
