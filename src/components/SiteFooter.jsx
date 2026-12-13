export function SiteFooter({ onOpenCoffee }) {
  return (
    <footer className="site-footer">
      <div className="site-footer-credit">
        <span>Powered by Fuudr</span>
        <button type="button" className="coffee-link" onClick={onOpenCoffee}>
          ☕ Buy us a coffee
        </button>
      </div>
      <nav aria-label="Site information">
        <a href={`${import.meta.env.BASE_URL}#how-to-use`}>How to use</a>
        <a href={`${import.meta.env.BASE_URL}#contact`}>Contact us</a>
        <a href="?page=privacy">Privacy policy</a>
      </nav>
    </footer>
  );
}
