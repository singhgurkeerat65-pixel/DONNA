import { GoogleGenAI, LiveSession, Modality, LiveServerMessage } from "@google/genai";
import { createPcmBlob, base64ToUint8Array, decodeAudioData } from "../utils/audioUtils";
import { DONNA_SYSTEM_INSTRUCTION } from "../types";

export interface LiveClientCallbacks {
  onOpen: () => void;
  onClose: () => void;
  onAudioData: (amplitude: number) => void; // For visualizer
  onError: (error: Error) => void;
}

export class LiveClient {
  private ai: GoogleGenAI;
  private session: LiveSession | null = null;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private scriptProcessor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private nextStartTime = 0;
  private sources = new Set<AudioBufferSourceNode>();
  private callbacks: LiveClientCallbacks;
  private isConnected = false;

  constructor(callbacks: LiveClientCallbacks) {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
    this.callbacks = callbacks;
  }

  public async connect() {
    if (this.isConnected) return;

    try {
      this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      // Request microphone access
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const sessionPromise = this.ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }, // Confident voice
          },
          systemInstruction: DONNA_SYSTEM_INSTRUCTION,
        },
        callbacks: {
          onopen: () => {
            console.log("Live session opened");
            this.isConnected = true;
            this.callbacks.onOpen();
            this.startAudioInput(sessionPromise);
          },
          onmessage: (msg) => this.handleMessage(msg),
          onclose: () => {
            console.log("Live session closed");
            this.disconnect();
          },
          onerror: (err) => {
            console.error("Live session error", err);
            this.callbacks.onError(new Error("Session error"));
            this.disconnect();
          }
        }
      });
      
      // Store session for later use if needed, though we primarily use sessionPromise in the input loop
      this.session = await sessionPromise;

    } catch (error) {
      console.error("Connection failed", error);
      this.callbacks.onError(error instanceof Error ? error : new Error("Failed to connect"));
      this.disconnect();
    }
  }

  private startAudioInput(sessionPromise: Promise<LiveSession>) {
    if (!this.inputAudioContext || !this.stream) return;

    this.source = this.inputAudioContext.createMediaStreamSource(this.stream);
    this.scriptProcessor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);

    this.scriptProcessor.onaudioprocess = (e) => {
      if (!this.isConnected) return;

      const inputData = e.inputBuffer.getChannelData(0);
      
      // Calculate amplitude for visualizer (user side)
      let sum = 0;
      for (let i = 0; i < inputData.length; i++) {
        sum += inputData[i] * inputData[i];
      }
      const rms = Math.sqrt(sum / inputData.length);
      this.callbacks.onAudioData(rms); // Send to UI

      const pcmBlob = createPcmBlob(inputData);
      
      sessionPromise.then(session => {
        session.sendRealtimeInput({ media: pcmBlob });
      });
    };

    this.source.connect(this.scriptProcessor);
    this.scriptProcessor.connect(this.inputAudioContext.destination);
  }

  private async handleMessage(message: LiveServerMessage) {
    if (!this.outputAudioContext) return;

    const modelTurn = message.serverContent?.modelTurn;
    if (modelTurn?.parts?.[0]?.inlineData?.data) {
      const base64Audio = modelTurn.parts[0].inlineData.data;
      
      // Calculate rough amplitude for model side visualizer (simulated or decoded)
      // Since decoding happens async, we might just emit "speaking" state in UI, 
      // but here we decode for playback.
      
      try {
        const audioBytes = base64ToUint8Array(base64Audio);
        const audioBuffer = await decodeAudioData(audioBytes, this.outputAudioContext);
        
        this.nextStartTime = Math.max(this.outputAudioContext.currentTime, this.nextStartTime);
        
        const source = this.outputAudioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.outputAudioContext.destination);
        
        source.addEventListener('ended', () => {
          this.sources.delete(source);
        });
        
        source.start(this.nextStartTime);
        this.sources.add(source);
        this.nextStartTime += audioBuffer.duration;

      } catch (e) {
        console.error("Error decoding audio", e);
      }
    }

    if (message.serverContent?.interrupted) {
      this.sources.forEach(source => source.stop());
      this.sources.clear();
      this.nextStartTime = 0;
    }
  }

  public disconnect() {
    this.isConnected = false;
    
    // Stop microphone
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }

    // Stop audio nodes
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.scriptProcessor) {
      this.scriptProcessor.disconnect();
      this.scriptProcessor = null;
    }

    // Close contexts
    if (this.inputAudioContext) {
      this.inputAudioContext.close();
      this.inputAudioContext = null;
    }
    if (this.outputAudioContext) {
      this.outputAudioContext.close();
      this.outputAudioContext = null;
    }

    this.sources.forEach(s => s.stop());
    this.sources.clear();
    
    // Attempt to close session if it exists (method might vary based on SDK version, 
    // assuming manual disconnect is handled by dropping connection or calling close if available)
    // The SDK example says "callbacks.onclose" is called, we can try to force close via logic if needed
    // But usually dropping the reference and stopping sending is enough for client side cleanup.
    // NOTE: SDK typically has a close method on the session or client level if designed that way.
    // Since the guideline says "Use session.close()", we should try that.
    if (this.session) {
       // @ts-ignore - Assuming close exists based on guidelines
       if (typeof this.session.close === 'function') {
           // @ts-ignore
           this.session.close();
       }
       this.session = null;
    }

    this.callbacks.onClose();
  }
}