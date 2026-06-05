"""
Django ORM models for the predictor app.

PredictionLog stores each prediction request for auditing and analytics.
We intentionally keep the schema minimal – the heavy state is in the ML files.
"""

from django.db import models
from django.utils import timezone


class PredictionLog(models.Model):
    """
    Audit log of every price prediction served by the API.

    Fields
    ------
    input_features : JSONField  raw user input
    predicted_price: float      price returned to the user (INR)
    model_used     : str        name of the model that produced the prediction
    created_at     : datetime   UTC timestamp of the request
    """
    input_features  = models.JSONField(help_text="Raw feature dict from the user")
    predicted_price = models.FloatField(help_text="Predicted price in INR")
    model_used      = models.CharField(max_length=100, default='', help_text="Model name")
    created_at      = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['-created_at']
        verbose_name     = 'Prediction Log'
        verbose_name_plural = 'Prediction Logs'

    def __str__(self):
        return f"₹{self.predicted_price:,.0f}  @  {self.created_at:%Y-%m-%d %H:%M}"
