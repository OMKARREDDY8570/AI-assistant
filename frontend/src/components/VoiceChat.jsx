import React, { useState, useEffect, useRef } from 'react';

const VoiceChat = ({ personality, onUpdateConversation, onSummaryReady }) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [pendingTranscript, setPendingTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [aiResponse, setAiResponse] = useState('');
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const wasListeningRef = useRef(false);
  const ignoreResultsRef = useRef(false);
  const shouldRestartRecognitionRef = useRef(false);
  const recognitionRef = useRef(null);
  const wsRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);
  const responseRef = useRef(null);
  const lastSentHistoryRef = useRef([]);
  const sendTimeoutRef = useRef(null);
  const pendingTranscriptRef = useRef('');

  useEffect(() => {
    // Generate session ID
    const newSessionId = Date.now().toString();
    setSessionId(newSessionId);

    // Connect to WebSocket
    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8000';
    const ws = new WebSocket(`${wsUrl}/ws/${newSessionId}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      handleWebSocketMessage(message);
    };

    ws.onclose = () => {
      setIsConnected(false);
    };

    // Initialize speech recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        if (ignoreResultsRef.current) return; // Ignore results while AI is speaking
        let finalTranscript = '';
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcriptPart = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcriptPart;
          } else {
            interim += transcriptPart;
          }
        }
        setInterimTranscript(interim);
        finalTranscript = finalTranscript.trim();
        if (finalTranscript) {
          // Clear existing timeout
          if (sendTimeoutRef.current) {
            clearTimeout(sendTimeoutRef.current);
          }
          // Append to pending transcript
          pendingTranscriptRef.current = pendingTranscriptRef.current ? pendingTranscriptRef.current + ' ' + finalTranscript : finalTranscript;
          setPendingTranscript(pendingTranscriptRef.current);
          // Set new timeout to send after pause
          sendTimeoutRef.current = setTimeout(() => {
            const rawText = pendingTranscriptRef.current.trim();
            let textToSend = sanitizeUserText(rawText);
            if (textToSend && !isAssistantGreetingOnly(rawText) && !isLikelyAIMirror(textToSend) && !lastSentHistoryRef.current.slice(-5).some(sent => sent.includes(textToSend) || textToSend.includes(sent))) {
              setTranscript((prev) => (prev ? prev + ' ' : '') + textToSend);
              lastSentHistoryRef.current.push(textToSend);
              if (lastSentHistoryRef.current.length > 10) {
                lastSentHistoryRef.current.shift();
              }
              sendMessage(textToSend);
              if (onUpdateConversation) {
                onUpdateConversation({ role: 'user', text: textToSend });
              }
            }
            setPendingTranscript('');
            setInterimTranscript('');
            pendingTranscriptRef.current = '';
          }, 1500); // 1.5 second pause
        }
      };

      recognitionRef.current.onstart = () => {
        // recognition has begun successfully
      };

      recognitionRef.current.onend = () => {
        if (shouldRestartRecognitionRef.current && !isAiSpeaking) {
          setTimeout(() => {
            try {
              recognitionRef.current.start();
              setIsListening(true);
            } catch (e) {
              console.error('Recognition restart failed:', e);
            }
          }, 250);
        }
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'no-speech' || event.error === 'network' || event.error === 'audio-capture') {
          setIsListening(false);
          shouldRestartRecognitionRef.current = false;
        }
      };
    }

    return () => {
      if (ws) ws.close();
      shouldRestartRecognitionRef.current = false;
      if (recognitionRef.current) recognitionRef.current.stop();
    };
  }, []);

  const handleWebSocketMessage = (message) => {
    if (message.type === 'conversation_started') {
      console.log('Conversation started');
    } else if (message.type === 'ai_response_chunk') {
      const chunk = message.data.chunk;
      setAiResponse(prev => prev + chunk);
    } else if (message.type === 'ai_response_complete') {
      const finalText = message.data.text;
      setAiResponse(finalText);
      speakText(finalText);
      if (onUpdateConversation) {
        onUpdateConversation({ role: 'assistant', text: finalText });
      }
    } else if (message.type === 'ai_response') {
      if (message.data.is_suspicious) {
        setAiResponse(message.data.text);
        speakText(message.data.text);
        if (onUpdateConversation) {
          onUpdateConversation({ role: 'assistant', text: message.data.text });
        }
      }
    } else if (message.type === 'summary') {
      if (onSummaryReady) {
        onSummaryReady(message.data.summary, message.data.leads);
      }
    }
  };

  const speakText = (text) => {
    if (synthRef.current) {
      if (synthRef.current.speaking) {
        synthRef.current.cancel();
      }
      
      // Stop listening before speaking
      if (recognitionRef.current && isListening) {
        shouldRestartRecognitionRef.current = false;
        wasListeningRef.current = true;
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.error('Error stopping recognition:', e);
        }
        setIsListening(false);
      } else {
        wasListeningRef.current = false;
      }
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1;
      utterance.onstart = () => {
        setIsAiSpeaking(true);
        ignoreResultsRef.current = true;
      };
      utterance.onend = () => {
        setIsAiSpeaking(false);
        ignoreResultsRef.current = false;
        if (wasListeningRef.current) {
          shouldRestartRecognitionRef.current = true;
          setTimeout(() => {
            if (recognitionRef.current) {
              try {
                recognitionRef.current.start();
                setIsListening(true);
              } catch (e) {
                console.error('Error starting recognition:', e);
              }
            }
          }, 1200);
        }
      };
      utterance.onerror = () => {
        setIsAiSpeaking(false);
        ignoreResultsRef.current = false;
        if (wasListeningRef.current) {
          shouldRestartRecognitionRef.current = true;
          setTimeout(() => {
            if (recognitionRef.current) {
              try {
                recognitionRef.current.start();
                setIsListening(true);
              } catch (e) {
                console.error('Error starting recognition:', e);
              }
            }
          }, 1200);
        }
      };
      synthRef.current.speak(utterance);
    }
  };

  const assistantCleanupPatterns = [
    /good day( this is)? priya( ai)?(,)?( the executive assistant to)? mr\.? omkar( reddy)?/gi,
    /hello( this is)? priya( ai)?(,)?( the executive assistant to)? mr\.? omkar( reddy)?/gi,
    /hey( this is)? priya( ai)?(,)?( the executive assistant to)? mr\.? omkar( reddy)?/gi,
    /i('\s?m|\s+am)?\s+(the\s+)?(executive\s+assistant|assistant)( to)?( mr\.? omkar( reddy)?)?/gi,
    /how may i assist you( today)?/gi,
    /how may i help you( today)?/gi,
    /i('?m|\s+am)? ready to assist you( today)?/gi,
    /please let me know how i may help( you)?/gi,
    /thank you for reaching out/gi,
    /could you please provide( a)? (few )?more details/gi,
    /please provide a brief overview of your personal project/gi,
  ];

  const sanitizeUserText = (text) => {
    let cleaned = text.trim();

    assistantCleanupPatterns.forEach((pattern) => {
      cleaned = cleaned.replace(pattern, '');
    });

    if (aiResponse) {
      const responseLower = aiResponse.toLowerCase().trim();
      const cleanedLower = cleaned.toLowerCase();
      if (responseLower && cleanedLower.includes(responseLower)) {
        cleaned = cleanedLower.replace(responseLower, '').trim();
      }
    }

    cleaned = cleaned.replace(/[^a-z0-9 ]+/gi, ' ').replace(/\s+/g, ' ').trim();
    return cleaned;
  };

  const isAssistantGreetingOnly = (text) => {
    const cleaned = sanitizeUserText(text);
    return cleaned.length === 0;
  };

  const isLikelyAIMirror = (text) => {
    const normalized = text.toLowerCase().trim();
    const responseNormalized = aiResponse.toLowerCase().trim();
    if (!responseNormalized) return false;
    if (responseNormalized.includes(normalized) || normalized.includes(responseNormalized)) {
      return true;
    }
    if (normalized.includes('priya') && responseNormalized.includes('priya')) {
      return true;
    }
    if (normalized.includes('executive assistant') && responseNormalized.includes('executive assistant')) {
      return true;
    }
    if (normalized.startsWith('good day') && responseNormalized.startsWith('good day')) {
      return true;
    }
    return false;
  };

  const sendMessage = (text) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'user_message',
        data: { text, personality }
      }));
    }
  };

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      shouldRestartRecognitionRef.current = true;
      setIsListening(true);
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error('Error starting recognition:', e);
      }
    }
  };

  const stopListening = () => {
    shouldRestartRecognitionRef.current = false;
    if (recognitionRef.current && isListening) {
      setIsListening(false);
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.error('Error stopping recognition:', e);
      }
    }
    // Clear any pending send
    if (sendTimeoutRef.current) {
      clearTimeout(sendTimeoutRef.current);
      sendTimeoutRef.current = null;
    }
    // Send any pending transcript immediately
    if (pendingTranscriptRef.current.trim()) {
      const rawText = pendingTranscriptRef.current.trim();
      let textToSend = sanitizeUserText(rawText);
      if (textToSend && !isAssistantGreetingOnly(rawText) && !isLikelyAIMirror(textToSend) && !lastSentHistoryRef.current.slice(-5).some(sent => sent.includes(textToSend) || textToSend.includes(sent))) {
        setTranscript((prev) => (prev ? prev + ' ' : '') + textToSend);
        lastSentHistoryRef.current.push(textToSend);
        if (lastSentHistoryRef.current.length > 10) {
          lastSentHistoryRef.current.shift();
        }
        sendMessage(textToSend);
        if (onUpdateConversation) {
          onUpdateConversation({ role: 'user', text: textToSend });
        }
      }
      setPendingTranscript('');
      setInterimTranscript('');
      pendingTranscriptRef.current = '';
    }
  };

  const endConversation = () => {
    stopListening();
    if (wsRef.current) {
      wsRef.current.send(JSON.stringify({ type: 'end_conversation' }));
    }
  };

  const clearTranscript = () => {
    setTranscript('');
    setPendingTranscript('');
    setInterimTranscript('');
    pendingTranscriptRef.current = '';
  };

  useEffect(() => {
    if (responseRef.current) {
      responseRef.current.scrollTop = responseRef.current.scrollHeight;
    }
  }, [aiResponse]);

  return (
    <div className="bg-gray-800 p-6 rounded-lg mb-4">
      <style>{`
        .animation-delay-300 { animation-delay: 0.3s; }
        .animation-delay-600 { animation-delay: 0.6s; }
      `}</style>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Voice Chat</h2>
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
          <span className="text-sm">{isConnected ? 'Connected' : 'Disconnected'}</span>
        </div>
      </div>

      <div className="flex space-x-4 mb-4">
        <button
          onClick={isListening ? stopListening : startListening}
          disabled={!isConnected}
          className={`px-4 py-2 rounded flex items-center space-x-2 ${isListening ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'} disabled:opacity-50`}
        >
          {isListening ? (
            <>
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>
              </svg>
              <span>Stop Listening</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>
              </svg>
              <span>Start Listening</span>
            </>
          )}
        </button>
        <button
          onClick={endConversation}
          className="px-4 py-2 bg-gray-600 hover:bg-gray-700 rounded"
        >
          End Conversation
        </button>
        <button
          onClick={clearTranscript}
          className="px-4 py-2 bg-gray-600 hover:bg-gray-700 rounded"
        >
          Clear
        </button>
      </div>

      {isListening && (
        <div className="mb-4 flex justify-center">
          <div className="relative flex items-center justify-center">
            {/* Microphone Icon */}
            <svg className="w-12 h-12 text-red-500" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>
            </svg>
            {/* Wave Animation Circles */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 border-2 border-red-500 rounded-full animate-ping opacity-75"></div>
              <div className="absolute w-20 h-20 border border-red-400 rounded-full animate-ping opacity-50 animation-delay-300"></div>
              <div className="absolute w-24 h-24 border border-red-300 rounded-full animate-ping opacity-25 animation-delay-600"></div>
            </div>
          </div>
          <div className="ml-4">
            <span className="text-lg font-semibold text-red-400">Listening...</span>
          </div>
        </div>
      )}

      {isAiSpeaking && (
        <div className="mb-4">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-blue-500 rounded-full animate-pulse"></div>
            <span>Priya is speaking...</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h3 className="font-semibold mb-2">Your Speech:</h3>
          <div className="bg-gray-700 p-3 rounded min-h-[100px]">
            {(transcript || pendingTranscript || interimTranscript) ? (
              <>
                {transcript + (pendingTranscript ? ' ' + pendingTranscript : '') + (interimTranscript ? ' ' + interimTranscript : '')}
              </>
            ) : 'Start speaking...'}
          </div>
        </div>
        <div>
          <h3 className="font-semibold mb-2">Priya's Response:</h3>
          <div ref={responseRef} className="bg-gray-700 p-3 rounded min-h-[100px] max-h-[260px] overflow-y-auto whitespace-pre-wrap break-words">{aiResponse || 'Waiting for response...'}</div>
        </div>
      </div>
    </div>
  );
};

export default VoiceChat;