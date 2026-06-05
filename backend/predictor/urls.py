"""
predictor/urls.py  –  URL patterns for the predictor app.

Mounted at /api/ by the root urls.py, so the full paths are:
    POST /api/train/
    POST /api/predict/
    GET  /api/model-info/
"""

from django.urls import path
from .views import TrainView, PredictView, ModelInfoView

app_name = 'predictor'

urlpatterns = [
    path('train/',      TrainView.as_view(),     name='train'),
    path('predict/',    PredictView.as_view(),   name='predict'),
    path('model-info/', ModelInfoView.as_view(), name='model_info'),
]
