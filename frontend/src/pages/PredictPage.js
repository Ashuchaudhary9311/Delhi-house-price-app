/**
 * PredictPage.js  –  House price prediction form page.
 *
 * Form fields are defined from the known dataset features.
 * On submit, validated values are posted to POST /api/predict/ and the
 * result is displayed in a highlighted result card.
 */

import React, { useState } from 'react';
import { predictPrice } from '../utils/api';
import { formatINRFull, formatINR } from '../utils/formatters';
import './PredictPage.css';

// ─── Field definitions (mirrors backend serializer) ───────────────────────────
const FIELDS = [
  {
    key: 'area', label: 'Built-up Area (sq.ft)', type: 'number',
    placeholder: '1200', min: 100, required: true,
    hint: 'Enter the total built-up area in square feet',
  },
  {
    key: 'Bedrooms', label: 'Bedrooms', type: 'number',
    placeholder: '3', min: 1, max: 10, required: true,
    hint: 'Number of bedrooms',
  },
  {
    key: 'Bathrooms', label: 'Bathrooms', type: 'number',
    placeholder: '2', min: 1, max: 10, required: true,
    hint: 'Number of bathrooms',
  },
  {
    key: 'Balcony', label: 'Balconies', type: 'number',
    placeholder: '1', min: 0, max: 5,
    hint: 'Number of balconies (leave blank if unknown)',
  },
  {
    key: 'parking', label: 'Parking Spots', type: 'number',
    placeholder: '1', min: 0, max: 5,
  },
  {
    key: 'Lift', label: 'Lift Available', type: 'select',
    options: [{ value: '', label: 'Not sure' }, { value: '1', label: 'Yes' }, { value: '0', label: 'No' }],
  },
  {
    key: 'Status', label: 'Status', type: 'select',
    options: [
      { value: 'Ready to Move',       label: 'Ready to Move' },
      { value: 'Under Construction',  label: 'Under Construction' },
      { value: 'Unknown',             label: 'Not Sure' },
    ],
  },
  {
    key: 'neworold', label: 'Property Type', type: 'select',
    options: [
      { value: 'New Property', label: 'New Property' },
      { value: 'Resale',       label: 'Resale' },
    ],
  },
  {
    key: 'Furnished_status', label: 'Furnishing Status', type: 'select',
    options: [
      { value: 'Furnished',       label: 'Fully Furnished' },
      { value: 'Semi-Furnished',  label: 'Semi-Furnished' },
      { value: 'Unfurnished',     label: 'Unfurnished' },
      { value: 'Unknown',         label: 'Not Sure' },
    ],
  },
  {
    key: 'type_of_building', label: 'Building Type', type: 'select',
    options: [
      { value: 'Flat',              label: 'Apartment / Flat' },
      { value: 'Individual House',  label: 'Independent House / Villa' },
    ],
  },
  {
    key: 'locality', label: 'Locality / Sector', type: 'text',
    placeholder: 'e.g. Sector 79, Dwarka, Noida Extension',
    hint: 'Type the locality as it appears in listings',
  },
  {
    key: 'Landmarks', label: 'Nearby Landmark', type: 'text',
    placeholder: 'e.g. Metro, School, Hospital',
  },
];

// Default form state
const DEFAULT_VALUES = {
  area: '', Bedrooms: '', Bathrooms: '', Balcony: '', parking: '',
  Lift: '', Status: 'Ready to Move', neworold: 'New Property',
  Furnished_status: 'Semi-Furnished', type_of_building: 'Flat',
  locality: '', Landmarks: '',
};

export default function PredictPage({ setToast }) {
  const [values,    setValues]    = useState(DEFAULT_VALUES);
  const [result,    setResult]    = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [errors,    setErrors]    = useState({});

  // ── Input handler ──────────────────────────────────────────────────────────
  const handleChange = (key, val) => {
    setValues(v => ({ ...v, [key]: val }));
    if (errors[key]) setErrors(e => ({ ...e, [key]: null }));
  };

  // ── Client-side validation ─────────────────────────────────────────────────
  const validate = () => {
    const errs = {};
    if (!values.area || Number(values.area) <= 0)      errs.area      = 'Area must be > 0';
    if (!values.Bedrooms || Number(values.Bedrooms) < 1) errs.Bedrooms = 'Enter number of bedrooms';
    if (!values.Bathrooms || Number(values.Bathrooms) < 1) errs.Bathrooms = 'Enter number of bathrooms';
    return errs;
  };

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    setResult(null);

    // Build payload – convert number strings, strip empty optionals
    const payload = {};
    FIELDS.forEach(({ key, type }) => {
      const v = values[key];
      if (v === '' || v === null || v === undefined) return;
      payload[key] = type === 'number' ? Number(v) : v;
    });

    try {
      const r = await predictPrice(payload);
      setResult(r.data);
      setToast({ type: 'success', message: 'Prediction ready!' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg = err.response?.data?.error || 'Prediction failed – is the backend running?';
      setToast({ type: 'error', message: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => { setValues(DEFAULT_VALUES); setResult(null); setErrors({}); };

  return (
    <main className="predict-page">
      <div className="predict-container">

        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="predict-header">
          <h1>🏡 House Price Predictor</h1>
          <p>Fill in the property details below and we'll estimate the market price using our ML model.</p>
        </div>

        {/* ── Result card ──────────────────────────────────────────────── */}
        {result && (
          <div className="result-card">
            <div className="result-label">Estimated Market Price</div>
            <div className="result-price">{formatINRFull(result.predicted_price)}</div>
            <div className="result-compact">{formatINR(result.predicted_price)}</div>
            <div className="result-model">Predicted by: {result.model_used?.replace('Regressor','')}</div>
          </div>
        )}

        {/* ── Form ─────────────────────────────────────────────────────── */}
        <form className="predict-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            {FIELDS.map(field => (
              <FormField
                key={field.key}
                field={field}
                value={values[field.key]}
                onChange={handleChange}
                error={errors[field.key]}
              />
            ))}
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="submit-btn"
              disabled={loading}
            >
              {loading ? (
                <><span className="btn-spinner" /> Predicting…</>
              ) : (
                '🔮 Predict Price'
              )}
            </button>
            <button type="button" className="reset-btn" onClick={handleReset}>
              ↺ Reset
            </button>
          </div>
        </form>

      </div>
    </main>
  );
}

/* ── FormField sub-component ────────────────────────────────────────────── */
function FormField({ field, value, onChange, error }) {
  const { key, label, type, placeholder, min, max, options, hint, required } = field;

  return (
    <div className={`field-group ${error ? 'field-group--error' : ''}`}>
      <label htmlFor={key} className="field-label">
        {label}
        {required && <span className="required-star">*</span>}
      </label>

      {type === 'select' ? (
        <select
          id={key}
          className="field-input"
          value={value}
          onChange={e => onChange(key, e.target.value)}
        >
          {options.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      ) : (
        <input
          id={key}
          type={type}
          className="field-input"
          placeholder={placeholder}
          value={value}
          min={min}
          max={max}
          onChange={e => onChange(key, e.target.value)}
        />
      )}

      {hint  && !error && <p className="field-hint">{hint}</p>}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
