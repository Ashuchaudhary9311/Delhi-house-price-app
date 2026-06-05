"""
serializers.py  –  DRF serializers for request/response validation.

Using explicit serializer classes (rather than inline dicts) gives us:
  - Automatic type coercion and validation
  - Clear API documentation
  - Consistent error messages
"""

from rest_framework import serializers


class PredictSerializer(serializers.Serializer):
    """
    Validates and coerces the JSON body sent to POST /api/predict/.

    All fields except area, Bedrooms, and Bathrooms are optional because
    the preprocessing pipeline will impute missing values.
    """

    # ── Numerical features ────────────────────────────────────────────────────
    area        = serializers.FloatField(
        min_value=0, help_text="Built-up area in square feet"
    )
    Bedrooms    = serializers.FloatField(
        min_value=0, max_value=20, help_text="Number of bedrooms"
    )
    Bathrooms   = serializers.FloatField(
        min_value=0, max_value=20, help_text="Number of bathrooms"
    )
    Balcony     = serializers.FloatField(
        required=False, allow_null=True, default=None,
        help_text="Number of balconies (0 / 1 / 2 …)"
    )
    parking     = serializers.FloatField(
        required=False, allow_null=True, default=None,
        help_text="Number of parking spots"
    )
    Lift        = serializers.FloatField(
        required=False, allow_null=True, default=None,
        help_text="1 if lift available, else 0"
    )

    # ── Categorical features ───────────────────────────────────────────────────
    Status = serializers.ChoiceField(
        choices=['Ready to Move', 'Under Construction', 'Unknown'],
        required=False, default='Unknown',
        help_text="Construction status"
    )
    neworold = serializers.ChoiceField(
        choices=['New Property', 'Resale', 'Unknown'],
        required=False, default='Unknown',
        help_text="New property or resale"
    )
    Furnished_status = serializers.ChoiceField(
        choices=['Furnished', 'Semi-Furnished', 'Unfurnished', 'Unknown'],
        required=False, default='Unknown',
        help_text="Furnishing status"
    )
    Landmarks = serializers.CharField(
        required=False, allow_blank=True, default='Unknown',
        max_length=200, help_text="Nearby landmark (Metro, School, etc.)"
    )
    type_of_building = serializers.ChoiceField(
        choices=['Flat', 'Individual House', 'Unknown'],
        required=False, default='Unknown',
        help_text="Type of building"
    )
    locality = serializers.CharField(
        required=False, allow_blank=True, default='Unknown',
        max_length=200, help_text="Locality / micro-market (e.g. 'sector 79')"
    )


class TrainResponseSerializer(serializers.Serializer):
    """Response schema for POST /api/train/."""
    status     = serializers.CharField()
    best_model = serializers.CharField()
    r2_score   = serializers.FloatField()
    mae        = serializers.FloatField()
    rmse       = serializers.FloatField()


class PredictResponseSerializer(serializers.Serializer):
    """Response schema for POST /api/predict/."""
    predicted_price = serializers.FloatField()
    model_used      = serializers.CharField()
