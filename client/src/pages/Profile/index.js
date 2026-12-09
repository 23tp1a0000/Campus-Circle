import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useDashboardData } from '../../context/DashboardContext';
import { useToast } from '../../components/common/Toast';
import {
  getDepartments, getProfile, getProfileSummary, removeAvatar, saveProfile, uploadAvatar,
} from '../../services/profileService';
import ProfileHero from '../../components/profile/ProfileHero';
import VerificationBanner from '../../components/profile/VerificationBanner';
import ProfileDetailsCard from '../../components/profile/ProfileDetailsCard';
import LatestListingsCard from '../../components/profile/LatestListingsCard';
import QuickActionsCard from '../../components/profile/QuickActionsCard';
import ProfileSkeleton from '../../components/profile/ProfileSkeleton';
import '../../styles/profile-page.css';

export default function Profile() {
  const { refreshCurrentUser } = useAuth();
  const { refresh: refreshDashboard } = useDashboardData();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const editRequested = searchParams.get('edit') === 'true';

  const [profile, setProfile] = useState(null);
  const [summary, setSummary] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [verifyOpen, setVerifyOpen] = useState(false);
  const alive = useRef(true);

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [nextProfile, nextSummary, nextDepartments] = await Promise.all([
        getProfile(),
        getProfileSummary(),
        getDepartments(),
      ]);
      if (!alive.current) return;
      setProfile(nextProfile);
      setSummary(nextSummary);
      setDepartments(nextDepartments);
    } catch {
      if (alive.current) setLoadError('We could not load your profile. Check your connection and try again.');
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Keep the header/sidebar avatar and the dashboard counters in step with any
  // profile edit, without making the user reload.
  const syncShell = useCallback(() => {
    refreshCurrentUser?.();
    refreshDashboard?.().catch(() => {});
  }, [refreshCurrentUser, refreshDashboard]);

  const handleSave = async (payload) => {
    const saved = await saveProfile(payload);
    setProfile((current) => ({ ...current, ...saved }));
    // The department can change, so re-read the picker options to keep labels fresh.
    getDepartments().then((list) => { if (alive.current) setDepartments(list); }).catch(() => {});
    syncShell();
    return saved;
  };

  const handleUploadAvatar = async (file, { onProgress } = {}) => {
    const saved = await uploadAvatar(file, { onProgress });
    setProfile((current) => ({ ...current, ...saved }));
    syncShell();
  };

  const handleRemoveAvatar = async () => {
    const saved = await removeAvatar();
    setProfile((current) => ({ ...current, ...saved, profile_image_url: saved?.profile_image_url ?? null }));
    syncShell();
  };

  if (loading) return <div className="cc-pg-wrap"><ProfileSkeleton /></div>;

  if (loadError || !profile) {
    return (
      <div className="cc-pg-wrap">
        <div className="cc-pg-loadfail" role="alert">
          <h2>Something went wrong</h2>
          <p>{loadError || 'Your profile is unavailable right now.'}</p>
          <button type="button" className="cc-ui-btn" onClick={load}>Try again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="cc-pg-wrap">
      {profile.__demo && (
        <p className="cc-pg-demobanner" role="status">
          Showing demo data — you are not connected to the campus API right now.
          <button type="button" onClick={load}>Retry</button>
        </p>
      )}

      <ProfileHero
        profile={profile}
        summary={summary}
        onUploadAvatar={handleUploadAvatar}
        onRemoveAvatar={handleRemoveAvatar}
        onToast={toast}
      />

      <VerificationBanner profile={profile} open={verifyOpen} onOpenChange={setVerifyOpen} />

      <div className="cc-pg-grid">
        <div className="cc-pg-col-main">
          <ProfileDetailsCard
            profile={profile}
            departments={departments}
            autoEdit={editRequested}
            onSave={handleSave}
            onToast={toast}
          />
        </div>
        <aside className="cc-pg-col-side">
          <LatestListingsCard summary={summary} />
          <QuickActionsCard />
        </aside>
      </div>
    </div>
  );
}
