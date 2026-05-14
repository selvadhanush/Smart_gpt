"use client";

import { useState, useRef, useEffect } from "react";
import { 
  Upload, 
  MessageSquare, 
  BookOpen, 
  Lightbulb, 
  ChevronRight, 
  ShieldCheck,
  Zap,
  RotateCcw,
  Plus
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function ResearchDashboard() {
  const [file, setFile] = useState<File | null>(null);
  const [messages, setMessages] = useState<{role: string, content: string}[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [agentStatus, setAgentStatus] = useState<string | null>(null);
  const [isBackendLive, setIsBackendLive] = useState(false);

  // Check Backend Health
  useEffect(() => {
    const check = () => {
      fetch("http://localhost:8000/health")
        .then(res => setIsBackendLive(res.ok))
        .catch(() => setIsBackendLive(false));
    };
    check();
    const interval = setInterval(check, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setAgentStatus("Uploading to Vector DB...");
      
      const formData = new FormData();
      formData.append("file", selectedFile);

      try {
        const res = await fetch("http://localhost:8000/upload", {
          method: "POST",
          body: formData,
        });
        if (res.ok) setAgentStatus("✅ Document Indexed");
      } catch (err) {
        setAgentStatus("❌ Upload Failed");
      }
    }
  };

  const triggerAgent = async (type: "summarize" | "quiz" | "explain") => {
    const endpoint = type === "summarize" ? "summary" : "quiz";
    setAgentStatus(`${type.toUpperCase()} Agent is analyzing...`);
    setIsProcessing(true);

    try {
      const res = await fetch(`http://localhost:8000/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: true, prompt: `Generate ${type}` }),
      });
      const data = await res.json();
      
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: data.summary || data.quiz || data.message 
      }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: "assistant", content: "⚠️ Backend connection error." }]);
    }
    setIsProcessing(false);
    setAgentStatus(null);
  };

  return (
    <div className="flex h-screen bg-[#020617] text-slate-100 overflow-hidden font-sans">
      {/* Sidebar - Sessions */}
      <aside className="w-72 border-r border-slate-800 flex flex-col p-4">
        <div className="flex items-center gap-3 mb-8 px-2">
          <div className="p-2 bg-[#d4af37] rounded-lg">
            <Zap className="text-slate-900 w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Smart GPT</h1>
        </div>
        
        <button className="flex items-center gap-2 w-full p-3 bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 transition-all mb-6">
          <Plus size={18} className="text-[#d4af37]" />
          <span>New Research</span>
        </button>

        <div className="flex-1 space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase px-2 mb-2">History</p>
          <div className="p-3 bg-slate-800/30 rounded-lg text-sm text-slate-300 border-l-2 border-[#d4af37]">
            Market Analysis 2024.pdf
          </div>
          <div className="p-3 hover:bg-slate-900 rounded-lg text-sm text-slate-400 transition-colors">
            Quantum Computing Basics
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="h-16 border-b border-slate-800 flex items-center justify-between px-8 bg-slate-950/50 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-400">
              <BookOpen size={16} />
              <span>Session: Capstone_01</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 px-4 py-1.5 bg-slate-900 border border-slate-800 rounded-full text-sm cursor-pointer hover:border-[#d4af37] transition-all">
              <Upload size={14} className="text-[#d4af37]" />
              <span>{file ? file.name : "Upload Research Paper"}</span>
              <input type="file" hidden onChange={handleUpload} accept=".pdf" />
            </label>
            <div className={`flex items-center gap-1.5 text-xs ${isBackendLive ? 'text-green-500 bg-green-500/10 border-green-500/20' : 'text-red-500 bg-red-500/10 border-red-500/20'} px-3 py-1 rounded-full border`}>
              <ShieldCheck size={12} />
              <span>{isBackendLive ? 'Backend Live' : 'Backend Offline'}</span>
            </div>
          </div>
        </header>

        {/* Chat / Agent Display */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          <AnimatePresence>
            {messages.length === 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center justify-center h-full text-center max-w-2xl mx-auto space-y-6"
              >
                <div className="p-4 bg-slate-900 rounded-3xl border border-slate-800">
                  <Lightbulb size={48} className="text-[#d4af37] opacity-80" />
                </div>
                <h2 className="text-3xl font-bold tracking-tight">AI Research Assistant</h2>
                <p className="text-slate-400 leading-relaxed">
                  Upload a document to activate the **Multi-Agent RAG System**. Summarize, generate quizzes, and explore citations across your research.
                </p>
                <div className="grid grid-cols-2 gap-4 w-full max-w-md mt-8">
                  <button onClick={() => triggerAgent("summarize")} className="glass-card flex flex-col items-center gap-3 hover:border-[#d4af37]">
                    <Plus size={24} className="text-[#d4af37]" />
                    <span className="text-sm font-medium">Summarize Paper</span>
                  </button>
                  <button onClick={() => triggerAgent("quiz")} className="glass-card flex flex-col items-center gap-3 hover:border-[#d4af37]">
                    <RotateCcw size={24} className="text-[#d4af37]" />
                    <span className="text-sm font-medium">Generate Quiz</span>
                  </button>
                </div>
              </motion.div>
            )}
            
            {messages.map((msg, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, x: msg.role === 'user' ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-2xl p-4 rounded-2xl ${msg.role === 'user' ? 'bg-[#d4af37] text-slate-900 font-medium' : 'bg-slate-900 border border-slate-800'}`}>
                  {msg.content}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {isProcessing && (
            <div className="flex items-center gap-3 text-slate-400 animate-pulse">
              <Zap size={16} className="text-[#d4af37]" />
              <span className="text-sm italic">{agentStatus}</span>
            </div>
          )}
        </div>

        {/* Input Bar & Agent Tools */}
        <footer className="p-6 border-t border-slate-800 bg-slate-950/30">
          <div className="max-w-4xl mx-auto space-y-4">
            {/* Agent Toolbar (Phase 8) */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
              <button onClick={() => triggerAgent("summarize")} className="flex items-center gap-2 px-4 py-2 bg-slate-900 border border-slate-800 rounded-full text-xs font-medium hover:border-[#d4af37] whitespace-nowrap transition-all">
                <Plus size={14} className="text-[#d4af37]" />
                Summarizer Agent
              </button>
              <button onClick={() => triggerAgent("quiz")} className="flex items-center gap-2 px-4 py-2 bg-slate-900 border border-slate-800 rounded-full text-xs font-medium hover:border-[#d4af37] whitespace-nowrap transition-all">
                <RotateCcw size={14} className="text-[#d4af37]" />
                Quiz Generator
              </button>
              <button onClick={() => triggerAgent("explain")} className="flex items-center gap-2 px-4 py-2 bg-slate-900 border border-slate-800 rounded-full text-xs font-medium hover:border-[#d4af37] whitespace-nowrap transition-all">
                <Lightbulb size={14} className="text-[#d4af37]" />
                Explainer Agent
              </button>
            </div>

            <div className="relative group">
              <input 
                type="text"
                placeholder="Ask about your research..."
                className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 pr-16 focus:outline-none focus:ring-2 focus:ring-[#d4af37]/20 focus:border-[#d4af37] transition-all"
              />
              <button className="absolute right-3 top-3 p-2 bg-[#d4af37] rounded-xl text-slate-900 hover:bg-[#b8962d] transition-all">
                <ChevronRight size={20} />
              </button>
            </div>
            
            <p className="text-[10px] text-center text-slate-600 uppercase tracking-widest font-bold">
              Powered by LangGraph Multi-Agent Engine
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}
