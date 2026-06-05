from django.contrib import admin
from .models import PredictionLog

@admin.register(PredictionLog)
class PredictionLogAdmin(admin.ModelAdmin):
    list_display  = ['id', 'predicted_price', 'model_used', 'created_at']
    list_filter   = ['model_used']
    search_fields = ['model_used']
    readonly_fields = ['input_features', 'predicted_price', 'model_used', 'created_at']
