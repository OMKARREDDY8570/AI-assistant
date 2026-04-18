import React from 'react';

const Transcript = ({ messages }) => {
  // Connected to parent App conversation state
  return (
    <div className="bg-slate-900/95 border border-slate-800 p-5 rounded-3xl shadow-lg shadow-slate-950/20">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Conversation Transcript</h3>
        <span className="text-sm text-slate-400">Live view</span>
      </div>
      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-2">
        {messages.length === 0 ? (
          <div className="rounded-2xl bg-slate-800 p-4 text-slate-400">No transcript yet. Start speaking to begin the session.</div>
        ) : (
          messages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={`rounded-3xl p-4 ${message.role === 'user' ? 'bg-slate-800 text-slate-100 ml-auto max-w-[85%]' : 'bg-teal-500/10 border border-teal-500/20 text-teal-100 max-w-[90%]'}`}
            >
              <div className="text-xs uppercase tracking-[0.2em] text-slate-500 mb-2">{message.role === 'user' ? 'You' : 'Priya'}</div>
              <div className="whitespace-pre-wrap break-words text-sm">{message.text}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Transcript;