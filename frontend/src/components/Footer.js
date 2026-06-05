import React from 'react';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <p className="footer-brand">🏠 DelhiPredict</p>
        <p className="footer-copy">
          ML-powered house price predictions for the Delhi NCR market.
          Built with Django + React + scikit-learn.
        </p>
        <p className="footer-note">
          Predictions are estimates based on historical data and should not replace professional valuations.
        </p>
      </div>
    </footer>
  );
}
