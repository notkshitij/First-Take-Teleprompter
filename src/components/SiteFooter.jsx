export function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>Powered by Fuudr</span>
      <nav aria-label="Site information">
        <a href={`${import.meta.env.BASE_URL}#how-to-use`}>How to use</a>
        <a href={`${import.meta.env.BASE_URL}#contact`}>Contact us</a>
        <a href="?page=privacy">Privacy policy</a>
      </nav>
    </footer>
  );
}
