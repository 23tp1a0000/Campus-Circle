// Thin wrappers around the SVG sprite rendered once by <LandingSprite />.
export function Icon({ name, className = '' }) {
  return (
    <svg className={`ic${className ? ` ${className}` : ''}`} aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  );
}

export function Art({ name }) {
  return (
    <svg className="art" viewBox="0 0 120 120" aria-hidden="true">
      <use href={`#a-${name}`} width="120" height="120" />
    </svg>
  );
}

export function LogoMark({ style }) {
  return (
    <svg aria-hidden="true" style={style}>
      <use href="#logo-mark" />
    </svg>
  );
}
