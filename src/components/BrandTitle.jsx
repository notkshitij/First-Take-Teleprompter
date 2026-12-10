export function BrandTitle({ wordmark = false }) {
  return (
    <span className="brand-title">
      <img className="brand-mark" src={`${import.meta.env.BASE_URL}favicon.svg`} width="32" height="32" alt="" />
      <span>{wordmark ? 'first.take' : 'First Take'}</span>
    </span>
  );
}
