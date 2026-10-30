from fastapi import Depends, FastAPI
from sqlalchemy import text
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware

from app.analytics import router as analytics_router
from app.analytics_test_data import router as analytics_test_data_router
from app.database import get_db

app = FastAPI(title="Voaice Server")
app.include_router(analytics_router)
# REMOVE WITH AnalyticsTestDataPanel.tsx: local-only test-data submission route.
app.include_router(analytics_test_data_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def read_root() -> dict[str, str]:
    return {"message": "Hello, FastAPI!"}

@app.get("/db-health")
def check_database(db: Session = Depends(get_db)):
    result = db.execute(text("SELECT 1")).scalar_one()

    return {
        "database_connected": True,
        "result": result,
    }
