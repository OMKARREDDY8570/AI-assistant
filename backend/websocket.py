import json
import uuid
from fastapi import WebSocket, WebSocketDisconnect
from services.groq_client import GroqClient
from services.scam_detector import ScamDetector
from services.lead_extractor import LeadExtractor
from services.summarizer import Summarizer
from database import db

class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[str, WebSocket] = {}
        self.conversation_history: dict[str, list] = {}  # Store messages per session
        self.groq_client = GroqClient()
        self.scam_detector = ScamDetector()
        self.lead_extractor = LeadExtractor()
        self.summarizer = Summarizer(self.groq_client)

    async def connect(self, websocket: WebSocket, session_id: str):
        await websocket.accept()
        self.active_connections[session_id] = websocket
        if session_id not in self.conversation_history:
            self.conversation_history[session_id] = []

    def disconnect(self, session_id: str):
        if session_id in self.active_connections:
            del self.active_connections[session_id]
        if session_id in self.conversation_history:
            del self.conversation_history[session_id]

    async def send_personal_message(self, message: str, session_id: str):
        if session_id in self.active_connections:
            await self.active_connections[session_id].send_text(message)

    async def broadcast(self, message: str):
        for connection in self.active_connections.values():
            await connection.send_text(message)

    async def handle_message(self, message: dict, session_id: str):
        message_type = message.get("type")
        data = message.get("data", {})

        if message_type == "start_conversation":
            await self.send_personal_message(json.dumps({"type": "conversation_started"}), session_id)

        elif message_type == "user_message":
            user_text = data.get("text", "")
            personality = data.get("personality", "formal")

            # Append user message to history
            self.conversation_history[session_id].append({"role": "user", "content": user_text})

            # Check for scam
            if self.scam_detector.is_suspicious(user_text):
                response = self.scam_detector.get_response()
                await self.send_personal_message(json.dumps({
                    "type": "ai_response",
                    "data": {"text": response, "is_suspicious": True}
                }), session_id)
                # Append assistant response to history
                self.conversation_history[session_id].append({"role": "assistant", "content": response})
                await db.save_conversation(session_id, user_text, response)
                return

            # Extract lead info
            lead_info = self.lead_extractor.extract_lead_info(user_text)
            if any(lead_info.values()):
                await db.save_lead(session_id, **lead_info)

            # Get AI response with full history
            response_text = ""
            async for chunk in self.groq_client.stream_response(self.conversation_history[session_id], personality):
                response_text += chunk
                await self.send_personal_message(json.dumps({
                    "type": "ai_response_chunk",
                    "data": {"chunk": chunk}
                }), session_id)

            await self.send_personal_message(json.dumps({
                "type": "ai_response_complete",
                "data": {"text": response_text}
            }), session_id)

            # Append assistant response to history
            self.conversation_history[session_id].append({"role": "assistant", "content": response_text})

            # Save conversation
            await db.save_conversation(session_id, user_text, response_text)

        elif message_type == "end_conversation":
            # Generate summary
            conversations = await db.get_conversations(session_id)
            if conversations:
                summary = await self.summarizer.generate_summary(conversations)
                await self.send_personal_message(json.dumps({
                    "type": "summary",
                    "data": {"summary": summary, "leads": await db.get_leads(session_id)}
                }), session_id)

manager = ConnectionManager()