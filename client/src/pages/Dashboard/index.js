import { useCallback } from 'react';
import { useDashboardData } from '../../context/DashboardContext';
import DashboardSkeleton from '../../components/dashboard/DashboardSkeleton';
import WelcomeHero from '../../components/dashboard/WelcomeHero';
import QuickCategories from '../../components/dashboard/QuickCategories';
import FeaturedListings from '../../components/dashboard/FeaturedListings';
import ProfileCompletionCard from '../../components/dashboard/ProfileCompletionCard';
import RecentActivity from '../../components/dashboard/RecentActivity';
import SavedItems from '../../components/dashboard/SavedItems';
import CampusStats from '../../components/dashboard/CampusStats';
import TrendingCampus from '../../components/dashboard/TrendingCampus';
import { AlertTriangleIcon } from '../../components/icons';
import '../../components/dashboard/dashboard.css';

export default function Dashboard() {
  const { data, loading, error, refresh } = useDashboardData();

  // A favorite change can affect both Featured and Saved panels - resync.
  const handleFavoriteChanged = useCallback(() => {
    refresh().catch(() => {});
  }, [refresh]);

  if (loading && !data) return <DashboardSkeleton />;

  if (error && !data) {
    return (
      <div className="cc-ui-card cc-db-error" role="alert">
        <AlertTriangleIcon width={28} height={28} aria-hidden="true" />
        <p>Unable to load your dashboard.</p>
        <button type="button" className="cc-ui-btn" onClick={() => refresh().catch(() => {})}>Retry</button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="cc-db">
      <div className="cc-db-main">
        <WelcomeHero userName={data.user.full_name} />
        <QuickCategories categories={data.categories} />
        <FeaturedListings listings={data.featured_listings} onFavoriteChanged={handleFavoriteChanged} />
        <TrendingCampus trending={data.trending} />
      </div>
      <aside className="cc-db-rail" aria-label="Your campus dashboard">
        <ProfileCompletionCard completion={data.profile_completion} />
        <RecentActivity activity={data.recent_activity} />
        <SavedItems items={data.saved_items} total={data.saved_items_total} onChanged={handleFavoriteChanged} />
        <CampusStats stats={data.campus_stats} />
      </aside>
    </div>
  );
}
