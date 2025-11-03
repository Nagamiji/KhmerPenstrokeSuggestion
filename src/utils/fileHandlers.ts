import { HandwritingData, PracticeStroke, StrokePoint, Character } from '../types/handwriting';

export const CHARACTERS: Character[] = [
  { 
    char: 'ក', 
    name: 'First Consonant', 
    filename: 'ក_handwriting_2025-10-31T15-23-37-988Z.sav' 
  },
  { 
    char: 'ខ', 
    name: 'Second Consonant', 
    filename: 'ខ_handwriting_2025-10-31T15-26-35-629Z.sav' 
  },
  { 
    char: 'គ', 
    name: 'Third Consonant', 
    filename: 'គ_handwriting_2025-10-31T15-29-08-393Z.sav' 
  },
  { 
    char: 'ឃ', 
    name: 'Fourth Consonant', 
    filename: 'ឃ_handwriting_2025-10-31T15-36-39-867Z.sav' 
  },
  { 
    char: 'ង', 
    name: 'Fifth Consonant', 
    filename: 'ង_handwriting_2025-10-31T15-37-15-883Z.sav' 
  }
];

export async function loadHandwritingData(filename: string): Promise<HandwritingData> {
  try {
    const response = await fetch(`/data/${filename}`);
    
    if (!response.ok) {
      throw new Error(`Failed to load ${filename}: ${response.status}`);
    }
    
    const data: HandwritingData = await response.json();
    return data;
  } catch (error) {
    console.error('Error loading handwriting data:', error);
    throw error;
  }
}

export function extractPracticeStrokes(data: HandwritingData): PracticeStroke[] {
  const strokes: PracticeStroke[] = [];
  
  if (!data.canvas_raw?.objects) {
    console.warn('No canvas objects found in data');
    return strokes;
  }

  data.canvas_raw.objects.forEach((obj) => {
    if (!obj.path || !Array.isArray(obj.path)) return;

    const points: Array<[number, number]> = [];
    let currentPos: [number, number] | null = null;

    for (let i = 0; i < obj.path.length; i++) {
      const seg = obj.path[i];
      if (!Array.isArray(seg) || (seg as any).length === 0) continue;

      const cmd = seg[0];

      if (cmd === "M" && seg.length >= 3) {
        currentPos = [parseFloat(seg[1] as unknown as string), parseFloat(seg[2] as unknown as string)];
        points.push([...currentPos]);
      } 
      else if ((cmd === "L" || cmd === "Q" || cmd === "C") && currentPos) {
        for (let j = 1; j < seg.length; j += 2) {
          if (j + 1 < seg.length && typeof seg[j] === 'number' && typeof seg[j+1] === 'number') {
            const x = parseFloat(seg[j] as unknown as string);
            const y = parseFloat(seg[j+1] as unknown as string);
            points.push([x, y]);
            currentPos = [x, y];
          }
        }
      }
    }

    if (points.length > 1) {
      strokes.push({
        points,
        penSize: obj.strokeWidth || 8
      });
    }
  });

  console.log(`Extracted ${strokes.length} practice strokes`);
  return strokes;
}

export function downloadHandwritingData(
  character: string, 
  strokes: StrokePoint[][], 
  penSize: number
): void {
  if (strokes.length === 0) {
    throw new Error('No stroke data to download');
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  
  const canvasData = {
    objects: strokes.map((stroke) => ({
      type: "path" as const,
      path: stroke.map(point => [point.type, point.x, point.y] as [string, number, number]),
      stroke: "#000000",
      strokeWidth: stroke[0]?.penSize || penSize,
      strokeLineCap: "round" as const,
      strokeLineJoin: "round" as const
    }))
  };

  const payload: HandwritingData = {
    character,
    collected_at: `${new Date().toISOString()}Z`,
    canvas_raw: canvasData,
    strokes_count: strokes.length,
    total_points: strokes.reduce((sum, stroke) => sum + stroke.length, 0),
    metadata: {
      app: "Khmer Handwriting Data Collector",
      version: "1.0",
      canvas_size: { width: 400, height: 400 },
      pen_sizes: strokes.map(stroke => stroke[0]?.penSize || penSize)
    }
  };

  const jsonStr = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonStr], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${character}_handwriting_${timestamp}.sav`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function handleFileUpload(file: File): Promise<HandwritingData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string) as HandwritingData;
        
        if (!data.character || !data.canvas_raw) {
          throw new Error('Invalid .sav file format');
        }
        
        resolve(data);
      } catch (error) {
        reject(new Error(`Error parsing .sav file: ${error}`));
      }
    };
    
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}