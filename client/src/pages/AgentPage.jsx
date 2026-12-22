import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Send,
  Play,
  Sparkles,
  Wrench,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Plus,
  Trash2,
  ExternalLink,
  MessageSquare,
  Zap,
  Clock
} from 'lucide-react';
import { agentAPI } from '../services/api';
import { useNotification } from '../context/NotificationContext';

const MISSION_PRESETS = [
  {
    label: 'Investigate Live AI Agents on HN & GitHub',
    prompt: 'Investigate live AI agents and multi-agent frameworks across Hacker News, Google News, and GitHub right now, then run a discovery scan to persist emerging trends.'
  },
  {
    label: 'Audit OpenAI & Anthropic Launches',
    prompt: 'Scan competitor OpenAI and Anthropic recent announcements, check live news coverage, and summarize high-impact product launches.'
  },
  {
    label: 'Check Memento Forecasts & Save Briefing',
    prompt: 'Inspect Memento historical forecasts for our top trends, check live AI market news, and generate and save an executive report.'
  },
  {
    label: 'Monitor Small Language Models & Set Alert',
    prompt: 'Search live web news and GitHub for Small Language Models and edge AI, and create a watchlist alert for keyword spikes.'
  }
];

function renderFormattedLine(line, idx) {
  const parts = [];
  let remaining = line;
  const regex = /(\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))|(\*\*([^*]+)\*\*)/g;
  let lastIdx = 0;
  let match;

  while ((match = regex.exec(remaining)) !== null) {
    if (match.index > lastIdx) {
      parts.push(remaining.slice(lastIdx, match.index));
    }
    if (match[1]) {
      parts.push(
        <a
          key={`link-${idx}-${match.index}`}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-red-600 dark:text-red-400 font-bold hover:underline inline-flex items-center gap-0.5"
        >
          {match[2]}
          <ExternalLink className="w-3 h-3 inline" />
        </a>
      );
    } else if (match[4]) {
      parts.push(
        <strong key={`bold-${idx}-${match.index}`} className="font-extrabold text-slate-900 dark:text-white">
          {match[5]}
        </strong>
      );
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < remaining.length) {
    parts.push(remaining.slice(lastIdx));
  }
  return parts.length > 0 ? parts : remaining;
}

function FormattedMarkdown({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <div className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('### ')) {
          return (
            <h3 key={i} className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white pt-1">
              {trimmed.slice(4)}
            </h3>
          );
        }
        if (trimmed.startsWith('#### ')) {
          return (
            <h4 key={i} className="text-xs sm:text-sm font-extrabold text-red-600 dark:text-red-400 pt-2">
              {trimmed.slice(5)}
            </h4>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('  - ')) {
          const indent = trimmed.startsWith('  ') || line.startsWith('  - ');
          return (
            <div key={i} className={`flex items-start gap-2 ${indent ? 'pl-4' : ''}`}>
              <span className="text-red-600 font-bold mt-0.5">•</span>
              <span className="flex-1">{renderFormattedLine(trimmed.replace(/^-\s+/, ''), i)}</span>
            </div>
          );
        }
        if (trimmed.startsWith('*') && trimmed.endsWith('*') && !trimmed.startsWith('**')) {
          return (
            <p key={i} className="text-[11px] italic text-slate-400">
              {trimmed.slice(1, -1)}
            </p>
          );
        }
        return <p key={i}>{renderFormattedLine(trimmed, i)}</p>;
      })}
    </div>
  );
}

export const AgentPage = () => {
  const { showSuccess, showError } = useNotification();

  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [mode, setMode] = useState('autonomous');
  const [inputText, setInputText] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [liveSteps, setLiveSteps] = useState([]);

  const esRef = useRef(null);
  const messagesEndRef = useRef(null);

  const loadSessions = async () => {
    try {
      const list = await agentAPI.listSessions();
      setSessions(list);
      if (!activeSession && list.length > 0) {
        setActiveSession(list[0]);
        setLiveSteps(list[0].steps || []);
      }
    } catch (_) {}
  };

  useEffect(() => {
    loadSessions();
    return () => {
      if (esRef.current) esRef.current.close();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages?.length, liveSteps.length]);

  const attachStream = (sessionId) => {
    if (esRef.current) esRef.current.close();

    const es = new EventSource(agentAPI.streamUrl(sessionId));
    esRef.current = es;

    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === 'init' && payload.session) {
          setActiveSession(payload.session);
          setLiveSteps(payload.session.steps || []);
        } else if (payload.type === 'step' && payload.step) {
          setLiveSteps((prev) => {
            const idx = prev.findIndex((s) => s.stepNumber === payload.step.stepNumber);
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = payload.step;
              return copy;
            }
            return [...prev, payload.step];
          });
        } else if (payload.type === 'done' && payload.session) {
          setActiveSession(payload.session);
          setLiveSteps(payload.session.steps || []);
          setIsRunning(false);
          es.close();
          loadSessions();
          showSuccess('AI Agent completed live execution!');
        } else if (payload.type === 'error') {
          setIsRunning(false);
          es.close();
          showError(payload.error || 'Agent execution encountered an error.');
          loadSessions();
        }
      } catch (_) {}
    };

    es.onerror = () => {
      // Fallback poll once if SSE drops
      setTimeout(async () => {
        try {
          const fresh = await agentAPI.getSession(sessionId);
          setActiveSession(fresh);
          setLiveSteps(fresh.steps || []);
          if (fresh.status === 'completed' || fresh.status === 'failed') {
            setIsRunning(false);
            es.close();
            loadSessions();
          }
        } catch (_) {}
      }, 1500);
    };
  };

  const handleSelectSession = async (sess) => {
    if (esRef.current) esRef.current.close();
    setIsRunning(sess.status === 'running');
    try {
      const full = await agentAPI.getSession(sess._id);
      setActiveSession(full);
      setLiveSteps(full.steps || []);
      setMode(full.mode || 'autonomous');
      if (full.status === 'running') {
        attachStream(full._id);
      }
    } catch (_) {
      setActiveSession(sess);
      setLiveSteps(sess.steps || []);
    }
  };

  const handleNewSession = (targetMode = mode) => {
    if (esRef.current) esRef.current.close();
    setMode(targetMode);
    setActiveSession(null);
    setLiveSteps([]);
    setIsRunning(false);
  };

  const handleDeleteSession = async (id, e) => {
    e.stopPropagation();
    try {
      await agentAPI.deleteSession(id);
      setSessions((prev) => prev.filter((s) => s._id !== id));
      if (activeSession?._id === id) {
        setActiveSession(null);
        setLiveSteps([]);
      }
      showSuccess('Agent session deleted.');
    } catch (err) {
      showError(err.message);
    }
  };

  const handleRunSubmit = async (e, customPrompt = null) => {
    if (e) e.preventDefault();
    const prompt = (customPrompt ?? inputText).trim();
    if (!prompt || isRunning) return;

    setInputText('');
    setIsRunning(true);
    if (mode === 'autonomous') {
      setLiveSteps([]);
    }

    try {
      const res = mode === 'autonomous'
        ? await agentAPI.runAutonomous({ goal: prompt, sessionId: null })
        : await agentAPI.sendChat({ message: prompt, sessionId: activeSession?._id || null });

      setActiveSession(res.session);
      setLiveSteps(res.session.steps || []);
      attachStream(res.sessionId);
    } catch (err) {
      setIsRunning(false);
      showError(err.message || 'Failed to launch AI Agent.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Hero Banner */}
      <div className="relative overflow-hidden p-6 rounded-3xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white shadow-xl shadow-red-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-bold mb-2 border border-white/30">
            <Bot className="w-4 h-4" />
            <span>Autonomous Real-Time AI Market Agent</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Execute Live Multi-Tool Market Research & Platform Actions
          </h2>
          <p className="text-xs sm:text-sm text-red-100 mt-1 font-medium">
            Searches Google News, Hacker News, GitHub, and live URLs in real time, inspects Memento forecasts, scans competitors, creates alerts, and saves briefings.
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="flex items-center gap-2 bg-white/15 p-1.5 rounded-2xl border border-white/25 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => handleNewSession('autonomous')}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
              mode === 'autonomous' ? 'bg-white text-red-600 shadow' : 'text-white hover:bg-white/10'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Autonomous Agent
          </button>
          <button
            type="button"
            onClick={() => handleNewSession('chat')}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
              mode === 'chat' ? 'bg-white text-red-600 shadow' : 'text-white hover:bg-white/10'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Analyst Copilot Chat
          </button>
        </div>
      </div>

      {/* Main Layout: Sessions History (3 Cols) + Execution Workspace (9 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Session Sidebar */}
        <div className="lg:col-span-3 bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-4 shadow-sm flex flex-col max-h-[680px]">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-red-950/60">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Agent Runs & Chats
            </span>
            <button
              onClick={() => handleNewSession(mode)}
              className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> New
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2">
            {sessions.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                No agent runs yet. Launch a mission or ask a question!
              </div>
            ) : (
              sessions.map((s) => (
                <div
                  key={s._id}
                  onClick={() => handleSelectSession(s)}
                  className={`group p-3 rounded-xl border cursor-pointer transition-all ${
                    activeSession?._id === s._id
                      ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800'
                      : 'bg-slate-50/70 dark:bg-red-950/15 border-slate-200/70 dark:border-red-950/40 hover:border-red-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-white dark:bg-red-950 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-900">
                      {s.mode === 'chat' ? 'Chat' : 'Agent'}
                    </span>
                    <button
                      onClick={(e) => handleDeleteSession(s._id, e)}
                      className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-600 transition-opacity"
                      title="Delete session"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
                    {s.title}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(s.updatedAt || s.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Agent Workspace */}
        <div className="lg:col-span-9 space-y-5">
          {/* Quick Mission Presets */}
          <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-4 shadow-sm">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-red-600" />
              One-Click Real-Time Agent Missions
            </div>
            <div className="flex flex-wrap gap-2">
              {MISSION_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={isRunning}
                  onClick={() => handleRunSubmit(null, preset.prompt)}
                  className="px-3 py-1.5 rounded-xl bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-900/40 text-red-700 dark:text-red-300 border border-red-200/80 dark:border-red-900/50 text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Tool Execution Trace */}
          {(liveSteps.length > 0 || isRunning) && (
            <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-red-600" />
                  Live Tool Execution Trace ({liveSteps.length} step{liveSteps.length === 1 ? '' : 's'})
                </h3>
                {isRunning && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Executing Live Tools...
                  </span>
                )}
              </div>

              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {liveSteps.map((st, idx) => (
                  <div
                    key={`${st.stepNumber}-${idx}`}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-red-950/20 border border-slate-200/80 dark:border-red-950/50 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        {st.status === 'running' ? (
                          <Loader2 className="w-3.5 h-3.5 text-red-600 animate-spin" />
                        ) : st.status === 'failed' ? (
                          <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        )}
                        <span className="font-mono font-bold text-red-600 dark:text-red-400">
                          Step {st.stepNumber}: {st.toolName}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {st.timestamp ? new Date(st.timestamp).toLocaleTimeString() : ''}
                      </span>
                    </div>
                    {st.thought && (
                      <p className="text-slate-600 dark:text-slate-300 font-medium mb-1">
                        {st.thought}
                      </p>
                    )}
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-white dark:bg-[#12070a] px-2.5 py-1.5 rounded-lg border border-slate-200/70 dark:border-red-950/40">
                      {st.observation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Conversation / Final Briefing Output */}
          <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-5 shadow-sm min-h-[280px] flex flex-col justify-between space-y-4">
            <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
              {(!activeSession || (activeSession.messages || []).length === 0) ? (
                <div className="py-12 text-center space-y-2">
                  <Bot className="w-10 h-10 text-red-600/40 mx-auto" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    {mode === 'autonomous'
                      ? 'Give the Autonomous Agent a real-world intelligence goal'
                      : 'Ask the Analyst Copilot anything about live market signals'}
                  </p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Every answer is grounded in live Google News, Hacker News, GitHub, scraped URLs, and your Memento trend history.
                  </p>
                </div>
              ) : (
                activeSession.messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-2xl ${
                      msg.role === 'user'
                        ? 'bg-red-600 text-white ml-auto max-w-2xl'
                        : 'bg-slate-50 dark:bg-red-950/20 border border-slate-200/80 dark:border-red-950/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className={`text-[10px] font-extrabold uppercase tracking-wider ${
                        msg.role === 'user' ? 'text-red-100' : 'text-red-600 dark:text-red-400'
                      }`}>
                        {msg.role === 'user' ? 'You' : 'MarketSignal Agent'}
                      </span>
                      <span className={`text-[10px] ${msg.role === 'user' ? 'text-red-100' : 'text-slate-400'}`}>
                        {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : ''}
                      </span>
                    </div>

                    {msg.role === 'user' ? (
                      <p className="text-xs sm:text-sm font-medium whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <>
                        <FormattedMarkdown text={msg.content} />
                        {msg.citations && msg.citations.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-slate-200 dark:border-red-950/50">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                              Live Verified Citations
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.citations.map((c, ci) => (
                                <a
                                  key={ci}
                                  href={c.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#12070a] border border-slate-200 dark:border-red-950/60 text-[11px] font-semibold text-red-600 dark:text-red-400 hover:border-red-400 max-w-[260px]"
                                >
                                  <span className="truncate">{c.title || c.url}</span>
                                  <ExternalLink className="w-3 h-3 flex-shrink-0" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Prompt Input */}
            <form onSubmit={(e) => handleRunSubmit(e)} className="pt-3 border-t border-slate-100 dark:border-red-950/60 flex gap-2.5">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={isRunning}
                placeholder={
                  mode === 'autonomous'
                    ? 'Enter a goal (e.g. "Investigate voice AI agents, scan https://openai.com/news, and save a report")...'
                    : 'Ask a question or instruct the copilot (e.g. "What is trending on GitHub & HN today?")...'
                }
                className="flex-1 px-4 py-3 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              <button
                type="submit"
                disabled={isRunning || !inputText.trim()}
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-red-500/25 flex items-center gap-2 disabled:opacity-50"
              >
                {isRunning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Running</span>
                  </>
                ) : mode === 'autonomous' ? (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Run Agent</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Send</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
