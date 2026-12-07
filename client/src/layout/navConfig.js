import {
  BellIcon, GridIcon, HeartIcon, IdCardIcon, LayersIcon, MessageIcon, SettingsIcon, ShieldCheckIcon, ShoppingBagIcon,
} from '../components/icons';

// `match` lists path prefixes that keep the item highlighted for nested routes
// (e.g. /listings/:id highlights Marketplace, /sell and /listings/:id/edit highlight My Listings).
export const NAV_GROUPS = [
  {
    label: 'Main',
    items: [
      { to: '/dashboard', label: 'Dashboard', Icon: GridIcon, match: ['/dashboard'] },
      { to: '/marketplace', label: 'Marketplace', Icon: ShoppingBagIcon, match: ['/marketplace', '/search', '/listings', '/users'] },
      { to: '/my-listings', label: 'My Listings', Icon: LayersIcon, match: ['/my-listings', '/sell'] },
      { to: '/favorites', label: 'Favorites', Icon: HeartIcon, match: ['/favorites'] },
    ],
  },
  {
    label: 'Activity',
    items: [
      { to: '/messages', label: 'Messages', Icon: MessageIcon, badge: 'messages', match: ['/messages'] },
      { to: '/notifications', label: 'Notifications', Icon: BellIcon, badge: 'notifications', match: ['/notifications', '/reports'] },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/profile', label: 'Profile', Icon: IdCardIcon, match: ['/profile'] },
      { to: '/settings', label: 'Settings', Icon: SettingsIcon, match: ['/settings'] },
      { to: '/safety-center', label: 'Safety', Icon: ShieldCheckIcon, match: ['/safety-center'] },
    ],
  },
];

const hasPrefix = (pathname, prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`);

export function isNavActive(item, pathname) {
  // /listings/:id/edit belongs to "My Listings", every other /listings/* to Marketplace.
  const editing = /^\/listings\/[^/]+\/edit\/?$/.test(pathname);
  if (item.to === '/my-listings' && editing) return true;
  if (item.to === '/marketplace' && editing) return false;
  return item.match.some((prefix) => hasPrefix(pathname, prefix));
}

const TITLES = [
  ['/dashboard', 'Dashboard'], ['/marketplace', 'Marketplace'], ['/search', 'Search'], ['/my-listings', 'My listings'],
  ['/sell', 'Sell an item'], ['/favorites', 'Favorites'], ['/messages', 'Messages'], ['/notifications', 'Notifications'],
  ['/profile/verification', 'ID verification'], ['/profile', 'Profile'], ['/settings', 'Settings'], ['/safety-center', 'Safety'],
  ['/reports', 'Reports'], ['/users', 'Student profile'],
];

export function titleFor(pathname) {
  if (/^\/listings\/[^/]+\/edit/.test(pathname)) return 'Edit listing';
  if (/^\/listings\/[^/]+\/report/.test(pathname)) return 'Report';
  if (pathname.startsWith('/listings')) return 'Listing';
  const hit = TITLES.find(([prefix]) => hasPrefix(pathname, prefix));
  return hit ? hit[1] : '';
}
