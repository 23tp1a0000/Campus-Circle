import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Icon } from './Icon';

export default function FinalCtaSection() {
  const { isAuthenticated } = useAuth();
  return (
    <section className="sec dark final" id="final" aria-labelledby="final-title">
      <div className="final-bg" aria-hidden="true">
        <div className="final-nebula fn1" />
        <div className="final-nebula fn2" />
        <div className="final-grid" />
      </div>
      <div className="wrap final-in">
        <div>
          <h2 className="h2" id="final-title" data-rv="mask">Your Next Great Find Is Just Around the Circle.</h2>
          <p className="sub" data-rv style={{ '--i': 1 }}>
            Join Campus Circle and discover a simpler way to connect with fellow students, exchange useful essentials,
            and make the most of your campus experience.
          </p>
          <div className="ctas" data-rv style={{ '--i': 2 }}>
            {isAuthenticated ? (
              <Link className="btn btn-w" to="/dashboard">
                Go to dashboard <Icon name="arrow" className="go" />
              </Link>
            ) : (
              <>
                <Link className="btn btn-w" to="/signup">
                  Join Campus Circle <Icon name="arrow" className="go" />
                </Link>
                <Link className="btn btn-o" to="/login">Already a member? Login</Link>
              </>
            )}
          </div>
        </div>
        <div className="final-img" data-rv="scale">
          <svg viewBox="150 60 520 650" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Campus Circle student exchange illustration">
            <use href="#scene" width="800" height="600" />
          </svg>
        </div>
      </div>
    </section>
  );
}
