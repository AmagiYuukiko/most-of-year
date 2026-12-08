'use client';

import {
  BookOpen,
  Film,
  Gamepad2,
  Headphones,
  MapPin,
  Mic2,
  Music,
  Quote,
  ShoppingBag,
  Sparkles,
  Star,
  Tv,
  User,
  Utensils,
  type LucideProps,
} from 'lucide-react';
import type { ComponentType } from 'react';

const ICON_MAP: Record<string, ComponentType<LucideProps>> = {
  Music,
  Mic2,
  Tv,
  Film,
  BookOpen,
  Gamepad2,
  Headphones,
  MapPin,
  Utensils,
  ShoppingBag,
  User,
  Sparkles,
  Quote,
  Star,
};

export function EntityIcon({
  name,
  className = 'w-4 h-4',
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICON_MAP[name] ?? Star;
  return <Icon className={className} />;
}
