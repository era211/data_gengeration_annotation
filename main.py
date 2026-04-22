"""Main FastAPI application entry point."""
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from contextlib import asynccontextmanager
from pathlib import Path
import logging

from backend.database import init_db, SessionLocal, EventAttributeDefinition
from backend.routes import projects, datasets, generation, event_attributes, auth

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def init_event_attributes():
    """Initialize event attribute definitions if they don't exist."""
    from backend.event_schema import EVENT_ATTRIBUTE_SCHEMA
    from datetime import datetime

    db = SessionLocal()
    try:
        existing = db.query(EventAttributeDefinition).first()
        if existing:
            logger.info("Event attributes already initialized")
            return

        order_counter = 0
        for category in EVENT_ATTRIBUTE_SCHEMA["categories"]:
            for attr in category["attributes"]:
                definition = EventAttributeDefinition(
                    category=category["id"],
                    category_name=category["name"],
                    attribute_key=attr["id"],
                    attribute_name=attr["name"],
                    attribute_type=attr["type"],
                    description=attr.get("description"),
                    is_required=attr.get("required", False),
                    options=attr.get("options"),
                    order=order_counter,
                    is_active=True,
                    created_at=datetime.utcnow(),
                    updated_at=datetime.utcnow(),
                )
                db.add(definition)
                order_counter += 1

        db.commit()
        logger.info(f"Successfully initialized {order_counter} event attributes across {len(EVENT_ATTRIBUTE_SCHEMA['categories'])} categories")
    except Exception as e:
        logger.error(f"Error initializing event attributes: {e}")
        db.rollback()
    finally:
        db.close()


def init_default_users():
    """Initialize default users if they don't exist."""
    from backend.routes.auth import init_default_users as init_users
    db = SessionLocal()
    try:
        init_users(db)
        logger.info("Default users initialized")
    except Exception as e:
        logger.error(f"Error initializing default users: {e}")
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    init_event_attributes()
    init_default_users()
    yield


app = FastAPI(
    title="数据集生成与标注系统",
    description="A system for dataset generation and data annotation with event attribute support",
    version="2.0.0",
    lifespan=lifespan,
)

# Register API routers
app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(datasets.router)
app.include_router(generation.router)
app.include_router(event_attributes.router)

# Serve static frontend files
frontend_dir = Path(__file__).parent / "frontend"
app.mount("/static", StaticFiles(directory=str(frontend_dir)), name="static")


@app.get("/", response_class=FileResponse)
async def serve_index():
    return str(frontend_dir / "index.html")


@app.get("/{path:path}", response_class=FileResponse)
async def serve_spa(path: str):
    """SPA fallback – always return index.html for unknown client-side routes.
    Static assets (CSS, JS, etc.) are served by the /static mount above."""
    return str(frontend_dir / "index.html")
