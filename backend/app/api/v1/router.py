from fastapi import APIRouter
from app.api.v1.endpoints import auth, detection, analysis, analytics

api_router = APIRouter()

api_router.include_router(auth.router, tags=["authentication"])
api_router.include_router(detection.router, tags=["detections"])
api_router.include_router(analysis.router, tags=["analysis"])
api_router.include_router(analytics.router, tags=["analytics"])