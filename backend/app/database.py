import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker

# Load environment variables from the project root .env file.
ROOT_DIR = Path(__file__).resolve().parents[2]
load_dotenv(ROOT_DIR / ".env")

SQLITE_URL = f"sqlite:///{(ROOT_DIR / 'playlist_notegpt.db').as_posix()}"
CONFIGURED_URL = os.getenv("DATABASE_URL", "").strip() or SQLITE_URL


def _create_db_engine():
    # Try the configured database URL first, falling back to SQLite if MySQL is unavailable.
    if CONFIGURED_URL.startswith("sqlite"):
        eng = create_engine(CONFIGURED_URL, connect_args={"check_same_thread": False})
        return eng, "sqlite"

    try:
        eng = create_engine(CONFIGURED_URL, pool_pre_ping=True, connect_args={"connect_timeout": 3})
        with eng.connect() as conn:
            conn.execute(text("SELECT 1"))
        return eng, "mysql"
    except Exception as exc:
        print(f"[DB Warning] Could not connect to configured database ({exc.__class__.__name__}); using SQLite fallback.")
        eng = create_engine(SQLITE_URL, connect_args={"check_same_thread": False})
        return eng, "sqlite"


engine, DB_BACKEND = _create_db_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    # Yield a SQLAlchemy session per request and close it afterward.
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
