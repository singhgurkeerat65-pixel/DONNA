import React, { useEffect, useRef } from 'react';

interface VisualizerProps {
  isActive: boolean;
  amplitude: number; // 0 to 1
  mode: 'listening' | 'speaking' | 'idle';
}

export const Visualizer: React.FC<VisualizerProps> = ({ isActive, amplitude, mode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      if (!isActive && mode === 'idle') return;

      const centerX = width / 2;
      const centerY = height / 2;

      // Base radius
      const baseRadius = 50;
      
      // Dynamic radius based on amplitude
      // Smoothing the amplitude a bit would be ideal in a full app, but raw is fine for now
      const expansion = Math.min(amplitude * 100, 50); 
      const radius = baseRadius + expansion;

      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      
      // Color based on mode
      if (mode === 'listening') {
        ctx.fillStyle = 'rgba(99, 102, 241, 0.5)'; // Indigo-500
        ctx.strokeStyle = '#6366f1';
      } else if (mode === 'speaking') {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.5)'; // Emerald-500
        ctx.strokeStyle = '#10b981';
      } else {
        ctx.fillStyle = 'rgba(113, 113, 122, 0.3)'; // Zinc-500
        ctx.strokeStyle = '#71717a';
      }
      
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();

      // Inner pulse
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius * 0.8, 0, 2 * Math.PI);
      ctx.fillStyle = mode === 'listening' ? '#4f46e5' : mode === 'speaking' ? '#059669' : '#52525b';
      ctx.fill();

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isActive, amplitude, mode]);

  return (
    <canvas 
      ref={canvasRef} 
      width={300} 
      height={300} 
      className="w-64 h-64 md:w-80 md:h-80"
    />
  );
};