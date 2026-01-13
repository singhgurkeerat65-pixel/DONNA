import React, { useState } from 'react';
import { AppMode } from './types';
import { LiveInterface } from './components/LiveInterface';
import { ChatInterface } from './components/ChatInterface';
import { ChatBubbleLeftRightIcon, MicrophoneIcon } from '@heroicons/react/24/outline';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.LIVE);

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      {/* Top Navigation */}
      <nav className="flex items-center justify-center p-4 border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-sm z-10">
         <div className="flex bg-zinc-900 p-1 rounded-full border border-zinc-800">
            <button
              onClick={() => setMode(AppMode.LIVE)}
              className={`flex items-center space-x-2 px-6 py-2 rounded-full transition-all text-sm font-medium ${
                mode === AppMode.LIVE 
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20' 
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              <MicrophoneIcon className="w-4 h-4" />
              <span>Voice</span>
            </button>
            <button
              onClick={() => setMode(AppMode.CHAT)}
              className={`flex items-center space-x-2 px-6 py-2 rounded-full transition-all text-sm font-medium ${
                mode === AppMode.CHAT
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20' 
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              <ChatBubbleLeftRightIcon className="w-4 h-4" />
              <span>Text</span>
            </button>
         </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 relative overflow-hidden flex flex-col">
        {mode === AppMode.LIVE ? (
          <div className="flex-1 flex flex-col animate-in fade-in duration-500">
            <LiveInterface />
          </div>
        ) : (
          <div className="flex-1 flex flex-col p-4 animate-in slide-in-from-right duration-300">
            <ChatInterface />
          </div>
        )}
      </main>
    </div>
  );
};

export default App;