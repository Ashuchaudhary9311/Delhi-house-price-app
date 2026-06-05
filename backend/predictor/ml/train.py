"""
train.py  –  Load dataset, train multiple regression models, evaluate, and save the best.

Usage (from backend/):
    python predictor/ml/train.py

Output:
    predictor/ml/best_house_price_model.pkl  – best model object
    predictor/ml/pipeline.pkl                – fitted preprocessing pipeline
    predictor/ml/model_metadata.json         – metrics, feature names, model name
"""

import os
import sys
import json
import logging
import warnings
import numpy as np
import pandas as pd
import joblib
from pathlib import Path

# Allow running this script directly from backend/
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))

from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error

from predictor.ml.preprocess import (
    clean_dataframe,
    identify_feature_types,
    build_preprocessing_pipeline,
    get_feature_names,
    TARGET_COLUMN,
)

warnings.filterwarnings('ignore')
logging.basicConfig(level=logging.INFO, format='%(asctime)s  %(levelname)s  %(message)s')
logger = logging.getLogger(__name__)

# Paths
ML_DIR = Path(__file__).resolve().parent
DATASET_PATH = ML_DIR.parent.parent.parent / 'dataset' / 'Delhi_v2.csv'
MODEL_PATH    = ML_DIR / 'best_house_price_model.pkl'
PIPELINE_PATH = ML_DIR / 'pipeline.pkl'
METADATA_PATH = ML_DIR / 'model_metadata.json'


# ─── Model registry ───────────────────────────────────────────────────────────

def get_candidate_models() -> dict:
    """
    Return a dictionary of candidate regression models to compare.

    XGBoost is included only if the library is installed; if not the
    remaining three models are still compared.

    Returns
    -------
    dict  { model_name: estimator_instance }
    """
    models = {
        'LinearRegression':      LinearRegression(),
        'RandomForestRegressor': RandomForestRegressor(n_estimators=150, random_state=42, n_jobs=-1),
        'GradientBoosting':      GradientBoostingRegressor(n_estimators=150, random_state=42),
    }
    try:
        from xgboost import XGBRegressor
        models['XGBRegressor'] = XGBRegressor(n_estimators=150, random_state=42, n_jobs=-1, verbosity=0)
        logger.info("XGBoost available – added to candidates")
    except ImportError:
        logger.warning("XGBoost not installed; skipping")
    return models


# ─── Evaluation helper ────────────────────────────────────────────────────────

def evaluate_model(y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    """
    Compute standard regression metrics.

    Parameters
    ----------
    y_true : np.ndarray  ground-truth prices
    y_pred : np.ndarray  model predictions

    Returns
    -------
    dict  with keys r2, mae, mse, rmse
    """
    mse = mean_squared_error(y_true, y_pred)
    return {
        'r2':   round(float(r2_score(y_true, y_pred)), 4),
        'mae':  round(float(mean_absolute_error(y_true, y_pred)), 2),
        'mse':  round(float(mse), 2),
        'rmse': round(float(np.sqrt(mse)), 2),
    }


# ─── Main training function ───────────────────────────────────────────────────

def train_and_save(dataset_path: str = None) -> dict:
    """
    Full training pipeline:
        1. Load and clean the dataset
        2. Build the preprocessing pipeline
        3. Split into train / test (80 / 20)
        4. Train all candidate models
        5. Pick the best by R² score
        6. Save model + pipeline + metadata to disk

    Parameters
    ----------
    dataset_path : str | None
        Path to the CSV file.  Defaults to the bundled Delhi_v2.csv.

    Returns
    -------
    dict  training result including best model name and metrics
    """
    path = Path(dataset_path) if dataset_path else DATASET_PATH
    logger.info("Loading dataset from %s", path)

    # ── 1. Load ───────────────────────────────────────────────────────────────
    df = pd.read_csv(path)
    logger.info("Raw dataset shape: %s", df.shape)

    # ── 2. Clean ──────────────────────────────────────────────────────────────
    df = clean_dataframe(df)

    # ── 3. Identify feature types ─────────────────────────────────────────────
    numerical_features, categorical_features = identify_feature_types(df, TARGET_COLUMN)
    all_features = numerical_features + categorical_features

    X = df[all_features]
    y = df[TARGET_COLUMN]

    # ── 4. Build + fit preprocessing pipeline ────────────────────────────────
    pipeline = build_preprocessing_pipeline(numerical_features, categorical_features)

    # ── 5. Train / test split ─────────────────────────────────────────────────
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42
    )
    logger.info("Train size: %d  Test size: %d", len(X_train), len(X_test))

    # Fit the pipeline on training data only to avoid data leakage
    X_train_processed = pipeline.fit_transform(X_train)
    X_test_processed  = pipeline.transform(X_test)

    # ── 6. Train all candidate models + evaluate ──────────────────────────────
    candidates = get_candidate_models()
    results = {}

    for name, model in candidates.items():
        logger.info("Training %s …", name)
        model.fit(X_train_processed, y_train)
        y_pred = model.predict(X_test_processed)
        metrics = evaluate_model(y_test, y_pred)
        results[name] = {'model': model, 'metrics': metrics}
        logger.info(
            "  %s  R²=%.4f  MAE=%.0f  RMSE=%.0f",
            name, metrics['r2'], metrics['mae'], metrics['rmse'],
        )

    # ── 7. Select best model by R² ────────────────────────────────────────────
    best_name = max(results, key=lambda n: results[n]['metrics']['r2'])
    best      = results[best_name]
    logger.info("Best model: %s  R²=%.4f", best_name, best['metrics']['r2'])

    # ── 8. Extract feature importances if available ───────────────────────────
    feature_importances = {}
    raw_model = best['model']
    feature_names_out = get_feature_names(pipeline, numerical_features, categorical_features)

    if hasattr(raw_model, 'feature_importances_'):
        importances = raw_model.feature_importances_
        feature_importances = dict(zip(feature_names_out, importances.tolist()))

    # ── 9. Persist model + pipeline ───────────────────────────────────────────
    ML_DIR.mkdir(parents=True, exist_ok=True)

    joblib.dump(raw_model, MODEL_PATH)
    joblib.dump(pipeline,  PIPELINE_PATH)
    logger.info("Saved model to %s", MODEL_PATH)
    logger.info("Saved pipeline to %s", PIPELINE_PATH)

    # ── 10. Write metadata JSON for the /api/model-info/ endpoint ─────────────
    all_metrics = {
        name: res['metrics'] for name, res in results.items()
    }
    metadata = {
        'best_model':          best_name,
        'r2_score':            best['metrics']['r2'],
        'mae':                 best['metrics']['mae'],
        'mse':                 best['metrics']['mse'],
        'rmse':                best['metrics']['rmse'],
        'all_model_metrics':   all_metrics,
        'features':            all_features,
        'numerical_features':  numerical_features,
        'categorical_features':categorical_features,
        'feature_importances': feature_importances,
        'dataset_shape':       list(df.shape),
        'train_size':          len(X_train),
        'test_size':           len(X_test),
    }
    with open(METADATA_PATH, 'w') as f:
        json.dump(metadata, f, indent=2)
    logger.info("Metadata saved to %s", METADATA_PATH)

    return {
        'status':     'success',
        'best_model': best_name,
        'r2_score':   best['metrics']['r2'],
        'mae':        best['metrics']['mae'],
        'rmse':       best['metrics']['rmse'],
        'all_metrics':all_metrics,
    }


# ─── CLI entry point ──────────────────────────────────────────────────────────

if __name__ == '__main__':
    result = train_and_save()
    print("\n  Training complete!")
    print(json.dumps(result, indent=2))
