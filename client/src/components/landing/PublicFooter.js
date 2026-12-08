import { Link } from 'react-router-dom';
import { LogoMark } from './Icon';

// Only real destinations: every entry maps to an existing route or landing section.
const FOOTER = {
  Explore: [
    ['Marketplace', '/#marketplace'],
    ['How It Works', '/#how'],
    ['Benefits', '/#benefits'],
    ['FAQ', '/#faq'],
  ],
  Company: [
    ['About', '/about'],
    ['Contact', '/contact'],
  ],
  'Trust & Safety': [
    ['Safety Center', '/safety'],
    ['Help & Support', '/help'],
    ['Report an Issue', '/report-an-issue'],
  ],
  Legal: [
    ['Privacy Policy', '/privacy'],
    ['Terms of Service', '/terms'],
  ],
};

export default function PublicFooter() {
  return (
    <footer>
      <div className="wrap">
        <div className="fgrid">
          <div className="fbrand">
            <Link className="logo" to="/#top">
              <LogoMark style={{ color: '#fff' }} />
              <span>CampusCircle</span>
            </Link>
            <p>Built for students. Built around campus.</p>
          </div>
          {Object.entries(FOOTER).map(([heading, links]) => (
            <div key={heading}>
              <h4>{heading}</h4>
              {links.map(([label, to]) => (
                <Link key={label} to={to}>{label}</Link>
              ))}
            </div>
          ))}
        </div>
        <div className="fbot">
          <span>© {new Date().getFullYear()} CampusCircle</span>
          <span>Students have it. Students need it. We connect them.</span>
        </div>
      </div>
    </footer>
  );
}
