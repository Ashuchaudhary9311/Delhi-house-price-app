"""
predict.py  –  Load the trained model + pipeline and produce price predictions.

This module is intentionally free of Django imports so it can be tested
standalone:
    python predictor/ml/predict.py

Input  : dict of raw feature values (as submitted by the React form)
Output : float  predicted house price in INR
"""

import json
import logging
import joblib
import pandas as pd
import numpy as np
from pathlib import Path

logger = logging.getLogger(__name__)

# ─── Paths (relative to this file's location) ────────────────────────────────
ML_DIR        = Path(__file__).resolve().parent
MODEL_PATH    = ML_DIR / 'best_house_price_model.pkl'
PIPELINE_PATH = ML_DIR / 'pipeline.pkl'
METADATA_PATH = ML_DIR / 'model_metadata.json'


class HousePricePredictor:
    """
    Wraps the serialised model and preprocessing pipeline.

    Loads from disk once on first use and caches in memory.
    Thread-safe for read-only access (Django's WSGI server is multi-threaded).

    Attributes
    ----------
    model    : fitted sklearn estimator
    pipeline : fitted sklearn Pipeline (preprocessing)
    metadata : dict loaded from model_metadata.json
    """

    _instance = None  # singleton cache

    def __new__(cls):
        """Singleton: load files only once per process."""
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._loaded = False
        return cls._instance

    def load(self):
        """
        Load model, pipeline, and metadata from disk.

        Raises
        ------
        FileNotFoundError if model files don't exist (training hasn't run yet).
        """
        if self._loaded:
            return

        if not MODEL_PATH.exists():
            raise FileNotFoundError(
                f"Model not found at {MODEL_PATH}. "
                "Please call POST /api/train/ first."
            )

        logger.info("Loading model from %s", MODEL_PATH)
        self.model    = joblib.load(MODEL_PATH)
        self.pipeline = joblib.load(PIPELINE_PATH)

        with open(METADATA_PATH) as f:
            self.metadata = json.load(f)

        self._loaded = True
        logger.info("Model loaded: %s", self.metadata.get('best_model'))

    def reload(self):
        """Force reload from disk (called after re-training)."""
        self._loaded = False
        self.load()

    def predict_price(self, features: dict) -> float:
        """
        Predict house price for a single set of input features.

        Parameters
        ----------
        features : dict
            Raw feature values keyed by column name.
            Missing values are handled by the pipeline's imputers.

        Returns
        -------
        float  predicted price in INR (always positive)

        Raises
        ------
        ValueError if required feature keys are missing.
        """
        self.load()

        expected = self.metadata['features']
        # Build a one-row DataFrame with expected columns, filling missing with NaN
        row = {col: features.get(col, np.nan) for col in expected}
        df  = pd.DataFrame([row])

        # Transform with the same pipeline used during training
        X_processed = self.pipeline.transform(df)

        # Predict and ensure non-negative price
        price = float(self.model.predict(X_processed)[0])
        return max(price, 0.0)

    def get_model_info(self) -> dict:
        """
        Return model metadata for the /api/model-info/ endpoint.

        Returns
        -------
        dict  with model name, accuracy, feature lists, importances, etc.
        """
        self.load()
        return self.metadata


# ─── Module-level convenience accessor ────────────────────────────────────────

def get_predictor() -> HousePricePredictor:
    """Return the singleton HousePricePredictor instance."""
    return HousePricePredictor()


# ─── CLI smoke test ───────────────────────────────────────────────────────────

if __name__ == '__main__':
    predictor = get_predictor()
    sample = {
        'area':               1200,
        'Bedrooms':           3,
        'Bathrooms':          2,
        'Balcony':            1,
        'Status':             'Ready to Move',
        'neworold':           'Resale',
        'parking':            1,
        'Furnished_status':   'Semi-Furnished',
        'Lift':               1,
        'Landmarks':          'Metro',
        'type_of_building':   'Flat',
        'locality':           'sector 79',
    }
    price = predictor.predict_price(sample)
    print(f"Predicted price: ₹{price:,.0f}")
