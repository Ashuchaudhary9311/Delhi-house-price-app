import React from 'react';
import './LoadingSpinner.css';

/**
 * LoadingSpinner  –  Full-page or inline animated loading indicator.
 * @param {string} message  optional text shown below the spinner
 */
export default function LoadingSpinner({ message = 'Loading…' }) {
  return (
    <div className="spinner-wrapper">
      <div className="spinner" />
      <p className="spinner-msg">{message}</p>
    </div>
  );
}
