import React from 'react';
import { Brain, GitBranch, Layers, MoveHorizontal, Rocket, Sprout } from 'lucide-react';

export const PLAN_ICONS: Record<string, React.ElementType> = {
  sprout: Sprout, layers: Layers, 'move-horizontal': MoveHorizontal, 'git-branch': GitBranch, brain: Brain, rocket: Rocket,
};

export const PLAN_COLORS: Record<string, { chip: string; ring: string }> = {
  gold: { chip: 'bg-gold-400/15 text-gold-700 dark:text-gold-300', ring: '#F5C518' },
  emerald: { chip: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300', ring: '#10b981' },
  sky: { chip: 'bg-sky-500/15 text-sky-700 dark:text-sky-300', ring: '#0ea5e9' },
  violet: { chip: 'bg-violet-500/15 text-violet-700 dark:text-violet-300', ring: '#8b5cf6' },
  orange: { chip: 'bg-orange-500/15 text-orange-700 dark:text-orange-300', ring: '#f97316' },
  rose: { chip: 'bg-rose-500/15 text-rose-700 dark:text-rose-300', ring: '#f43f5e' },
};

export interface PlanSummary {
  slug: string; title: string; tagline: string; description: string; level: string; icon: string; color: string;
  estimatedDays: number; problemCount: number; difficultyMix: { Easy: number; Medium: number; Hard: number };
  solvedCount?: number; enrolled?: boolean; daily?: boolean;
}
