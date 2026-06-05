"""
preprocess.py  –  Data cleaning, feature engineering, and sklearn Pipeline creation.

This module is the single source of truth for how raw Delhi housing data is
transformed into model-ready arrays.  Both train.py (training time) and
predict.py (inference time) import from here so transformations are identical.

Input  : pandas DataFrame with raw CSV columns
Output : sklearn Pipeline object (fit on train, reused for predict)
"""

import pandas as pd
import numpy as np
import re
import logging
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler, OrdinalEncoder
from sklearn.impute import SimpleImputer

logger = logging.getLogger(__name__)


# ─── Constants ────────────────────────────────────────────────────────────────

# Target column in the raw CSV
TARGET_COLUMN = 'price'

# Columns to drop before training (IDs, free text, leakage)
DROP_COLUMNS = ['Unnamed: 0', 'desc', 'Price_sqft', 'latitude', 'longitude']

# Column used to derive a simpler locality feature
ADDRESS_COLUMN = 'Address'


# ─── Utility helpers ──────────────────────────────────────────────────────────

def extract_locality(address_series: pd.Series) -> pd.Series:
    """
    Extract the first part of the comma-separated address as 'locality'.

    Example:
        'Sector 79, Gurgaon, Delhi NCR'  →  'Sector 79'

    Parameters
    ----------
    address_series : pd.Series  raw address strings

    Returns
    -------
    pd.Series  locality strings (lowercased, stripped)
    """
    return address_series.str.split(',').str[0].str.strip().str.lower()


def clean_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    """
    Apply all cleaning steps to a raw DataFrame.

    Steps
    -----
    1. Drop exact duplicate rows.
    2. Extract 'locality' from Address and drop Address column.
    3. Drop columns that carry no predictive value or would cause leakage.
    4. Clip extreme outliers in the target column (price) at the 1st / 99th percentile.

    Parameters
    ----------
    df : pd.DataFrame  raw input (direct read_csv output)

    Returns
    -------
    pd.DataFrame  cleaned DataFrame (target column still present)
    """
    logger.info("Cleaning DataFrame with shape %s", df.shape)

    # 1. Remove duplicate rows
    before = len(df)
    df = df.drop_duplicates()
    logger.info("Removed %d duplicate rows", before - len(df))

    # 2. Engineer locality from address before we drop Address
    if ADDRESS_COLUMN in df.columns:
        df['locality'] = extract_locality(df[ADDRESS_COLUMN])
        df = df.drop(columns=[ADDRESS_COLUMN])

    # 3. Drop columns that leak the target or carry no signal
    cols_to_drop = [c for c in DROP_COLUMNS if c in df.columns]
    df = df.drop(columns=cols_to_drop, errors='ignore')

    # 4. Clip price outliers – keep 1st–99th percentile
    if TARGET_COLUMN in df.columns:
        lo = df[TARGET_COLUMN].quantile(0.01)
        hi = df[TARGET_COLUMN].quantile(0.99)
        before = len(df)
        df = df[(df[TARGET_COLUMN] >= lo) & (df[TARGET_COLUMN] <= hi)]
        logger.info("Removed %d price outliers (kept %.0f – %.0f)", before - len(df), lo, hi)

    logger.info("Cleaned DataFrame shape: %s", df.shape)
    return df


def identify_feature_types(df: pd.DataFrame, target: str = TARGET_COLUMN):
    """
    Automatically split columns into numerical and categorical lists.

    Parameters
    ----------
    df     : pd.DataFrame  (target column still present)
    target : str           name of the target column to exclude

    Returns
    -------
    tuple (numerical_features, categorical_features)
        Each is a list[str].
    """
    feature_cols = [c for c in df.columns if c != target]

    numerical_features = [
        c for c in feature_cols
        if pd.api.types.is_numeric_dtype(df[c])
    ]
    categorical_features = [
        c for c in feature_cols
        if not pd.api.types.is_numeric_dtype(df[c])
    ]

    logger.info("Numerical features  : %s", numerical_features)
    logger.info("Categorical features: %s", categorical_features)

    return numerical_features, categorical_features


def build_preprocessing_pipeline(
    numerical_features: list,
    categorical_features: list,
) -> Pipeline:
    """
    Build an sklearn Pipeline for numerical + categorical preprocessing.

    Numerical  : median imputation  →  StandardScaler
    Categorical: constant imputation ('Unknown')  →  OrdinalEncoder
                 (OrdinalEncoder is preferred over OneHotEncoder here because
                  high-cardinality 'locality' would create thousands of dummy
                  columns and slow training dramatically.)

    Parameters
    ----------
    numerical_features   : list[str]
    categorical_features : list[str]

    Returns
    -------
    sklearn.pipeline.Pipeline  (not yet fitted)
    """
    # Numerical transformer: fill NaN with median, then scale to zero-mean / unit-variance
    numerical_transformer = Pipeline(steps=[
        ('imputer', SimpleImputer(strategy='median')),
        ('scaler',  StandardScaler()),
    ])

    # Categorical transformer: fill NaN with 'Unknown', then ordinal-encode
    categorical_transformer = Pipeline(steps=[
        ('imputer', SimpleImputer(strategy='constant', fill_value='Unknown')),
        ('encoder', OrdinalEncoder(
            handle_unknown='use_encoded_value',
            unknown_value=-1,
        )),
    ])

    # Combine into a single ColumnTransformer
    preprocessor = ColumnTransformer(transformers=[
        ('num', numerical_transformer,  numerical_features),
        ('cat', categorical_transformer, categorical_features),
    ])

    # Wrap in a Pipeline so callers get a single .fit / .transform interface
    pipeline = Pipeline(steps=[('preprocessor', preprocessor)])

    logger.info(
        "Built preprocessing pipeline  num=%d  cat=%d",
        len(numerical_features), len(categorical_features),
    )
    return pipeline


def get_feature_names(pipeline: Pipeline, numerical_features: list, categorical_features: list) -> list:
    """
    Return the ordered feature names that come out of the fitted pipeline.

    The ColumnTransformer stacks numerical columns first, then categorical.

    Parameters
    ----------
    pipeline             : fitted Pipeline
    numerical_features   : list[str]
    categorical_features : list[str]

    Returns
    -------
    list[str]
    """
    return numerical_features + categorical_features
