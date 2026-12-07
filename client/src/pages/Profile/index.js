import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useDashboardData } from '../../context/DashboardContext';
import { getCurrentUser, updateCurrentUser } from '../../services/userService';
import { getMyDepartments, getMyProfileSummary, uploadProfilePhoto, removeProfilePhoto } from '../../services/profileService';
import ProfileIdentityCard from '../../components/profile/ProfileIdentityCard';
import ProfileVerificationSection from '../../components/profile/ProfileVerificationSection';
import ProfileDetailsForm from '../../components/profile/ProfileDetailsForm';
import ProfileQuickActions from '../../components/profile/ProfileQuickActions';
import ProfileActivity from '../../components/profile/ProfileActivity';
import ProfileSkeleton from '../../components/profile/ProfileSkeleton';
import '../../styles/shell-profile.css';

export default function Profile() {
  const { refreshCurrentUser } = useAuth();
  const { refresh: refreshDashboard } = useDashboardData();
  const [profile, setProfile] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loadError, setLoadError] = useState('');

  const loadAll = useCallback(async () => {
    const [user, depts, sum] = await Promise.all([
      getCurrentUser(),
      getMyDepartments().catch(() => []),
      getMyProfileSummary().catch(() => null),
    ]);
    setProfile(user);
    setDepartments(depts);
    setSummary(sum);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadError('');
    loadAll().catch(() => {
      if (!cancelled) setLoadError('Unable to load your profile right now.');
    });
    return () => {
      cancelled = true;
    };
  }, [loadAll]);

  const syncShell = () => {
    refreshCurrentUser();
    refreshDashboard().catch(() => {});
  };

  const handleSaveDetails = async (payload) => {
    const saved = await updateCurrentUser(payload);
    setProfile(saved);
    setDepartments(await getMyDepartments().catch(() => departments));
    syncShell();
  };
  const handleUploadPhoto = async (file) => {
    setProfile(await uploadProfilePhoto(file));
    syncShell();
  };
  const handleRemovePhoto = async () => {
    setProfile(await removeProfilePhoto());
    syncShell();
  };

  if (loadError) {
    return (
      <div className="cc-ui-page">
        <div className="cc-ui-alert error" role="alert">
          {loadError} <button type="button" className="cc-ui-btn sm ghost" onClick={() => { setLoadError(''); loadAll().catch(() => setLoadError('Unable to load your profile right now.')); }}>Retry</button>
        </div>
      </div>
    );
  }
  if (!profile) return <div className="cc-ui-page"><ProfileSkeleton /></div>;

  return (
    <div className="cc-pf">
      <ProfileIdentityCard profile={profile} summary={summary} onUploadPhoto={handleUploadPhoto} onRemovePhoto={handleRemovePhoto} />
      <ProfileVerificationSection profile={profile} />
      <div className="cc-pf-grid">
        <ProfileDetailsForm profile={profile} departments={departments} onSave={handleSaveDetails} />
        <div className="cc-pf-side">
          <ProfileActivity summary={summary} />
          <ProfileQuickActions />
        </div>
      </div>
    </div>
  );
}
