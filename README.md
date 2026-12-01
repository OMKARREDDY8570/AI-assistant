# ProxiCall AI

An AI-powered voice receptionist web application with real-time voice interaction.

## Features

- Real-time voice conversation with AI (Priya)
- Web Speech API for input
- Streaming AI responses via Groq API
- Scam detection
- Lead capture
- Personality modes (Formal, Friendly, Strict)
- Dark mode UI
- SQLite database for conversations and leads

## Tech Stack

- **Frontend**: React + Vite, TailwindCSS
- **Backend**: Python FastAPI, WebSockets
- **AI**: Groq API (Llama 3 70B)
- **Database**: SQLite

## Local Development

### Prerequisites

- Python 3.8+
- Node.js 16+
- Groq API key

### Backend Setup

1. Navigate to backend directory:
   ```bash
   cd proxicall-ai/backend
   ```

2. Create virtual environment:
   ```bash
   python -m venv venv
   ```

3. Activate virtual environment:
   - Windows: `venv\Scripts\activate`
   - macOS/Linux: `source venv/bin/activate`

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

5. Create `.env` file:
   ```bash
   cp .env.example .env
   ```
   Add your Groq API key to `.env`

6. Run the backend:
   ```bash
   python main.py
   ```
   Server will start on http://localhost:8000

### Frontend Setup

1. Navigate to frontend directory:
   ```bash
   cd proxicall-ai/frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start development server:
   ```bash
   npm run dev
   ```
   Frontend will be available on http://localhost:5173

### Running the Application

1. Start the backend server
2. Start the frontend development server
3. Open http://localhost:5173 in your browser
4. Click "Start Listening" to begin voice conversation

## Deployment

### Backend (Render)

1. Create a new Web Service on Render
2. Connect your GitHub repository
3. Set build command: `pip install -r requirements.txt`
4. Set start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add environment variable: `GROQ_API_KEY`
6. Deploy

### Frontend (Vercel)

1. Create a new project on Vercel
2. Connect your GitHub repository (frontend folder)
3. Vercel will auto-detect Vite settings
4. Update API URLs in production (change localhost to your Render URL)
5. Deploy

## Environment Variables

Create a `.env` file in the backend directory:

```
GROQ_API_KEY=your_groq_api_key_here
```

## Project Structure

```
proxicall-ai/
├── backend/
│   ├── main.py                 # FastAPI app
│   ├── websocket.py            # WebSocket handling
│   ├── database.py             # SQLite database operations
│   ├── services/
│   │   ├── groq_client.py      # Groq API client
│   │   ├── scam_detector.py    # Scam detection logic
│   │   ├── lead_extractor.py   # Lead information extraction
│   │   └── summarizer.py       # Conversation summarization
│   ├── requirements.txt        # Python dependencies
│   └── .env.example            # Environment variables template
└── frontend/
    ├── src/
    │   ├── App.jsx             # Main React app
    │   ├── main.jsx            # React entry point
    │   ├── index.css           # Global styles
    │   └── components/
    │       ├── VoiceChat.jsx   # Voice interaction component
    │       ├── Transcript.jsx  # Conversation transcript
    │       └── Summary.jsx     # Session summary
    ├── package.json            # Node dependencies
    ├── vite.config.js          # Vite configuration
    ├── tailwind.config.js      # Tailwind configuration
    ├── postcss.config.js       # PostCSS configuration
    └── index.html              # HTML template
```

## API Endpoints

- `GET /` - Health check
- `WebSocket /ws/{session_id}` - Real-time communication

## WebSocket Messages

### Client to Server

- `{"type": "start_conversation"}` - Start new conversation
- `{"type": "user_message", "data": {"text": "...", "personality": "formal"}}` - Send user message
- `{"type": "end_conversation"}` - End conversation and generate summary

### Server to Client

- `{"type": "conversation_started"}` - Conversation initialized
- `{"type": "ai_response_chunk", "data": {"chunk": "..."}}` - Streaming AI response
- `{"type": "summary", "data": {"summary": "...", "leads": [...]}}` - Conversation summary

## Browser Compatibility

- Chrome/Edge: Full support (Web Speech API + Web Audio)
- Firefox: Limited support (may require flags)
- Safari: Limited support

## Security Notes

- API keys are stored server-side only
- No user data persisted without consent
- Scam detection helps prevent malicious interactions

## License

MIT License

---

## ❤️ Support My Work

If you find this project useful, consider supporting its development.

[![Donate with Razorpay](https://img.shields.io/badge/Donate-Razorpay-blue?style=for-the-badge&logo=razorpay)](https://razorpay.me/@omkarreddy)
