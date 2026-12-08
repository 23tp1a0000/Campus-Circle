import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Icon } from './Icon';

export default function FinalCtaSection() {
  const { isAuthenticated } = useAuth();

  return (
    <section className="final2" id="final" aria-labelledby="final-title">
      <div className="final2-bg" aria-hidden="true">
        <div className="final2-orb fo1" />
        <div className="final2-orb fo2" />
        <div className="final2-grid" />
      </div>

      <div className="wrap final2-in">
        <div className="final2-copy">
          <span className="eb eb-light" data-rv><Icon name="sparkle" />Join the circle</span>
          <h2 className="h2" id="final-title" data-rv="mask">
            Somebody on your campus needs exactly what you&apos;re not using.
          </h2>
          <p className="sub" data-rv style={{ '--i': 1 }}>
            Create a verified student account, list your first item in under a
            minute, and start trading with people you already share a campus with.
          </p>

          <div className="final2-actions" data-rv style={{ '--i': 2 }}>
            {isAuthenticated ? (
              <Link className="btn btn-w btn-lg" to="/dashboard">
                Go to dashboard <Icon name="arrow" className="go" />
              </Link>
            ) : (
              <>
                <Link className="btn btn-w btn-lg" to="/signup">
                  Create free account <Icon name="arrow" className="go" />
                </Link>
                <Link className="btn btn-o btn-lg" to="/login">I already have an account</Link>
              </>
            )}
          </div>

          <p className="final2-note" data-rv style={{ '--i': 3 }}>
            <Icon name="lock" />Free for students. No listings fees. No online payments.
          </p>
        </div>

        <div className="final2-vis" data-rv="scale">
          <div className="final2-photo">
            <img
              src="/landing/cat-books.jpg"
              alt="Used academic textbooks ready to pass on to another student"
              width="1200"
              height="900"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="final2-photo final2-photo-sm">
            <img
              src="/landing/cat-calculator.jpg"
              alt="A scientific calculator listed for sale by a student"
              width="600"
              height="450"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="final2-tag">
            <span className="live-dot" />
            <span><b>Listed 2 min ago</b><small>ABC College</small></span>
          </div>
        </div>
      </div>
    </section>
  );
}
