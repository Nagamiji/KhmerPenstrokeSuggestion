import React, { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';

interface CanvasProps {
  width: number;
  height: number;
  onDrawStart?: (x: number, y: number) => void;
  onDraw?: (x: number, y: number) => void;
  onDrawEnd?: () => void;
  className?: string;
  penSize?: number;
  disabled?: boolean;
}

export interface CanvasRef {
  clear: () => void;
}

const Canvas = forwardRef<CanvasRef, CanvasProps>(({
  width,
  height,
  onDrawStart,
  onDraw,
  onDrawEnd,
  className = '',
  penSize = 8,
  disabled = false
}, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.lineWidth = penSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#000000';
  }, [penSize]);

  const getPosition = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>): [number, number] => {
    const canvas = canvasRef.current;
    if (!canvas) return [0, 0];

    const rect = canvas.getBoundingClientRect();
    let clientX: number, clientY: number;

    if ('touches' in e && e.touches[0]) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if ('clientX' in e) {
      clientX = e.clientX;
      clientY = e.clientY;
    } else {
      return [0, 0];
    }

    const x = ((clientX - rect.left) / rect.width) * width;
    const y = ((clientY - rect.top) / rect.height) * height;
    return [x, y];
  };

  const handleMouseStart = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.preventDefault();
    
    const [x, y] = getPosition(e);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    
    if (ctx) {
      isDrawing.current = true;
      ctx.beginPath();
      ctx.moveTo(x, y);
      onDrawStart?.(x, y);
    }
  };

  const handleMouseDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current || disabled) return;
    e.preventDefault();

    const [x, y] = getPosition(e);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    
    if (ctx) {
      ctx.lineTo(x, y);
      ctx.stroke();
      onDraw?.(x, y);
    }
  };

  const handleMouseEnd = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    e.preventDefault();
    
    isDrawing.current = false;
    onDrawEnd?.();
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.preventDefault();
    
    const [x, y] = getPosition(e);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    
    if (ctx) {
      isDrawing.current = true;
      ctx.beginPath();
      ctx.moveTo(x, y);
      onDrawStart?.(x, y);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current || disabled) return;
    e.preventDefault();

    const [x, y] = getPosition(e);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    
    if (ctx) {
      ctx.lineTo(x, y);
      ctx.stroke();
      onDraw?.(x, y);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    e.preventDefault();
    
    isDrawing.current = false;
    onDrawEnd?.();
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, width, height);
    }
  };

  useImperativeHandle(ref, () => ({
    clear: clearCanvas
  }));

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={className}
      onMouseDown={handleMouseStart}
      onMouseMove={handleMouseDraw}
      onMouseUp={handleMouseEnd}
      onMouseLeave={handleMouseEnd}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{
        cursor: disabled ? 'default' : 'crosshair',
        touchAction: 'none'
      }}
    />
  );
});

Canvas.displayName = 'Canvas';

export default Canvas;