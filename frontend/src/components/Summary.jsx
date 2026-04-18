import React from 'react';

const Summary = ({ summary, leads }) => {
  return (
    <div className="bg-slate-900/95 border border-slate-800 p-5 rounded-3xl shadow-lg shadow-slate-950/20">
      <div className="mb-4">
        <h3 className="text-lg font-semibold">Session Summary</h3>
        <p className="text-sm text-slate-400">Summary and lead details appear after the session ends.</p>
      </div>
      {summary ? (
        <div className="space-y-4 text-slate-200">
          <div className="rounded-2xl bg-slate-800 p-4 whitespace-pre-wrap break-words text-sm">{summary}</div>
          {leads && leads.length > 0 && (
            <div className="rounded-2xl bg-slate-800 p-4 text-slate-200">
              <div className="text-sm font-semibold text-teal-200 mb-2">Captured Leads</div>
              <div className="space-y-3">
                {leads.map((lead, index) => (
                  <div key={index} className="rounded-xl border border-slate-700 p-3 bg-slate-950/80">
                    <div className="text-sm text-slate-400">Name: <span className="text-slate-100">{lead.name || 'Unknown'}</span></div>
                    <div className="text-sm text-slate-400">Email: <span className="text-slate-100">{lead.email || 'Not provided'}</span></div>
                    <div className="text-sm text-slate-400">Purpose: <span className="text-slate-100">{lead.purpose || 'N/A'}</span></div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-800 p-4 text-slate-400">Summary will appear after ending the conversation.</div>
      )}
    </div>
  );
};

export default Summary;