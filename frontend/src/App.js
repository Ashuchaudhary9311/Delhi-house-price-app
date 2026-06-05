/**
 * App.js  –  Root component. Manages global state and SPA-style routing.
 *
 * No external router is used to keep the dependency footprint small.
 * Navigation is controlled by the `currentPage` state variable.
 */

import React, { useState } from 'react';
import Navbar       from './components/Navbar';
import Footer       from './components/Footer';
import Toast        from './components/Toast';
import HomePage     from './pages/HomePage';
import PredictPage  from './pages/PredictPage';
import AnalyticsPage from './pages/AnalyticsPage';

export default function App() {
  // Active page key: 'home' | 'predict' | 'analytics'
  const [currentPage, setPage] = useState('home');

  // Toast notification state: null | { type: string, message: string }
  const [toast, setToast] = useState(null);

  // Render the appropriate page
  const renderPage = () => {
    switch (currentPage) {
      case 'predict':
        return <PredictPage setToast={setToast} />;
      case 'analytics':
        return <AnalyticsPage setPage={setPage} />;
      default:
        return <HomePage setPage={setPage} setToast={setToast} />;
    }
  };

  return (
    <div className="app">
      <Navbar currentPage={currentPage} setPage={setPage} />
      {renderPage()}
      <Footer />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
