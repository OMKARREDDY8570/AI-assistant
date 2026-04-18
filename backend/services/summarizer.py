from .groq_client import GroqClient
from typing import List, Dict, Any

class Summarizer:
    def __init__(self, groq_client: GroqClient):
        self.groq_client = groq_client

    async def generate_summary(self, conversation: List[Dict[str, Any]]) -> str:
        return await self.groq_client.generate_summary(conversation)