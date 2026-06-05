/**
 * Navbar.js  –  Top navigation bar with gradient header.
 *
 * Receives the current page name and a setter from App.js to allow
 * SPA-style navigation without a router dependency.
 */

import React from 'react';
import './Navbar.css';

const NAV_LINKS = [
  { key: 'home',      label: 'Home'       },
  { key: 'predict',   label: 'Predict Price' },
  { key: 'analytics', label: 'Analytics'  },
];

export default function Navbar({ currentPage, setPage }) {
  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {/* ── Logo ─────────────────────────────────────────────────────── */}
        <button className="navbar-logo" onClick={() => setPage('home')}>
          <span className="logo-icon">🏠</span>
          <span className="logo-text">
            Delhi<span className="logo-accent">Predict</span>
          </span>
        </button>

        {/* ── Links ────────────────────────────────────────────────────── */}
        <ul className="navbar-links">
          {NAV_LINKS.map(({ key, label }) => (
            <li key={key}>
              <button
                className={`nav-btn ${currentPage === key ? 'active' : ''}`}
                onClick={() => setPage(key)}
              >
                {label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
