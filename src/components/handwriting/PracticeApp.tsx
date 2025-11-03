import React, { useState, useRef, useEffect } from 'react';

interface Character {
  char: string;
  filename: string;
}

type Coordinate = [number, number];
type Stroke = Coordinate[];
type Transform = {
  scale: number;
  offsetX: number;
  offsetY: number;
};

interface CanvasData {
  canvas_raw?: {
    objects: Array<{
      path: Array<Array<string | number>>;
    }>;
  };
  strokes?: Stroke[];
  points?: Coordinate[];
  data?: Coordinate[] | Coordinate[][];
}

const CHARACTERS: Character[] = [
  { char: 'ក', filename: '/data/ក_handwriting_2025-10-31T15-23-37-988Z.sav' },
  { char: 'ខ', filename: '/data/ខ_handwriting_2025-10-31T15-26-35-629Z.sav' },
  { char: 'គ', filename: '/data/គ_handwriting_2025-10-31T15-29-08-393Z.sav' },
  { char: 'ឃ', filename: '/data/ឃ_handwriting_2025-10-31T15-36-39-867Z.sav' },
  { char: 'ង', filename: '/data/ង_handwriting_2025-10-31T15-37-15-883Z.sav' },
];

const CANVAS_SIZE = 500;
const CANVAS_MARGIN = 60;

const PracticeApp: React.FC = () => {
  const [currentCharIndex, setCurrentCharIndex] = useState<number>(0);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<number>(0);
  const [userPath, setUserPath] = useState<Coordinate[]>([]);
  const [drawing, setDrawing] = useState<boolean>(false);
  const [completedStrokes, setCompletedStrokes] = useState<number[]>([]);
  const [checkpoints, setCheckpoints] = useState<Coordinate[]>([]);
  const [passedCheckpoints, setPassedCheckpoints] = useState<Set<number>>(new Set());
  const [hint, setHint] = useState<string>('Loading...');
  const [transform, setTransform] = useState<Transform>({ scale: 1, offsetX: 250, offsetY: 250 });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isComplete, setIsComplete] = useState<boolean>(false);
  const [currentCheckpointIndex, setCurrentCheckpointIndex] = useState<number>(0);
  const [wrongDirection, setWrongDirection] = useState<boolean>(false);

  const guideCanvasRef = useRef<HTMLCanvasElement>(null);
  const coveredCanvasRef = useRef<HTMLCanvasElement>(null);
  const userCanvasRef = useRef<HTMLCanvasElement>(null);
  const completedCanvasRef = useRef<HTMLCanvasElement>(null);
  const animationIdRef = useRef<number>(0);

  /* ------------------------------------------------------------------ *
   *  Helpers (unchanged – your logic is PERFECT)
   * ------------------------------------------------------------------ */
  const extractStrokes = (data: CanvasData): Stroke[] => {
    const result: Stroke[] = [];

    if (data?.canvas_raw?.objects) {
      for (const obj of data.canvas_raw.objects) {
        if (!obj.path) continue;
        const pts: Coordinate[] = [];
        let currentPos: Coordinate | null = null;

        for (const seg of obj.path) {
          if (!Array.isArray(seg) || seg.length === 0) continue;
          const cmd = seg[0];

          if (cmd === 'M' && seg.length >= 3) {
            currentPos = [Number(seg[1]), Number(seg[2])];
            pts.push([...currentPos]);
          } else if ((cmd === 'L' || cmd === 'Q' || cmd === 'C') && currentPos) {
            for (let j = 1; j < seg.length; j += 2) {
              if (j + 1 < seg.length) {
                const x = Number(seg[j]);
                const y = Number(seg[j + 1]);
                if (!isNaN(x) && !isNaN(y)) {
                  pts.push([x, y]);
                  currentPos = [x, y];
                }
              }
            }
          }
        }
        if (pts.length > 1) result.push(pts);
      }
    } else if (data?.strokes && Array.isArray(data.strokes)) {
      result.push(...data.strokes);
    } else if (data?.points && Array.isArray(data.points)) {
      result.push(data.points);
    } else if (data?.data) {
      if (Array.isArray(data.data) && data.data.length > 0) {
        if (Array.isArray(data.data[0]) && Array.isArray(data.data[0][0])) {
          result.push(...(data.data as Coordinate[][]));
        } else if (Array.isArray(data.data[0]) && typeof data.data[0][0] === 'number') {
          result.push(data.data as Coordinate[]);
        }
      }
    }
    return result;
  };

  const calculateTransform = (strokesData: Stroke[]): Transform => {
    if (!strokesData?.length) return { scale: 1, offsetX: 250, offsetY: 250 };

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    strokesData.forEach(stroke =>
      stroke.forEach(([x, y]) => {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      })
    );

    const width = maxX - minX;
    const height = maxY - minY;
    if (width === 0 || height === 0) return { scale: 1, offsetX: 250, offsetY: 250 };

    const scaleX = (CANVAS_SIZE - CANVAS_MARGIN * 2) / width;
    const scaleY = (CANVAS_SIZE - CANVAS_MARGIN * 2) / height;
    const scale = Math.min(scaleX, scaleY, 3);

    const scaledWidth = width * scale;
    const scaledHeight = height * scale;
    const offsetX = (CANVAS_SIZE - scaledWidth) / 2 - minX * scale;
    const offsetY = (CANVAS_SIZE - scaledHeight) / 2 - minY * scale;

    return { scale, offsetX, offsetY };
  };

  const transformPoint = (point: Coordinate, t: Transform): Coordinate => [
    point[0] * t.scale + t.offsetX,
    point[1] * t.scale + t.offsetY,
  ];

  const createCheckpoints = (stroke: Stroke, t: Transform): Coordinate[] => {
    if (stroke.length < 2) return [];
    const points: Coordinate[] = [];
    const numCheckpoints = Math.min(6, stroke.length);

    for (let i = 0; i < numCheckpoints; i++) {
      const idx = Math.floor((stroke.length - 1) * i / (numCheckpoints - 1));
      points.push(transformPoint(stroke[idx], t));
    }
    return points;
  };

  const clearCanvas = (canvasRef: React.RefObject<HTMLCanvasElement | null>) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  };

  const drawStaticGuides = (
    currentStrokes: Stroke[],
    currentStrokeIndex: number,
    completed: number[],
    cps: Coordinate[],
    passed: Set<number>,
    t: Transform
  ) => {
    const guideCtx = guideCanvasRef.current?.getContext('2d');
    if (!guideCtx || currentStrokes.length === 0) return;

    guideCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    if (currentStrokeIndex < currentStrokes.length && !isComplete) {
      const stroke = currentStrokes[currentStrokeIndex];
      if (stroke.length >= 2) {
        guideCtx.strokeStyle = 'rgba(100, 100, 100, 0.4)';
        guideCtx.lineWidth = 16;
        guideCtx.lineCap = 'round';
        guideCtx.lineJoin = 'round';
        guideCtx.beginPath();
        stroke.forEach((p, i) => {
          const [x, y] = transformPoint(p, t);
          i === 0 ? guideCtx.moveTo(x, y) : guideCtx.lineTo(x, y);
        });
        guideCtx.stroke();

        cps.forEach((cp, i) => {
          let color = '#888888';
          if (passed.has(i)) color = '#4CAF50';
          else if (i === currentCheckpointIndex) color = '#2196F3';
          else if (i === 0) color = '#2196F3';
          else if (i === cps.length - 1) color = '#F44336';
          
          guideCtx.fillStyle = color;
          guideCtx.beginPath();
          guideCtx.arc(cp[0], cp[1], 14, 0, Math.PI * 2);
          guideCtx.fill();
          guideCtx.strokeStyle = '#fff';
          guideCtx.lineWidth = 4;
          guideCtx.stroke();

          if (i === currentCheckpointIndex && !passed.has(i)) {
            guideCtx.fillStyle = '#fff';
            guideCtx.font = 'bold 14px Arial';
            guideCtx.textAlign = 'center';
            guideCtx.textBaseline = 'middle';
            guideCtx.fillText((i + 1).toString(), cp[0], cp[1]);
          }
        });
      }
    }

    for (let i = currentStrokeIndex + 1; i < currentStrokes.length; i++) {
      const stroke = currentStrokes[i];
      if (stroke.length < 2) continue;
      guideCtx.strokeStyle = 'rgba(200, 200, 200, 0.2)';
      guideCtx.lineWidth = 14;
      guideCtx.beginPath();
      stroke.forEach((p, j) => {
        const [x, y] = transformPoint(p, t);
        j === 0 ? guideCtx.moveTo(x, y) : guideCtx.lineTo(x, y);
      });
      guideCtx.stroke();
    }
  };

  const drawCompletedStrokes = () => {
    const ctx = completedCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    
    completedStrokes.forEach(strokeIdx => {
      const stroke = strokes[strokeIdx];
      if (stroke.length < 2) return;

      ctx.strokeStyle = '#4CAF50';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      stroke.forEach((p, i) => {
        const [x, y] = transformPoint(p, transform);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.stroke();
    });
  };

  const startAnimation = (
    currentStrokes: Stroke[],
    strokeIndex: number,
    completed: number[],
    cps: Coordinate[],
    passed: Set<number>,
    t: Transform
  ) => {
    if (strokeIndex >= currentStrokes.length || isComplete) return;
    const stroke = currentStrokes[strokeIndex];
    let progress = 0;
    const speed = 0.003;

    const animate = () => {
      drawStaticGuides(currentStrokes, strokeIndex, completed, cps, passed, t);

      const idx = Math.floor(progress * (stroke.length - 1));
      const nextIdx = Math.min(idx + 1, stroke.length - 1);
      if (idx < stroke.length - 1) {
        const p1 = stroke[idx];
        const p2 = stroke[nextIdx];
        const [x1, y1] = transformPoint(p1, t);
        const [x2, y2] = transformPoint(p2, t);
        const dx = x2 - x1;
        const dy = y2 - y1;
        const dist = Math.hypot(dx, dy);

        if (dist > 1) {
          const ctx = guideCanvasRef.current?.getContext('2d');
          if (ctx) {
            const angle = Math.atan2(dy, dx);
            ctx.strokeStyle = '#00D9FF';
            ctx.lineWidth = 12;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            const arrowSize = 28;
            ctx.fillStyle = '#00D9FF';
            ctx.beginPath();
            ctx.moveTo(x2, y2);
            ctx.lineTo(x2 - arrowSize * Math.cos(angle - Math.PI / 6), y2 - arrowSize * Math.sin(angle - Math.PI / 6));
            ctx.lineTo(x2 - arrowSize * Math.cos(angle + Math.PI / 6), y2 - arrowSize * Math.sin(angle + Math.PI / 6));
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      progress += speed;
      if (progress >= 1) progress = 0;
      animationIdRef.current = requestAnimationFrame(animate);
    };

    animationIdRef.current = requestAnimationFrame(animate);
  };

  const getPos = (e: React.MouseEvent | React.TouchEvent): Coordinate => {
    const canvas = userCanvasRef.current;
    if (!canvas) return [0, 0];
    const rect = canvas.getBoundingClientRect();
    let clientX: number, clientY: number;
    if ('touches' in e && e.touches[0]) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if ('clientX' in e) {
      clientX = e.clientX;
      clientY = e.clientY;
    } else return [0, 0];

    const x = ((clientX - rect.left) / rect.width) * CANVAS_SIZE;
    const y = ((clientY - rect.top) / rect.height) * CANVAS_SIZE;
    return [x, y];
  };

  const checkDirection = (newPoint: Coordinate): boolean => {
    if (checkpoints.length === 0 || currentCheckpointIndex >= checkpoints.length) return true;
    const currentTarget = checkpoints[currentCheckpointIndex];
    const distanceToTarget = Math.hypot(newPoint[0] - currentTarget[0], newPoint[1] - currentTarget[1]);
    return distanceToTarget < 80;
  };

  const updateCoveredHighlight = (path: Coordinate[]) => {
    const ctx = coveredCanvasRef.current?.getContext('2d');
    if (!ctx || currentStroke >= strokes.length) return;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    const stroke = strokes[currentStroke];
    ctx.strokeStyle = 'rgba(76, 175, 80, 0.7)';
    ctx.lineWidth = 20;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 1; i < stroke.length; i += 3) {
      const [sx, sy] = stroke[i];
      const [tx, ty] = transformPoint([sx, sy], transform);
      const covered = path.some(([ux, uy]) => (ux - tx) ** 2 + (uy - ty) ** 2 < 400);
      if (covered && i > 0) {
        const [px, py] = transformPoint(stroke[i - 1], transform);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
    }
  };

  /* ----------------------- DRAWING HANDLERS ----------------------- */
  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (currentStroke >= strokes.length || isComplete) return;
    e.preventDefault();
    
    const [x, y] = getPos(e);
    const startCheckpoint = checkpoints[0];
    const distanceToStart = Math.hypot(x - startCheckpoint[0], y - startCheckpoint[1]);
    
    if (distanceToStart > 60 && currentCheckpointIndex === 0) {
      setHint('Please start from the blue starting point!');
      return;
    }

    setDrawing(true);
    setWrongDirection(false);
    setUserPath([[x, y]]);

    const ctx = userCanvasRef.current?.getContext('2d');
    if (ctx) {
      clearCanvas(userCanvasRef);
      ctx.strokeStyle = wrongDirection ? '#ff4444' : '#000000';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
    }

    if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);
    setHint('Follow the checkpoints in order from start to end');
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawing || isComplete) return;
    e.preventDefault();
    const [x, y] = getPos(e);
    
    const isCorrectDirection = checkDirection([x, y]);
    
    if (!isCorrectDirection && userPath.length > 5) {
      setWrongDirection(true);
      setHint('Wrong direction! Please follow the sequence from start to end');
      
      const ctx = userCanvasRef.current?.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = '#ff4444';
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      
      setUserPath(prev => [...prev, [x, y]]);
      return;
    }
    
    setWrongDirection(false);

    const ctx = userCanvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = '#000000';
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    setUserPath(prev => {
      const newPath: Coordinate[] = [...prev, [x, y]];

      if (currentCheckpointIndex < checkpoints.length) {
        const currentCp = checkpoints[currentCheckpointIndex];
        const dist = Math.hypot(x - currentCp[0], y - currentCp[1]);
        
        if (dist < 60) {
          setPassedCheckpoints(prev => new Set([...prev, currentCheckpointIndex]));
          setCurrentCheckpointIndex(prev => prev + 1);
          setHint(`Good! Now move to checkpoint ${currentCheckpointIndex + 2} of ${checkpoints.length}`);
        }
      }

      if (newPath.length % 5 === 0) updateCoveredHighlight(newPath);
      return newPath;
    });
  };

  const advanceToNextStroke = () => {
    clearCanvas(userCanvasRef);
    setCompletedStrokes(prev => [...prev, currentStroke]);

    if (currentStroke + 1 < strokes.length) {
      setCurrentStroke(prev => prev + 1);
      setCurrentCheckpointIndex(0);
      setHint('Perfect! Now trace the next stroke');
      clearCanvas(coveredCanvasRef);
      setUserPath([]);
      setPassedCheckpoints(new Set());
      setWrongDirection(false);
    } else {
      setIsComplete(true);
      setHint(`Amazing! You completed ${CHARACTERS[currentCharIndex].char}!`);
      const finalCPs = createCheckpoints(strokes[currentStroke], transform);
      const allPassed = new Set(finalCPs.map((_, i) => i));
      setCheckpoints(finalCPs);
      setPassedCheckpoints(allPassed);
      setTimeout(() => {
        drawStaticGuides(strokes, currentStroke, [...completedStrokes, currentStroke], finalCPs, allPassed, transform);
      }, 50);
    }
  };

  const stopDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawing || isComplete) return;
    e.preventDefault();
    setDrawing(false);

    setUserPath(latestPath => {
      const allCheckpointsPassed = passedCheckpoints.size === checkpoints.length;
      const isCompleteStroke = latestPath.length >= 3 && allCheckpointsPassed;

      if (currentStroke < strokes.length && isCompleteStroke) {
        advanceToNextStroke();
      } else if (currentStroke < strokes.length) {
        const missed = checkpoints.length - passedCheckpoints.size;
        if (wrongDirection) {
          setHint('Wrong direction detected! Please restart from the beginning');
        } else if (missed > 0) {
          setHint(`Missed ${missed} checkpoint${missed > 1 ? 's' : ''}. Follow the sequence from start to end`);
        } else {
          setHint('Keep going! Follow all checkpoints in order');
        }
      }
      return latestPath;
    });
  };

  const resetDrawing = () => {
    if (wrongDirection || currentStroke >= strokes.length || isComplete) return;
    clearCanvas(userCanvasRef);
    clearCanvas(coveredCanvasRef);
    setUserPath([]);
    setPassedCheckpoints(new Set());
    setCurrentCheckpointIndex(0);
    setWrongDirection(false);
    setHint('Follow the checkpoints in sequence from start to end');
  };

  const loadCharacterData = async (filename: string): Promise<Stroke[]> => {
    const resp = await fetch(filename);
    if (!resp.ok) throw new Error(`Failed to load ${filename}`);
    const data = (await resp.json()) as CanvasData;
    const extracted = extractStrokes(data);
    if (extracted.length === 0) throw new Error('No strokes found in file');
    return extracted;
  };

  const selectCharacter = async (index: number) => {
    if (index === currentCharIndex && strokes.length > 0) return;

    setIsLoading(true);
    setCurrentCharIndex(index);
    setHint('Loading...');

    if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);

    try {
      const extracted = await loadCharacterData(CHARACTERS[index].filename);
      const newTransform = calculateTransform(extracted);
      setStrokes(extracted);
      setTransform(newTransform);
      setCurrentStroke(0);
      setCurrentCheckpointIndex(0);
      setCompletedStrokes([]);
      setUserPath([]);
      setPassedCheckpoints(new Set());
      setDrawing(false);
      setIsComplete(false);
      setWrongDirection(false);
      clearCanvas(userCanvasRef);
      clearCanvas(coveredCanvasRef);
      clearCanvas(completedCanvasRef);
      setHint('Ready! Follow checkpoints in sequence from start to end');
    } catch (err) {
      setHint(`Error loading ${CHARACTERS[index].char}: ${(err as Error).message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const resetAll = () => {
    if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);
    setCurrentStroke(0);
    setCurrentCheckpointIndex(0);
    setCompletedStrokes([]);
    setUserPath([]);
    setPassedCheckpoints(new Set());
    setDrawing(false);
    setIsComplete(false);
    setWrongDirection(false);
    clearCanvas(userCanvasRef);
    clearCanvas(coveredCanvasRef);
    clearCanvas(completedCanvasRef);
    setHint('Follow the checkpoints in sequence from start to end');
  };

  const clearDrawing = () => {
    if (isComplete) return;
    resetDrawing();
  };

  useEffect(() => {
    selectCharacter(0);
  }, []);

  useEffect(() => {
    if (isComplete) return;
    if (strokes.length === 0 || currentStroke >= strokes.length) return;

    if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);

    const newCheckpoints = createCheckpoints(strokes[currentStroke], transform);
    setCheckpoints(newCheckpoints);
    setPassedCheckpoints(new Set());
    setCurrentCheckpointIndex(0);
    setWrongDirection(false);
    clearCanvas(userCanvasRef);
    clearCanvas(coveredCanvasRef);
    drawCompletedStrokes();
    startAnimation(strokes, currentStroke, completedStrokes, newCheckpoints, new Set(), transform);

    return () => {
      if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);
    };
  }, [currentStroke, strokes, transform, completedStrokes, isComplete]);

  useEffect(() => {
    drawCompletedStrokes();
  }, [completedStrokes, transform]);

  /* ----------------------- RENDER – NOW WITH YOUR GRADIENT! ----------------------- */
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-5 text-readable">
      {/* MAIN CARD – FROSTED GLASS */}
      <div className="w-full max-w-3xl p-10 rounded-3xl shadow-2xl bg-white/20 backdrop-blur-xl border border-white/30">
        
        {/* CHARACTER SELECTOR */}
        <div className="flex justify-center gap-4 mb-6 flex-wrap">
          {CHARACTERS.map((c, i) => (
            <button
              key={c.char}
              onClick={() => selectCharacter(i)}
              disabled={isLoading}
              className={`text-5xl font-bold px-6 py-3 rounded-2xl transition-all ${
                i === currentCharIndex 
                  ? 'bg-yellow-400/40 border-4 border-yellow-300 shadow-lg shadow-yellow-400/50' 
                  : 'bg-white/20 border-2 border-white/40'
              } hover:scale-110 disabled:opacity-50`}
            >
              {c.char}
            </button>
          ))}
        </div>

        {/* BIG CHARACTER */}
        <div className="text-9xl font-bold text-center mb-4 drop-shadow-2xl">
          {CHARACTERS[currentCharIndex].char}
        </div>
        <div className="text-2xl text-center opacity-90 mb-8 font-medium tracking-wider">
          Khmer Handwriting Practice
        </div>

        {/* CANVAS – FROSTED & GLOWING */}
        <div className="relative mx-auto mb-8 rounded-3xl overflow-hidden shadow-2xl bg-white/25 backdrop-blur-md border-4 border-white/40"
             style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}>
          <canvas ref={guideCanvasRef} width={CANVAS_SIZE} height={CANVAS_SIZE} className="absolute inset-0" style={{ zIndex: 1 }} />
          <canvas ref={completedCanvasRef} width={CANVAS_SIZE} height={CANVAS_SIZE} className="absolute inset-0" style={{ zIndex: 2 }} />
          <canvas ref={coveredCanvasRef} width={CANVAS_SIZE} height={CANVAS_SIZE} className="absolute inset-0" style={{ zIndex: 3 }} />
          <canvas 
            ref={userCanvasRef} 
            width={CANVAS_SIZE} 
            height={CANVAS_SIZE} 
            className="absolute inset-0 cursor-crosshair" 
            style={{ zIndex: 4 }}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
          />
        </div>

        {/* INFO */}
        <div className="text-center space-y-3">
          <div className="text-2xl font-bold">
            {strokes.length > 0 ? `Stroke ${currentStroke + 1} / ${strokes.length}` : 'Loading...'}
          </div>
          <div className={`text-xl font-medium min-h-8 ${wrongDirection ? 'text-red-400' : 'text-yellow-300'}`}>
            {hint}
          </div>
          <div className="text-sm opacity-75">
            Checkpoints: {passedCheckpoints.size}/{checkpoints.length}
          </div>
        </div>

        {/* BUTTONS */}
        <div className="flex justify-center gap-6 mt-10">
          <button
            onClick={resetAll}
            disabled={isLoading || strokes.length === 0}
            className="px-8 py-4 rounded-2xl font-bold text-lg bg-white/25 backdrop-blur border-2 border-white/50 hover:bg-white/40 transition-all disabled:opacity-50"
          >
            Replay All
          </button>
          <button
            onClick={clearDrawing}
            disabled={isLoading || isComplete}
            className={`px-8 py-4 rounded-2xl font-bold text-lg backdrop-blur border-2 transition-all ${
              wrongDirection 
                ? 'bg-red-500/40 border-red-400 text-white' 
                : 'bg-white/25 border-white/50 hover:bg-white/40'
            } disabled:opacity-50`}
          >
            {wrongDirection ? 'Restart Stroke' : 'Clear Stroke'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PracticeApp;