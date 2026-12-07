import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Icon } from './Icon';

// Sticky mobile CTA: appears after the hero, hides near the final CTA / footer.
export default function MobileCta() {
  const { isAuthenticated } = useAuth();
  const [show, setShow] = useState(false);

  useEffect(() => {
    let ticking = false;
    const frame = () => {
      ticking = false;
      const final = document.getElementById('final');
      const vh = window.innerHeight;
      const hidden = final ? final.getBoundingClientRect().top <= vh * 0.6 : false;
      setShow(window.scrollY > vh * 0.8 && !hidden);
    };
    const req = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(frame);
      }
    };
    frame();
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    return () => {
      window.removeEventListener('scroll', req);
      window.removeEventListener('resize', req);
    };
  }, []);

  return (
    <div className={`mcta${show ? ' show' : ''}`} id="mcta" aria-hidden={!show}>
      <Link
        className="btn btn-p"
        to={isAuthenticated ? '/dashboard' : '/signup'}
        tabIndex={show ? 0 : -1}
      >
        {isAuthenticated ? 'Go to dashboard' : 'Join CampusCircle'} <Icon name="arrow" className="go" />
      </Link>
    </div>
  );
}
