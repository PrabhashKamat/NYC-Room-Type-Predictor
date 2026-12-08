from fastapi import FastAPI
import pandas as pd
from pydantic import BaseModel, Field
import joblib
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # restrict this in production
    allow_methods=["*"],
    allow_headers=["*"],
)

# Input features (X)
COLUMNS = [
    'neighbourhood_group',
    'neighbourhood',
    'latitude',
    'longitude',
    'price',
    'minimum_nights',
    'number_of_reviews',
    'reviews_per_month',
    'calculated_host_listings_count',
    'availability_365'
]

# Load trained ML pipeline
model = joblib.load("Model_Pipeline.pkl")


# Pydantic Model = Input Validation
class Features(BaseModel):

    latitude: float = Field(..., ge=-90, le=90)

    longitude: float = Field(..., ge=-180, le=180)

    price: float = Field(..., gt=0)

    minimum_nights: int = Field(..., ge=1, le=365)

    number_of_reviews: int = Field(..., ge=0)

    reviews_per_month: float = Field(..., ge=0)

    calculated_host_listings_count: int = Field(..., ge=0)

    availability_365: int = Field(..., ge=0, le=365)

    neighbourhood_group: str = Field(..., min_length=1)

    neighbourhood: str = Field(..., min_length=1)


# GET API
@app.get('/')
def greet():
    return {"message": "Hello Guys!"}


# POST API = Prediction
@app.post('/predict')
def predict(features: Features):

    # Convert input into DataFrame
    row = pd.DataFrame(
        [features.model_dump()],
        columns=COLUMNS
    )

    # Predict room type
    prediction = model.predict(row)[0]

    # Return prediction
    return {
        "predicted_room_type": str(prediction)
    }
