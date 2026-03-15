import React, { useEffect, useState, useRef } from 'react';
import { LiveClient } from '../services/liveClient';
import { Visualizer } from './Visualizer';
import { MicrophoneIcon, StopIcon } from '@heroicons/react/24/solid';

export const LiveInterface: React.FC = () => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [amplitude, setAmplitude] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  const clientRef = useRef<LiveClient | null>(null);

  const startSession = async () => {
    setError(null);
    setIsConnecting(true);
    
    const client = new LiveClient({
      onOpen: () => {
        setIsConnecting(false);
        setIsConnected(true);
      },
      onClose: () => {
        setIsConnected(false);
        setIsConnecting(false);
        setAmplitude(0);
      },
      onAudioData: (val) => {
        setAmplitude(val);
      },
      onError: (err) => {
        setError(err.message);
        setIsConnecting(false);
        setIsConnected(false);
      }
    });

    clientRef.current = client;
    await client.connect();
  };

  const endSession = () => {
    if (clientRef.current) {
      clientRef.current.disconnect();
      clientRef.current = null;
    }
  };

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      endSession();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center h-full w-full p-4 space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-light tracking-wider text-white">DONNA</h2>
        <p className="text-zinc-400 text-sm tracking-wide uppercase">Live Life Operating System</p>
        {!isConnected && !isConnecting && (
          <p className="text-zinc-500 text-xs mt-2 max-w-xs mx-auto">
            Start a voice session and tell DONNA what you'd like to accomplish. She'll clarify your objective and guide you through it.
          </p>
        )}
      </div>

      <div className="relative flex items-center justify-center">
        <Visualizer 
          isActive={isConnected} 
          amplitude={amplitude} 
          mode={isConnected ? (amplitude > 0.01 ? 'listening' : 'speaking') : 'idle'} 
        />
      </div>

      <div className="flex flex-col items-center space-y-4">
        {error && (
          <p className="text-red-400 text-sm bg-red-900/20 px-4 py-2 rounded-lg border border-red-900/50">
            {error}
          </p>
        )}
        
        {!isConnected ? (
          <button
            onClick={startSession}
            disabled={isConnecting}
            className={`
              group relative flex items-center justify-center w-20 h-20 rounded-full 
              transition-all duration-300 shadow-lg shadow-indigo-500/20
              ${isConnecting ? 'bg-zinc-800 cursor-not-allowed opacity-70' : 'bg-indigo-600 hover:bg-indigo-500 hover:scale-105'}
            `}
          >
            {isConnecting ? (
               <div className="w-8 h-8 border-4 border-indigo-200 border-t-transparent rounded-full animate-spin" />
            ) : (
               <MicrophoneIcon className="w-10 h-10 text-white" />
            )}
            
            {/* Pulse effect hint */}
            {!isConnecting && (
              <span className="absolute -inset-2 rounded-full border border-indigo-500/30 animate-ping opacity-75 pointer-events-none"></span>
            )}
          </button>
        ) : (
          <button
            onClick={endSession}
            className="flex items-center justify-center w-20 h-20 rounded-full bg-red-600 hover:bg-red-500 transition-all duration-300 shadow-lg shadow-red-500/20 hover:scale-105"
          >
            <StopIcon className="w-10 h-10 text-white" />
          </button>
        )}

        <p className="text-zinc-500 text-sm font-medium">
          {isConnecting ? 'Establishing connection...' : isConnected ? 'Listening... Tap to stop' : 'Tap to start conversation'}
        </p>
      </div>
    </div>
  );
};