import type { LucideIcon } from 'lucide-react';
import {
  ImageIcon,
  LayoutDashboard,
  Library,
  Server,
  Settings,
  Share2,
  Video,
} from 'lucide-react';

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  adminOnly?: boolean;
};

export type NavGroup = {
  id: string;
  label: string;
  items: NavItem[];
};

/** Product nav: Pictures (Bobo) + Short Videos only. */
export const navGroups: NavGroup[] = [
  {
    id: 'pictures',
    label: 'Pictures',
    items: [
      { to: '/pictures', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/pictures/library', label: 'Library', icon: Library },
      { to: '/pictures/settings', label: 'Settings', icon: Settings },
    ],
  },
  {
    id: 'videos',
    label: 'Short Videos',
    items: [
      { to: '/videos', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/videos/library', label: 'Library', icon: Library },
      { to: '/videos/settings', label: 'Settings', icon: Settings },
    ],
  },
  {
    id: 'shared',
    label: 'Shared',
    items: [
      { to: '/channels', label: 'Channels', icon: Share2 },
      { to: '/media', label: 'All media', icon: ImageIcon },
      { to: '/settings', label: 'Account', icon: Settings },
      { to: '/system', label: 'System Ops', icon: Server, adminOnly: true },
    ],
  },
];

export const routeTitles: Record<string, string> = {
  '/': 'Pictures',
  '/pictures': 'Pictures',
  '/pictures/library': 'Pictures library',
  '/pictures/settings': 'Pictures settings',
  '/videos': 'Short Videos',
  '/videos/library': 'Short Videos library',
  '/videos/settings': 'Short Videos settings',
  '/media': 'All media',
  '/channels': 'Channels',
  '/settings': 'Account',
  '/system': 'System Ops',
};

export function resolvePageTitle(pathname: string): string {
  if (routeTitles[pathname]) return routeTitles[pathname];
  if (pathname.startsWith('/stories/')) return 'Short Video';
  if (pathname.startsWith('/pictures')) return 'Pictures';
  if (pathname.startsWith('/videos')) return 'Short Videos';
  const match = Object.keys(routeTitles)
    .filter((key) => key !== '/' && pathname.startsWith(key))
    .sort((a, b) => b.length - a.length)[0];
  return match ? routeTitles[match] : 'Studio';
}
