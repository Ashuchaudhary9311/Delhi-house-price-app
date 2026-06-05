"""
views.py  –  DRF API views for train, predict, and model-info endpoints.

Each view is a class-based APIView for clear separation of HTTP methods
and consistent error handling through the DRF exception framework.
"""

import logging
import json
import numpy as np
import pandas as pd
from pathlib import Path

from django.conf import settings
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from .serializers import PredictSerializer
from .ml.predict import get_predictor

logger = logging.getLogger(__name__)


# ─── JSON-safe helper ─────────────────────────────────────────────────────────
def jsonify(obj):
    """
    Recursively convert numpy/pandas scalars to native Python types
    so they can be stored in Django's JSONField without CHECK errors.
    """
    if isinstance(obj, dict):
        return {k: jsonify(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [jsonify(v) for v in obj]
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, (np.floating, float)) and (np.isnan(obj) or np.isinf(obj)):
        return None
    if isinstance(obj, np.floating):
        return float(obj)
    if isinstance(obj, np.ndarray):
        return obj.tolist()
    if pd.isna(obj) if not isinstance(obj, (dict, list)) else False:
        return None
    return obj


class TrainView(APIView):
    """
    POST /api/train/

    Triggers model training synchronously (dataset is ~7 k rows, < 30 s).
    Reloads the predictor cache after training completes.
    """

    def post(self, request):
        from .ml.train import train_and_save

        dataset_path = getattr(settings, 'DATASET_PATH', None)
        logger.info("Train request received; dataset=%s", dataset_path)

        try:
            result = train_and_save(str(dataset_path))
            get_predictor().reload()
            return Response(result, status=status.HTTP_200_OK)
        except Exception as exc:
            logger.exception("Training failed: %s", exc)
            return Response({'error': str(exc)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class PredictView(APIView):
    """
    POST /api/predict/

    Accepts a JSON body with house features and returns a price prediction.
    Input is validated by PredictSerializer before reaching the ML model.
    """

    def post(self, request):
        # ── Validate input ─────────────────────────────────────────────────
        serializer = PredictSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {'error': 'Invalid input', 'details': serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        features = dict(serializer.validated_data)
        # Replace None values with float NaN so the pipeline can impute them
        clean_features = {k: (np.nan if v is None else v) for k, v in features.items()}

        # ── Predict ────────────────────────────────────────────────────────
        try:
            predictor       = get_predictor()
            predicted_price = predictor.predict_price(clean_features)
            model_used      = predictor.metadata.get('best_model', 'unknown')

            # Persist audit log – convert values to JSON-safe types first
            try:
                from .models import PredictionLog
                safe_features = jsonify(clean_features)
                PredictionLog.objects.create(
                    input_features=safe_features,
                    predicted_price=float(predicted_price),
                    model_used=model_used,
                )
            except Exception as db_err:
                logger.warning("Could not save prediction log: %s", db_err)

            return Response(
                {'predicted_price': predicted_price, 'model_used': model_used},
                status=status.HTTP_200_OK,
            )

        except FileNotFoundError as e:
            return Response({'error': str(e)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except Exception as exc:
            logger.exception("Prediction failed: %s", exc)
            return Response({'error': str(exc)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ModelInfoView(APIView):
    """
    GET /api/model-info/

    Returns metadata about the currently deployed model.
    """

    def get(self, request):
        try:
            info = get_predictor().get_model_info()
            return Response(info, status=status.HTTP_200_OK)
        except FileNotFoundError as e:
            return Response({'error': str(e), 'trained': False}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except Exception as exc:
            logger.exception("Model info failed: %s", exc)
            return Response({'error': str(exc)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
