export default function AuthButton({
  children,
  loading = false,
  loadingText,
  variant = 'primary',
  icon: Icon,
  type = 'submit',
  ...rest
}) {
  return (
    <button type={type} className={`cc-btn cc-btn-${variant}`} disabled={loading || rest.disabled} {...rest}>
      {loading ? (
        <>
          <span className="cc-btn-spinner" aria-hidden="true" />
          {loadingText || 'Please wait…'}
        </>
      ) : (
        <>
          {children}
          {Icon && <Icon width={18} height={18} />}
        </>
      )}
    </button>
  );
}
