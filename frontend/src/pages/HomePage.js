/**
 * HomePage.js  –  Landing page: hero, model stats summary, feature highlights.
 *
 * Fetches model-info once on mount to display live accuracy metrics.
 */

import React, { useEffect, useState } from 'react';
import { getModelInfo, trainModel } from '../utils/api';
import { formatINR, formatPercent } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import './HomePage.css';

export default function HomePage({ setPage, setToast }) {
  const [modelInfo, setModelInfo] = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [training,  setTraining]  = useState(false);

  // ── Fetch model metadata on mount ─────────────────────────────────────────
  useEffect(() => {
    getModelInfo()
      .then(r => setModelInfo(r.data))
      .catch(() => setModelInfo(null))
      .finally(() => setLoading(false));
  }, []);

  // ── Trigger re-training ───────────────────────────────────────────────────
  const handleTrain = async () => {
    setTraining(true);
    try {
      const r = await trainModel();
      setModelInfo(null);
      const info = await getModelInfo();
      setModelInfo(info.data);
      setToast({ type: 'success', message: `Training complete! Best model: ${r.data.best_model} (R²=${r.data.r2_score})` });
    } catch (e) {
      setToast({ type: 'error', message: 'Training failed. Check backend logs.' });
    } finally {
      setTraining(false);
    }
  };

  return (
    <main className="home-page">

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="hero">
        <div className="hero-content">
          <span className="hero-badge">🤖 ML-Powered Valuations</span>
          <h1 className="hero-title">
            Predict Delhi NCR<br />
            <span className="hero-accent">House Prices</span>
          </h1>
          <p className="hero-sub">
            Built on 7,700+ real listings using Random Forest, Gradient Boosting,
            XGBoost, and Linear Regression. The best-performing model is selected automatically.
          </p>
          <div className="hero-actions">
            <button className="btn-primary" onClick={() => setPage('predict')}>
              🔍 Predict a Price
            </button>
            <button className="btn-outline" onClick={() => setPage('analytics')}>
              📊 View Analytics
            </button>
          </div>
        </div>
        <div className="hero-illustration">🏙️</div>
      </section>

      {/* ── Live model stats ─────────────────────────────────────────────── */}
      <section className="stats-section">
        <h2 className="section-title">Live Model Performance</h2>
        {loading ? (
          <LoadingSpinner message="Fetching model stats…" />
        ) : modelInfo ? (
          <div className="stats-grid">
            <StatCard
              icon="🏆" label="Best Model"
              value={modelInfo.best_model?.replace('Regressor', '')}
              sub="automatically selected"
            />
            <StatCard
              icon="📈" label="R² Score"
              value={formatPercent(modelInfo.r2_score)}
              sub="variance explained"
              highlight
            />
            <StatCard
              icon="📉" label="MAE"
              value={formatINR(modelInfo.mae)}
              sub="mean absolute error"
            />
            <StatCard
              icon="📐" label="RMSE"
              value={formatINR(modelInfo.rmse)}
              sub="root mean sq error"
            />
            <StatCard
              icon="🏘️" label="Training Size"
              value={(modelInfo.train_size || 0).toLocaleString('en-IN')}
              sub="listings used"
            />
            <StatCard
              icon="🔢" label="Features"
              value={modelInfo.features?.length || 0}
              sub="input dimensions"
            />
          </div>
        ) : (
          <div className="no-model-card">
            <p>No trained model found.</p>
            <button
              className="btn-primary"
              onClick={handleTrain}
              disabled={training}
            >
              {training ? '⏳ Training…' : '🚀 Train Model Now'}
            </button>
          </div>
        )}
      </section>

      {/* ── Feature highlights ───────────────────────────────────────────── */}
      <section className="features-section">
        <h2 className="section-title">How It Works</h2>
        <div className="features-grid">
          {FEATURES.map(f => (
            <div key={f.title} className="feature-card">
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Retrain CTA ──────────────────────────────────────────────────── */}
      {modelInfo && (
        <section className="retrain-section">
          <div className="retrain-card">
            <div>
              <h3>Retrain the Model</h3>
              <p>Re-run the full training pipeline on the Delhi dataset to refresh the model.</p>
            </div>
            <button
              className="btn-primary"
              onClick={handleTrain}
              disabled={training}
            >
              {training ? '⏳ Training in progress…' : '🔄 Retrain Now'}
            </button>
          </div>
        </section>
      )}
    </main>
  );
}

/* ── Sub-components ────────────────────────────────────────────────────────── */

function StatCard({ icon, label, value, sub, highlight }) {
  return (
    <div className={`stat-card ${highlight ? 'stat-card--highlight' : ''}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-body">
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
        <p className="stat-sub">{sub}</p>
      </div>
    </div>
  );
}

const FEATURES = [
  { icon: '🗂️', title: 'Auto Dataset Analysis',   desc: 'Columns, dtypes, and missing values are detected automatically – no hardcoding needed.' },
  { icon: '🧹', title: 'Smart Preprocessing',      desc: 'Median imputation, standard scaling, ordinal encoding, and outlier clipping applied consistently.' },
  { icon: '🤖', title: 'Multi-Model Competition',  desc: '4 algorithms are trained and the highest R² model is selected automatically.' },
  { icon: '⚡', title: 'Instant Predictions',      desc: 'Sub-second inference using the serialised pipeline + model via Joblib.' },
  { icon: '📊', title: 'Feature Importance',       desc: 'See which features drive price most in the Analytics page.' },
  { icon: '📝', title: 'Prediction Audit Log',     desc: 'Every prediction is saved to SQLite for future analysis.' },
];
