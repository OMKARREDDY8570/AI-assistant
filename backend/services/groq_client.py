import os
from groq import Groq
from typing import AsyncGenerator
import asyncio
from dotenv import load_dotenv

load_dotenv()

class GroqClient:
    def __init__(self):
        self.client = None
        self.model = "openai/gpt-oss-120b"  # Trying the requested model
        self.system_prompt = """You are Priya AI, the dedicated executive assistant to Mr. Omkar Reddy. Speak politely, concisely, and professionally. Handle scheduling, business inquiries, freelance requests, and general questions on behalf of Mr. Omkar Reddy. If the user repeats the greeting or introduces themselves as an assistant, do not mirror the exact greeting back. Instead, respond with a clear next step or a direct question about how you can help. Always represent Mr. Omkar Reddy clearly and keep responses brief and polite. If something seems like a scam, respond cautiously and direct people to official channels."""

    def _get_client(self):
        if self.client is None:
            api_key = os.getenv("GROQ_API_KEY")
            if not api_key:
                raise ValueError("GROQ_API_KEY not found in environment variables")
            self.client = Groq(api_key=api_key)
        return self.client

    async def stream_response(self, messages: list, personality: str = "formal") -> AsyncGenerator[str, None]:
        # Adjust prompt based on personality
        personality_prompts = {
            "formal": "Maintain a formal and professional tone.",
            "friendly": "Be warm and approachable.",
            "strict": "Be direct and firm."
        }
        system_content = f"{self.system_prompt} {personality_prompts.get(personality, '')}"

        # Prepare messages for Groq
        groq_messages = [{"role": "system", "content": system_content}]
        groq_messages.extend(messages)

        try:
            client = self._get_client()
            stream = client.chat.completions.create(
                model=self.model,
                messages=groq_messages,
                stream=True,
                max_tokens=150  # Keep responses short
            )

            for chunk in stream:
                if chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content
        except Exception as e:
            yield f"Error: {str(e)}"

    async def generate_summary(self, conversation: list) -> str:
        conversation_text = "\n".join([f"User: {msg['user']}\nAI: {msg['ai']}" for msg in conversation])
        prompt = f"Summarize this conversation, including key points, intent, and action items:\n{conversation_text}"

        messages = [
            {"role": "system", "content": "You are a summarization assistant. Provide concise summaries."},
            {"role": "user", "content": prompt}
        ]

        try:
            client = self._get_client()
            response = client.chat.completions.create(
                model=self.model,
                messages=messages,
                max_tokens=200
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"Summary error: {str(e)}"