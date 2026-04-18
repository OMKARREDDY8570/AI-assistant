import aiosqlite
import asyncio
from typing import List, Dict, Any

class Database:
    def __init__(self, db_path: str = "proxicall.db"):
        self.db_path = db_path

    async def init_db(self):
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute('''
                CREATE TABLE IF NOT EXISTS conversations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    user_message TEXT,
                    ai_response TEXT,
                    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            await db.execute('''
                CREATE TABLE IF NOT EXISTS leads (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    name TEXT,
                    email TEXT,
                    purpose TEXT,
                    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            await db.commit()

    async def save_conversation(self, session_id: str, user_message: str, ai_response: str):
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute(
                "INSERT INTO conversations (session_id, user_message, ai_response) VALUES (?, ?, ?)",
                (session_id, user_message, ai_response)
            )
            await db.commit()

    async def save_lead(self, session_id: str, name: str = None, email: str = None, purpose: str = None):
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute(
                "INSERT INTO leads (session_id, name, email, purpose) VALUES (?, ?, ?, ?)",
                (session_id, name, email, purpose)
            )
            await db.commit()

    async def get_conversations(self, session_id: str) -> List[Dict[str, Any]]:
        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                "SELECT user_message, ai_response, timestamp FROM conversations WHERE session_id = ? ORDER BY timestamp",
                (session_id,)
            )
            rows = await cursor.fetchall()
            return [{"user": row[0], "ai": row[1], "timestamp": row[2]} for row in rows]

    async def get_leads(self, session_id: str) -> List[Dict[str, Any]]:
        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                "SELECT name, email, purpose, timestamp FROM leads WHERE session_id = ? ORDER BY timestamp",
                (session_id,)
            )
            rows = await cursor.fetchall()
            return [{"name": row[0], "email": row[1], "purpose": row[2], "timestamp": row[3]} for row in rows]

# Global database instance
db = Database()

async def init_database():
    await db.init_db()