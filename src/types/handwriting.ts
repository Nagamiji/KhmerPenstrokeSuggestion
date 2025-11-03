export interface StrokePoint {
  x: number;
  y: number;
  t: number;
  type: 'M' | 'L' | 'U';
  penSize: number;
}

export interface CanvasObject {
  type: string;
  path: Array<[string, number, number]>;
  stroke: string;
  strokeWidth: number;
  strokeLineCap: string;
  strokeLineJoin: string;
}

export interface HandwritingData {
  character: string;
  collected_at: string;
  canvas_raw: {
    objects: CanvasObject[];
  };
  strokes_count: number;
  total_points: number;
  metadata: {
    app: string;
    version: string;
    canvas_size: { width: number; height: number };
    pen_sizes: number[];
  };
}

export interface Character {
  char: string;
  name: string;
  filename: string;
}

export interface Transform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface PracticeStroke {
  points: Array<[number, number]>;
  penSize: number;
}

export interface Checkpoint {
  position: [number, number];
  index: number;
  passed: boolean;
}