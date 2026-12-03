from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import CORS_ORIGINS
from app.database import create_db_and_tables
from app.routers import auth, records


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    yield


app = FastAPI(
    title="Verdantix Billing API",
    version="0.1.0",
    description="API for Verdantix billing users and workspace records.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

api = FastAPI()
api.include_router(auth.router)
api.include_router(records.router)
app.mount("/api", api)


@app.get("/health", tags=["health"])
def health():
    return {"status": "ok", "service": "verdantix-billing-api"}
