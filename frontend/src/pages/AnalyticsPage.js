/**
 * AnalyticsPage.js  –  Model analytics dashboard.
 *
 * Displays:
 *   - Model comparison table (all trained models vs metrics)
 *   - Feature importance bar chart (via Recharts)
 *   - Key metric cards
 */

import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { getModelInfo } from '../utils/api';
import { formatINR, formatPercent } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import './AnalyticsPage.css';

// Gradient colours for the feature importance bars
const BAR_COLOURS = [
  '#667eea','#764ba2','#f093fb','#4facfe','#43e97b',
  '#fa709a','#fee140','#30cfd0','#a18cd1','#fccb90',
];

export default function AnalyticsPage({ setPage }) {
  const [info,    setInfo]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => {
    getModelInfo()
      .then(r => setInfo(r.data))
      .catch(e => {
        setError(e.response?.data?.error || 'Could not load model info');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner message="Loading analytics…" />;

  if (error || !info) {
    return (
      <div className="analytics-empty">
        <p>⚠️ {error || 'No trained model found.'}</p>
        <button className="btn-grad" onClick={() => setPage('home')}>
          ← Back to Home
        </button>
      </div>
    );
  }

  // ── Prepare feature importance chart data ─────────────────────────────────
  const importanceData = Object.entries(info.feature_importances || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, val]) => ({
      name: name.replace(/_/g, ' '),
      importance: parseFloat((val * 100).toFixed(2)),
    }));

  // ── Prepare model comparison rows ─────────────────────────────────────────
  const modelRows = Object.entries(info.all_model_metrics || {}).map(([name, m]) => ({
    name,
    r2:   m.r2,
    mae:  m.mae,
    rmse: m.rmse,
    best: name === info.best_model,
  }));

  return (
    <main className="analytics-page">
      <div className="analytics-container">

        {/* ── Page header ───────────────────────────────────────────────── */}
        <div className="analytics-header">
          <h1>📊 Model Analytics</h1>
          <p>Performance breakdown for the Delhi House Price Prediction model.</p>
        </div>

        {/* ── Best model highlight ──────────────────────────────────────── */}
        <div className="highlight-row">
          <MetricTile icon="🏆" label="Best Model"    value={info.best_model?.replace('Regressor','')} accent />
          <MetricTile icon="📈" label="R² Score"       value={formatPercent(info.r2_score)} />
          <MetricTile icon="📉" label="Mean Abs Error" value={formatINR(info.mae)} />
          <MetricTile icon="📐" label="RMSE"           value={formatINR(info.rmse)} />
          <MetricTile icon="🏘️" label="Train Size"    value={(info.train_size||0).toLocaleString('en-IN')} />
          <MetricTile icon="🔢" label="Test Size"     value={(info.test_size||0).toLocaleString('en-IN')} />
        </div>

        {/* ── Model comparison table ────────────────────────────────────── */}
        <section className="analytics-section">
          <h2>Model Comparison</h2>
          <p className="section-sub">All four candidate models were evaluated on a 20% hold-out test set.</p>
          <div className="table-wrapper">
            <table className="model-table">
              <thead>
                <tr>
                  <th>Model</th>
                  <th>R² Score ↑</th>
                  <th>MAE ↓</th>
                  <th>RMSE ↓</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {modelRows
                  .sort((a, b) => b.r2 - a.r2)
                  .map(row => (
                    <tr key={row.name} className={row.best ? 'best-row' : ''}>
                      <td className="model-name">
                        {row.name.replace('Regressor', '')}
                        {row.best && <span className="best-badge">★ Best</span>}
                      </td>
                      <td>{formatPercent(row.r2)}</td>
                      <td>{formatINR(row.mae)}</td>
                      <td>{formatINR(row.rmse)}</td>
                      <td>{row.best ? '✅ Deployed' : '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── Feature importance chart ──────────────────────────────────── */}
        {importanceData.length > 0 && (
          <section className="analytics-section">
            <h2>Feature Importance</h2>
            <p className="section-sub">Percentage contribution of each feature to the model's decisions.</p>
            <div className="chart-card">
              <ResponsiveContainer width="100%" height={320}>
                <BarChart
                  data={importanceData}
                  layout="vertical"
                  margin={{ top: 0, right: 30, left: 20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    tickFormatter={v => `${v}%`}
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={130}
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={v => [`${v}%`, 'Importance']}
                    contentStyle={{
                      borderRadius: 10,
                      border: 'none',
                      boxShadow: '0 4px 16px rgba(0,0,0,.12)',
                      fontSize: 13,
                    }}
                  />
                  <Bar dataKey="importance" radius={[0, 6, 6, 0]}>
                    {importanceData.map((_, i) => (
                      <Cell key={i} fill={BAR_COLOURS[i % BAR_COLOURS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* ── Features list ─────────────────────────────────────────────── */}
        <section className="analytics-section">
          <h2>Input Features</h2>
          <p className="section-sub">Features used during training, split by type.</p>
          <div className="features-split">
            <FeatureList title="📊 Numerical" items={info.numerical_features || []} colour="#667eea" />
            <FeatureList title="🔤 Categorical" items={info.categorical_features || []} colour="#764ba2" />
          </div>
        </section>

      </div>
    </main>
  );
}

/* ── Sub-components ─────────────────────────────────────────────────────── */

function MetricTile({ icon, label, value, accent }) {
  return (
    <div className={`metric-tile ${accent ? 'metric-tile--accent' : ''}`}>
      <span className="tile-icon">{icon}</span>
      <div>
        <p className="tile-label">{label}</p>
        <p className="tile-value">{value}</p>
      </div>
    </div>
  );
}

function FeatureList({ title, items, colour }) {
  return (
    <div className="feature-list-card">
      <h3 style={{ color: colour }}>{title}</h3>
      <ul>
        {items.map(item => (
          <li key={item}>
            <span className="feat-dot" style={{ background: colour }} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
