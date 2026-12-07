import { Link } from 'react-router-dom';
import { ArrowRightIcon, CheckCircleIcon, ShoppingBagIcon } from '../icons';

export default function WelcomeHero({ userName }) {
  const firstName = userName ? userName.trim().split(/\s+/)[0] : null;
  return (
    <section className="cc-db-hero" aria-labelledby="cc-db-hero-title">
      <img className="cc-db-hero-photo" src={`${import.meta.env.BASE_URL}dashboard-campus.jpg`} alt="" />
      <div className="cc-db-hero-wash" aria-hidden="true" />
      <div className="cc-db-hero-copy">
        <span className="cc-db-welcome"><CheckCircleIcon width={14} height={14} aria-hidden="true" /> Welcome back{firstName ? `, ${firstName}` : ''} <span aria-hidden="true">👋</span></span>
        <h1 id="cc-db-hero-title">Find Great Deals.<br />Make New Connections</h1>
        <p>Browse, buy, sell and connect with fellow students in your campus community.</p>
        <div className="cc-db-hero-actions">
          <Link to="/marketplace" className="cc-ui-btn">Explore Marketplace <ArrowRightIcon width={16} height={16} aria-hidden="true" /></Link>
          <Link to="/sell" className="cc-ui-btn ghost"><ShoppingBagIcon width={16} height={16} aria-hidden="true" /> Sell an Item</Link>
        </div>
      </div>
    </section>
  );
}
