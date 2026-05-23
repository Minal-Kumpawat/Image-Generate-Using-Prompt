import os
import sqlite3
from typing import List, Dict, Any, Optional

DB_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
DB_PATH = os.path.join(DB_DIR, "history.db")

def init_db():
    """Initializes the SQLite database and creates the history table if it doesn't exist."""
    os.makedirs(DB_DIR, exist_ok=True)
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS image_history (
                id TEXT PRIMARY KEY,
                prompt TEXT NOT NULL,
                revised_prompt TEXT,
                image_url TEXT NOT NULL,
                model TEXT NOT NULL,
                size TEXT NOT NULL,
                quality TEXT NOT NULL,
                style TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        conn.commit()

def save_image_record(
    id: str,
    prompt: str,
    revised_prompt: Optional[str],
    image_url: str,
    model: str,
    size: str,
    quality: str,
    style: str,
    created_at: str
) -> Dict[str, Any]:
    """Saves a new generated image metadata record to the database."""
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO image_history (id, prompt, revised_prompt, image_url, model, size, quality, style, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (id, prompt, revised_prompt, image_url, model, size, quality, style, created_at)
        )
        conn.commit()
        
        # Retrieve and return the newly created row
        cursor.execute("SELECT * FROM image_history WHERE id = ?", (id,))
        row = cursor.fetchone()
        return dict(row) if row else {}

def get_all_history() -> List[Dict[str, Any]]:
    """Retrieves all generated image records, sorted by creation date descending."""
    if not os.path.exists(DB_PATH):
        return []
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM image_history ORDER BY created_at DESC")
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

def get_image_record(id: str) -> Optional[Dict[str, Any]]:
    """Retrieves a single image record by ID."""
    if not os.path.exists(DB_PATH):
        return None
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM image_history WHERE id = ?", (id,))
        row = cursor.fetchone()
        return dict(row) if row else None

def delete_image_record(id: str) -> bool:
    """Deletes an image record from the database. Returns True if deleted."""
    if not os.path.exists(DB_PATH):
        return False
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM image_history WHERE id = ?", (id,))
        conn.commit()
        return cursor.rowcount > 0
