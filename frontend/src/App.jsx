import React, { useState, useEffect } from 'react';
import VoiceChat from './components/VoiceChat';
import Transcript from './components/Transcript';
import Summary from './components/Summary';

function App() {
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [personality, setPersonality] = useState('formal');
  const [messages, setMessages] = useState([]);
  const [summary, setSummary] = useState('');
  const [leads, setLeads] = useState([]);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const handleUpdateConversation = (event) => {
    setMessages((prev) => [...prev, event]);
  };

  const handleSummaryReady = (summaryText, summaryLeads) => {
    setSummary(summaryText);
    setLeads(summaryLeads || []);
  };

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-900'}`}>
      <header className="p-5 border-b border-slate-700/50 backdrop-blur-sm bg-slate-950/80 dark:bg-slate-900/90">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-teal-400">ProxiCall AI</p>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Priya — Executive Assistant for Mr. Omkar Reddy</h1>
            <p className="mt-2 text-slate-400 max-w-2xl">A clean, real-time voice receptionist experience for business inquiries, scheduling, and lead capture.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={personality}
              onChange={(e) => setPersonality(e.target.value)}
              className="bg-slate-800 text-white px-4 py-2 rounded-xl border border-slate-700"
            >
              <option value="formal">Formal</option>
              <option value="friendly">Friendly</option>
              <option value="strict">Strict</option>
            </select>
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="px-4 py-2 rounded-xl bg-teal-500 text-slate-950 font-semibold hover:bg-teal-400"
            >
              {isDarkMode ? 'Light' : 'Dark'} Mode
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto p-5 space-y-5">
        <VoiceChat
          personality={personality}
          onUpdateConversation={handleUpdateConversation}
          onSummaryReady={handleSummaryReady}
        />
        <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-5">
          <Transcript messages={messages} />
          <Summary summary={summary} leads={leads} />
        </div>
      </main>
    </div>
  );
}

export default App;