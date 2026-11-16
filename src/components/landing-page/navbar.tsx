
import { useState } from "react";
import { Link } from "react-router-dom";
import voaiceLogo from "../../assets/voaice-logo.png";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="navbar-container">

        <Link to="/" className="navbar-logo" onClick={closeMenu}>
          <img
            src={voaiceLogo}
            alt="voAIce Speech Buddy"
            className="navbar-logo-image"
          />
        </Link>

        <button
          className="menu-toggle"
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        <nav className={`navbar-links ${menuOpen ? "active" : ""}`}>
          <a href="#home" onClick={closeMenu}>Home</a>
          <a href="#features" onClick={closeMenu}>Features</a>
          <a href="#soda" onClick={closeMenu}>SODA</a>

          <div className="navbar-auth">
            <Link
              to="/login"
              className="navbar-login"
              onClick={closeMenu}
            >
              ♙ Login
            </Link>
          </div>
        </nav>

      </div>
    </header>
  );
}

export default Navbar;
