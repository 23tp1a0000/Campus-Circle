import { CheckCircleIcon, ClockIcon, AlertTriangleIcon, StarIcon, MapPinIcon } from '../icons';
import ProfileAvatarUploader from './ProfileAvatarUploader';

const META = {
  VERIFIED: { label: 'Verified student', cls: 'ok', Icon: CheckCircleIcon },
  PENDING: { label: 'Verification pending', cls: 'warn', Icon: ClockIcon },
  REJECTED: { label: 'Verification rejected', cls: 'bad', Icon: AlertTriangleIcon },
};

export default function ProfileIdentityCard({ profile, summary, onUploadPhoto, onRemovePhoto }) {
  const { label, cls, Icon } = META[profile.verification_status] || { label: 'Not verified', cls: 'bad', Icon: AlertTriangleIcon };
  const program = [profile.college?.short_name || profile.college?.name, profile.department?.name].filter(Boolean).join(' · ');
  const cred = [profile.hall_ticket_number, profile.year_of_study ? `Year ${profile.year_of_study}` : null].filter(Boolean).join(' · ');
  const ratings = summary?.ratings_count || 0;

  return (
    <section className="cc-pf-hero cc-ui-card" aria-label="Profile overview">
      <div className="cc-pf-cover" aria-hidden="true"><i /><i /><i /></div>
      <div className="cc-pf-hero-body">
        <ProfileAvatarUploader fullName={profile.full_name} imageUrl={profile.profile_image_url} onUpload={onUploadPhoto} onRemove={onRemovePhoto} />
        <div className="cc-pf-id">
          <div className="cc-pf-name">
            <h1>{profile.full_name}</h1>
            <span className={`cc-ui-chip ${cls}`}><Icon width={13} height={13} aria-hidden="true" /> {label}</span>
          </div>
          <p className="cc-pf-handle">@{profile.username}</p>
          {program ? (
            <p className="cc-pf-line"><MapPinIcon width={14} height={14} aria-hidden="true" /> {program}</p>
          ) : (
            <p className="cc-pf-line">College not linked yet</p>
          )}
          {cred && <p className="cc-pf-line cc-pf-faint">{cred}</p>}
          {profile.bio && <p className="cc-pf-bio">{profile.bio}</p>}
        </div>
      </div>
      <dl className="cc-pf-stats">
        <div><dd>{summary?.active_listings ?? 0}</dd><dt>Active listings</dt></div>
        <div><dd>{summary?.sold_listings ?? 0}</dd><dt>Sold</dt></div>
        <div><dd>{summary?.saved_items ?? 0}</dd><dt>Saved</dt></div>
        <div>
          <dd>{ratings ? <><StarIcon width={15} height={15} aria-hidden="true" /> {summary.rating_average?.toFixed(1)}</> : '—'}</dd>
          <dt>{ratings ? `${ratings} rating${ratings === 1 ? '' : 's'}` : 'No ratings yet'}</dt>
        </div>
      </dl>
    </section>
  );
}
