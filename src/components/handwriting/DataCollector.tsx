import React, { useState, useRef, useCallback, useEffect } from 'react';
import Canvas, { CanvasRef } from './Canvas';
import { StrokePoint } from '../../types/handwriting';
import { CHARACTERS, downloadHandwritingData } from '../../utils/fileHandlers';

const DataCollector: React.FC = () => {
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentStroke, setCurrentStroke] = useState<StrokePoint[]>([]);
  const [allStrokes, setAllStrokes] = useState<StrokePoint[][]>([]);
  const [penSize, setPenSize] = useState(8);
  const [hint, setHint] = useState('Draw the character freely - stroke data will be captured');
  const [strokeDataDisplay, setStrokeDataDisplay] = useState('Stroke data will appear here as you draw...');
  
  const canvasRef = useRef<CanvasRef>(null);
  const backgroundCanvasRef = useRef<HTMLCanvasElement>(null);
  const strokeStartTime = useRef<number>(0);

  const currentChar = CHARACTERS[currentCharIndex];

  // Draw background grid and character guide
  const drawBackground = useCallback(() => {
    const canvas = backgroundCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Faint character guide
    ctx.fillStyle = "rgba(100, 100, 100, 0.2)";
    ctx.font = "280px 'Khmer OS Siemreap', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(currentChar.char, 200, 200);
    
    // Grid lines
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 1;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(200, 0); ctx.lineTo(200, 400);
    ctx.moveTo(0, 200); ctx.lineTo(400, 200);
    ctx.stroke();
    ctx.setLineDash([]);
  }, [currentChar.char]);

  const updateStrokeDataDisplay = useCallback(() => {
    let displayText = '';
    if (allStrokes.length === 0 && currentStroke.length === 0) {
      displayText = 'Stroke data will appear here as you draw...';
    } else {
      if (currentStroke.length > 0) {
        displayText += `<strong>Current Stroke:</strong>\n`;
        displayText += `Points: ${currentStroke.length} | Pen: ${penSize}px\n`;
        displayText += `Last: (${currentStroke[currentStroke.length-1].x.toFixed(1)}, ${currentStroke[currentStroke.length-1].y.toFixed(1)})\n\n`;
      }
      allStrokes.forEach((stroke, i) => {
        const size = stroke[0]?.penSize || penSize;
        displayText += `<strong>Stroke ${i + 1}:</strong> ${stroke.length} pts | Pen: ${size}px\n`;
        if (stroke.length > 0) {
          const first = stroke[0];
          const last = stroke[stroke.length - 1];
          displayText += `  Start: (${first.x.toFixed(1)}, ${first.y.toFixed(1)}) → End: (${last.x.toFixed(1)}, ${last.y.toFixed(1)})\n`;
          displayText += `  Duration: ${last.t}ms\n`;
        }
      });
    }
    setStrokeDataDisplay(displayText);
  }, [currentStroke, allStrokes, penSize]);

  const handleDrawStart = useCallback((x: number, y: number) => {
    setIsDrawing(true);
    strokeStartTime.current = Date.now();
    const point: StrokePoint = { x, y, t: 0, type: 'M', penSize };
    setCurrentStroke([point]);
    setHint('Drawing... Capturing stroke data');
  }, [penSize]);

  const handleDraw = useCallback((x: number, y: number) => {
    if (!isDrawing) return;
    const time = Date.now() - strokeStartTime.current;
    const point: StrokePoint = { x, y, t: time, type: 'L', penSize };
    setCurrentStroke(prev => [...prev, point]);
  }, [isDrawing, penSize]);

  const handleDrawEnd = useCallback(() => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const time = Date.now() - strokeStartTime.current;
    if (currentStroke.length > 0) {
      const finalStroke = currentStroke.map((p, i) => i === currentStroke.length - 1 ? { ...p, t: time, type: 'U' } : p);
      setAllStrokes(prev => [...prev, finalStroke]);
      setHint(`✓ Stroke ${allStrokes.length + 1} saved!`);
    }
    setCurrentStroke([]);
  }, [isDrawing, currentStroke, allStrokes.length]);

  const clearCanvas = () => {
    canvasRef.current?.clear();
    setAllStrokes([]);
    setCurrentStroke([]);
    setHint('Canvas cleared! Start drawing...');
    setStrokeDataDisplay('Stroke data will appear here as you draw...');
  };

  const handleDownload = () => {
    if (allStrokes.length === 0) {
      setHint('⚠️ Draw something first!');
      return;
    }
    try {
      downloadHandwritingData(currentChar.char, allStrokes, penSize);
      setHint(`✅ Downloaded ${currentChar.char}.sav!`);
    } catch (err) {
      setHint('❌ Download failed!');
    }
  };

  const selectCharacter = (index: number) => {
    setCurrentCharIndex(index);
    clearCanvas();
  };

  useEffect(() => {
    updateStrokeDataDisplay();
  }, [updateStrokeDataDisplay]);

  useEffect(() => {
    drawBackground();
  }, [currentCharIndex, drawBackground]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-readable">
      {/* MAIN FROSTED CARD */}
      <div className="w-full max-w-4xl bg-white/20 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/30 p-10">

        {/* HEADER */}
        <div className="text-center mb-10">
          <h1 className="text-5xl font-bold mb-3 drop-shadow-2xl">Khmer Data Collector</h1>
          <p className="text-2xl opacity-90">Capture strokes for AI training</p>
        </div>

        {/* BIG CHARACTER */}
        <div className="text-center mb-8">
          <div className="text-9xl font-bold drop-shadow-2xl">{currentChar.char}</div>
          <div className="text-3xl mt-2 font-medium">{currentChar.name}</div>
        </div>

        {/* CHARACTER SELECTOR */}
        <div className="flex justify-center gap-4 mb-10 flex-wrap">
          {CHARACTERS.map((c, i) => (
            <button
              key={c.char}
              onClick={() => selectCharacter(i)}
              className={`text-5xl px-6 py-4 rounded-2xl font-bold transition-all border-4 ${
                i === currentCharIndex
                  ? 'bg-yellow-400/50 border-yellow-300 shadow-xl shadow-yellow-400/40'
                  : 'bg-white/25 border-white/40 hover:bg-white/35'
              } hover:scale-110`}
            >
              {c.char}
            </button>
          ))}
        </div>

        {/* CANVAS – FROSTED GLASS */}
        <div className="bg-white/30 backdrop-blur-md rounded-3xl p-8 shadow-2xl border border-white/40 mb-8">
          <div className="relative mx-auto w-96 h-96 rounded-2xl overflow-hidden shadow-inner">
            <canvas
              ref={backgroundCanvasRef}
              width={400}
              height={400}
              className="absolute inset-0"
            />
            <Canvas
              ref={canvasRef}
              width={400}
              height={400}
              onDrawStart={handleDrawStart}
              onDraw={handleDraw}
              onDrawEnd={handleDrawEnd}
              penSize={penSize}
              className="absolute inset-0 cursor-crosshair"
            />
          </div>
        </div>

        {/* PEN TOOLS */}
        <div className="flex justify-center items-center gap-8 mb-8 bg-white/20 backdrop-blur rounded-2xl p-6 border border-white/30">
          <div className="text-xl font-bold">Pen Size:</div>
          <input
            type="range"
            min="1"
            max="20"
            value={penSize}
            onChange={(e) => setPenSize(+e.target.value)}
            className="w-48 h-3 rounded-full accent-orange-400 slider"
          />
          <div className="bg-white/40 px-4 py-2 rounded-xl font-bold text-lg min-w-16 text-center">
            {penSize}px
          </div>
          <div className="w-12 h-12 rounded-full bg-black/70 flex items-center justify-center shadow-lg">
            <div className="bg-white rounded-full" style={{ width: penSize, height: penSize }} />
          </div>
        </div>

        {/* HINT */}
        <div className="text-center mb-6">
          <div className="text-2xl font-bold bg-white/20 backdrop-blur rounded-xl py-3 px-6 inline-block">
            {allStrokes.length} stroke{allStrokes.length !== 1 ? 's' : ''} captured
          </div>
          <div className={`text-xl mt-3 font-medium ${hint.includes('✓') || hint.includes('✅') ? 'text-green-300' : hint.includes('⚠️') || hint.includes('❌') ? 'text-red-300' : 'text-yellow-300'}`}>
            {hint}
          </div>
        </div>

        {/* STROKE DATA */}
        <div className="bg-white/15 backdrop-blur rounded-2xl p-6 mb-8 border border-white/30 max-h-64 overflow-y-auto font-mono text-sm">
          <pre className="text-white/90 whitespace-pre-wrap">
            {strokeDataDisplay.replace(/<strong>/g, '').replace(/<\/strong>/g, '')}
          </pre>
        </div>

        {/* BUTTONS */}
        <div className="flex justify-center gap-6">
          <button
            onClick={clearCanvas}
            className="px-10 py-4 bg-white/25 backdrop-blur border-2 border-white/50 rounded-2xl font-bold text-lg hover:bg-white/40 transition-all hover:scale-105"
          >
            🗑️ Clear All
          </button>
          <button
            onClick={handleDownload}
            className="px-10 py-4 bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl font-bold text-lg shadow-lg hover:shadow-xl transition-all hover:scale-105"
          >
            💾 Download .sav
          </button>
        </div>
      </div>

      {/* CUSTOM STYLES */}
      <style jsx>{`
        .slider {
          -webkit-appearance: none;
          background: rgba(255,255,255,0.3);
          outline: none;
          border-radius: 10px;
        }
        .slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: #F4A261;
          cursor: grab;
          box-shadow: 0 4px 10px rgba(0,0,0,0.3);
        }
        .slider::-moz-range-thumb {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: #F4A261;
          cursor: grab;
          border: none;
          box-shadow: 0 4px 10px rgba(0,0,0,0.3);
        }
      `}</style>
    </div>
  );
};

export default DataCollector;