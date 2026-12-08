import { useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useDashboardData } from '../../context/DashboardContext';
import DashboardSkeleton from '../../components/dashboard/DashboardSkeleton';
import WelcomeHero from '../../components/dashboard/WelcomeHero';
import StatCards from '../../components/dashboard/StatCards';
import VerificationBanner from '../../components/dashboard/VerificationBanner';
import QuickCategories from '../../components/dashboard/QuickCategories';
import FeaturedListings from '../../components/dashboard/FeaturedListings';
import ProfileCompletionCard from '../../components/dashboard/ProfileCompletionCard';
import RecentActivity from '../../components/dashboard/RecentActivity';
import SavedItems from '../../components/dashboard/SavedItems';
import CampusStats from '../../components/dashboard/CampusStats';
import TrendingCampus from '../../components/dashboard/TrendingCampus';
import SellBanner, { CampusPeople } from '../../components/dashboard/SellBanner';
import { AlertTriangleIcon } from '../../components/icons';
import '../../components/dashboard/dashboard.css';

/*
  Layout intent
  -------------
  Row 1  hero + snapshot        the "who / what / next" answer above the fold
  Row 2  four metric cards      what needs attention, scannable in one look
  Row 3  verification banner    only when action is actually required
  Row 4  main (2fr) | rail      browsing content first, personal state second
         ├ categories           └ campus, activity, saved, trending
         └ featured listings

  Everything is a `.cc-db-panel` so the page reads as one system rather than a
  pile of differently-shaped cards.
*/
export default function Dashboard() {
  const { data, loading, error, refresh } = useDashboardData();
  const { user } = useAuth();

  // A favourite change can affect Featured, Saved and the counters - resync.
  const handleFavoriteChanged = useCallback(() => {
    refresh().catch(() => {});
  }, [refresh]);

  if (loading && !data) return <DashboardSkeleton />;

  if (error && !data) {
    return (
      <div className="cc-db-error" role="alert">
        <AlertTriangleIcon width={28} height={28} aria-hidden="true" />
        <p>Unable to load your dashboard.</p>
        <button type="button" className="cc-ui-btn" onClick={() => refresh().catch(() => {})}>
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const shownUser = data.user || user || {};
  const notifications = data.unread_notifications ?? 0;

  return (
    <div className="cc-db">
      <WelcomeHero user={shownUser} campusStats={data.campus_stats} myStats={data.my_stats} />

      <StatCards
        myStats={data.my_stats}
        saved={data.saved_items_total ?? 0}
        messages={data.unread_messages ?? 0}
        notifications={notifications}
      />

      <VerificationBanner status={shownUser.verification_status} isVerified={shownUser.is_verified} />

      <SellBanner />

      <div className="cc-db-cols">
        <div className="cc-db-col">
          <QuickCategories categories={data.categories} />
          <FeaturedListings
            listings={data.featured_listings}
            onFavoriteChanged={handleFavoriteChanged}
          />
        </div>

        <aside className="cc-db-rail" aria-label="Your campus">
          <CampusStats
            stats={data.campus_stats}
            categories={data.categories}
            trending={data.trending}
          />
          <CampusPeople listings={data.featured_listings} />
          <ProfileCompletionCard completion={data.profile_completion} />
          <RecentActivity activity={data.recent_activity} />
          <SavedItems
            items={data.saved_items}
            total={data.saved_items_total}
            onChanged={handleFavoriteChanged}
          />
          <TrendingCampus trending={data.trending} />
        </aside>
      </div>
    </div>
  );
}
