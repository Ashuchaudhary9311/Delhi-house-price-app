# 🏠 Delhi House Price Predictor

A production-quality ML web application that predicts house prices in the Delhi NCR market.  
Built with **Django REST Framework** (backend) + **React.js** (frontend) + **scikit-learn** (ML).

---

## 🏗️ Project Structure

```
delhi_house_price_app/
├── backend/
│   ├── house_prediction/     # Django project settings & root URLs
│   ├── predictor/
│   │   ├── ml/
│   │   │   ├── preprocess.py              # Data cleaning + sklearn pipeline
│   │   │   ├── train.py                   # Training script (run standalone)
│   │   │   ├── predict.py                 # Inference class
│   │   │   ├── best_house_price_model.pkl # Saved best model (auto-generated)
│   │   │   ├── pipeline.pkl               # Saved preprocessing pipeline
│   │   │   └── model_metadata.json        # Metrics + feature names
│   │   ├── models.py        # PredictionLog ORM model
│   │   ├── serializers.py   # DRF serializers
│   │   ├── views.py         # API views (train / predict / model-info)
│   │   └── urls.py          # predictor URL patterns
│   ├── manage.py
│   └── db.sqlite3           # SQLite (auto-created on migrate)
│
├── frontend/
│   ├── public/index.html
│   └── src/
│       ├── App.js
│       ├── index.js / index.css
│       ├── components/      # Navbar, Footer, Toast, LoadingSpinner
│       ├── pages/           # HomePage, PredictPage, AnalyticsPage
│       └── utils/           # api.js, formatters.js
│
├── dataset/
│   └── Delhi_v2.csv         # Source dataset (~7,700 listings)
│
├── requirements.txt
└── README.md
```

---

## ⚙️ Prerequisites

| Tool    | Version |
|---------|---------|
| Python  | 3.10+   |
| Node.js | 18+     |
| npm     | 9+      |

---

## 🚀 Quick Start

### 1 – Clone / download

```bash
git clone <repo-url>
cd delhi_house_price_app
```

### 2 – Backend setup

```bash
cd backend

# Create and activate a virtual environment (recommended)
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install Python dependencies
pip install -r ../requirements.txt

# Apply database migrations
python manage.py migrate

# (Optional) Train the model from the CLI
python predictor/ml/train.py

# Start the Django dev server
python manage.py runserver
```

Backend is now running at **http://localhost:8000**

### 3 – Frontend setup

Open a second terminal:

```bash
cd frontend
npm install
npm start
```

Frontend is now running at **http://localhost:3000**

---

## 📡 REST API Endpoints

| Method | Endpoint        | Description                                  |
|--------|-----------------|----------------------------------------------|
| POST   | /api/train/     | Trigger model training on the full dataset   |
| POST   | /api/predict/   | Predict price from JSON feature values       |
| GET    | /api/model-info/| Return model name, metrics, feature list     |

### Example: Predict

```http
POST http://localhost:8000/api/predict/
Content-Type: application/json

{
  "area": 1200,
  "Bedrooms": 3,
  "Bathrooms": 2,
  "Balcony": 1,
  "Status": "Ready to Move",
  "neworold": "New Property",
  "Furnished_status": "Semi-Furnished",
  "type_of_building": "Flat",
  "locality": "sector 79",
  "Landmarks": "Metro"
}
```

Response:
```json
{
  "predicted_price": 8450000.0,
  "model_used": "RandomForestRegressor"
}
```

---

## 📱 Running on Other Devices (Local Network)

To run the application and access it from another device (like your phone or another laptop on the same Wi-Fi network):

1. **Find your computer's local IP address** (e.g., `192.168.1.5`):
   - Windows: Run `ipconfig` and look for "IPv4 Address".
   - Mac/Linux: Run `ifconfig` or `ip a` and look for "inet".
2. **Start the backend** bound to all network interfaces:
   ```bash
   python manage.py runserver 0.0.0.0:8000
   ```
3. **Start the frontend** normally:
   ```bash
   npm start
   ```
   *Note: React's development server automatically listens on all interfaces (0.0.0.0:3000) and will proxy API requests to the backend.*
4. **Access the app** on your other device by navigating to:
   **`http://<your-local-ip>:3000`**

---

## 🤖 ML Pipeline

1. **Data cleaning** – duplicate removal, locality extraction from address, outlier clipping (1st–99th percentile).
2. **Feature identification** – numerical vs categorical split done automatically.
3. **Preprocessing** – median imputation + StandardScaler (numerical), constant imputation + OrdinalEncoder (categorical).
4. **Model competition** – Linear Regression, Random Forest, Gradient Boosting, XGBoost trained on 80% split.
5. **Auto-selection** – highest R² on 20% hold-out wins.
6. **Serialisation** – `joblib.dump()` saves model + pipeline; metadata JSON stores all metrics.

### Results on Delhi_v2.csv

| Model              | R²    | MAE       | RMSE      |
|--------------------|-------|-----------|-----------|
| RandomForest ★     | 0.726 | ₹20.1 L   | ₹30.2 L   |
| XGBoost            | 0.711 | ₹20.2 L   | ₹31.0 L   |
| Linear Regression  | 0.700 | ₹21.6 L   | ₹31.6 L   |
| Gradient Boosting  | 0.662 | ₹23.2 L   | ₹33.5 L   |

---

## 🔒 Security Notes

- CSRF protection is enabled by Django middleware.
- All inputs are validated by DRF serializers before reaching the ML layer.
- `SECRET_KEY` and `DEBUG=True` should be overridden via environment variables in production.
- `CORS_ALLOW_ALL_ORIGINS` is set to `True` for development; restrict to your domain in production.

---

## 📦 Production Deployment

```bash
# Backend
pip install gunicorn
gunicorn house_prediction.wsgi:application --bind 0.0.0.0:8000 --workers 4

# Frontend
npm run build
# Serve the build/ folder with Nginx or any static host
```

---

## 📄 License

MIT
