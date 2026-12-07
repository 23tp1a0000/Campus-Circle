import { Icon } from './Icon';

export default function AboutSection() {
  return (
    <section className="sec" id="about" aria-labelledby="about-title">
      <div className="wrap about-grid">
        <div data-rv="scale">
          <svg viewBox="150 60 520 650" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Campus Circle campus scene illustration">
            <use href="#scene" width="800" height="600" />
          </svg>
        </div>
        <div>
          <span className="eb" data-rv><Icon name="users" />About Campus Circle</span>
          <h2 className="h2" id="about-title" data-rv="mask">What is Campus Circle?</h2>
          <p className="sub" data-rv style={{ '--i': 1 }}>
            Campus Circle is a student-focused marketplace designed to make buying and selling unused college
            essentials simple and convenient. From scientific calculators and engineering drafters to textbooks and
            project materials, students can connect with fellow learners to discover useful items and give them a
            second life.
          </p>
          <div className="about-chips">
            <span className="chip" data-rv style={{ '--i': 0 }}>Designed for student needs</span>
            <span className="chip" data-rv style={{ '--i': 1 }}>Buy and sell academic essentials</span>
            <span className="chip" data-rv style={{ '--i': 2 }}>Connect with fellow students</span>
          </div>
        </div>
      </div>
    </section>
  );
}
