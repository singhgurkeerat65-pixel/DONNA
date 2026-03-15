import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, ChatSession } from "@google/genai";
import { Message, SessionObjective, DONNA_SYSTEM_INSTRUCTION } from '../types';
import { PaperAirplaneIcon, UserIcon, SparklesIcon, CheckCircleIcon, ClockIcon } from '@heroicons/react/24/solid';

export const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      role: 'model',
      text: "Hello. I'm DONNA, your Life OS.\n\nWhat would you like to accomplish in this session?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionObjectives, setSessionObjectives] = useState<SessionObjective[]>([]);
  const chatSessionRef = useRef<ChatSession | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const parseObjectivesFromResponse = (text: string) => {
    const objectiveMatch = text.match(/\*\*Session Objective:\*\*\s*(.+)/);
    if (objectiveMatch) {
      const newObjective: SessionObjective = {
        id: Date.now().toString(),
        description: objectiveMatch[1].trim(),
        status: 'active',
        createdAt: new Date(),
      };
      setSessionObjectives(prev => {
        const updated = prev.map(o => o.status === 'active' ? { ...o, status: 'completed' as const } : o);
        return [...updated, newObjective];
      });
    }
  };

  const markObjectiveCompleted = (id: string) => {
    setSessionObjectives(prev =>
      prev.map(o => o.id === id ? { ...o, status: 'completed' } : o)
    );
  };

  useEffect(() => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
    chatSessionRef.current = ai.chats.create({
      model: 'gemini-3-flash-preview',
      config: {
        systemInstruction: DONNA_SYSTEM_INSTRUCTION,
      }
    });
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || !chatSessionRef.current || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const result = await chatSessionRef.current.sendMessage({ message: userMsg.text });
      const responseText = result.text;
      
      const modelMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText || "I'm having trouble thinking right now.",
        timestamp: new Date()
      };

      setMessages(prev => [...prev, modelMsg]);
      if (responseText) parseObjectivesFromResponse(responseText);
    } catch (err) {
      console.error("Chat error", err);
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'system',
        text: "Error: Could not reach DONNA. Please check your connection or API key.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto w-full bg-zinc-900/50 rounded-xl overflow-hidden border border-zinc-800">
      {/* Header */}
      <div className="p-4 border-b border-zinc-800 bg-zinc-900">
         <div className="flex items-center justify-between">
           <div className="flex items-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span className="font-semibold text-zinc-200 tracking-wider">DONNA CHAT</span>
           </div>
         </div>
         {sessionObjectives.length > 0 && (
           <div className="mt-3 space-y-1.5">
             {sessionObjectives.map((obj) => (
               <div
                 key={obj.id}
                 className={`flex items-center space-x-2 text-xs px-3 py-1.5 rounded-lg border ${
                   obj.status === 'active'
                     ? 'bg-indigo-900/20 border-indigo-500/30 text-indigo-300'
                     : 'bg-zinc-800/50 border-zinc-700/50 text-zinc-500 line-through'
                 }`}
               >
                 <button
                   onClick={() => markObjectiveCompleted(obj.id)}
                   className="flex-shrink-0"
                   title={obj.status === 'active' ? 'Mark as completed' : 'Completed'}
                 >
                   {obj.status === 'completed'
                     ? <CheckCircleIcon className="w-4 h-4 text-green-500" />
                     : <ClockIcon className="w-4 h-4 text-indigo-400" />}
                 </button>
                 <span className="truncate">{obj.description}</span>
               </div>
             ))}
           </div>
         )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6" ref={scrollRef}>
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex items-start space-x-3 ${msg.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}
          >
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${msg.role === 'user' ? 'bg-indigo-600' : 'bg-emerald-600'}`}>
               {msg.role === 'user' ? <UserIcon className="w-5 h-5 text-white" /> : <SparklesIcon className="w-5 h-5 text-white" />}
            </div>
            
            <div className={`flex flex-col max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
               <div className={`
                 px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap
                 ${msg.role === 'user' 
                   ? 'bg-indigo-600/20 text-indigo-100 border border-indigo-500/30 rounded-tr-sm' 
                   : msg.role === 'system'
                   ? 'bg-red-900/20 text-red-200 border border-red-500/30'
                   : 'bg-zinc-800 text-zinc-300 border border-zinc-700 rounded-tl-sm'}
               `}>
                 {msg.text}
               </div>
               <span className="text-[10px] text-zinc-600 mt-1 px-1">
                 {msg.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
               </span>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex items-start space-x-3 animate-pulse">
            <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center">
              <SparklesIcon className="w-5 h-5 text-white" />
            </div>
            <div className="bg-zinc-800 px-4 py-3 rounded-2xl rounded-tl-sm border border-zinc-700">
               <div className="flex space-x-1">
                 <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{animationDelay: '0ms'}}></div>
                 <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{animationDelay: '150ms'}}></div>
                 <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{animationDelay: '300ms'}}></div>
               </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 bg-zinc-900 border-t border-zinc-800">
        <div className="flex items-end space-x-2 bg-zinc-950 p-2 rounded-xl border border-zinc-800 focus-within:border-indigo-500/50 transition-colors">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Tell DONNA what to do..."
            className="flex-1 bg-transparent text-zinc-200 placeholder-zinc-600 resize-none outline-none p-2 h-12 max-h-32 focus:h-20 transition-all text-sm"
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="p-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <PaperAirplaneIcon className="w-5 h-5 text-white" />
          </button>
        </div>
        <p className="text-center text-zinc-600 text-[10px] mt-2">DONNA Life OS • v1.0 • Toronto Context Active</p>
      </div>
    </div>
  );
};