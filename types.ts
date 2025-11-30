export enum AppMode {
  EDITOR = 'EDITOR',
  ASO = 'ASO',
}

export interface ASOAnalysisResult {
  strategy: string;
  prompt: string;
}

export interface ImageFile {
  file: File;
  preview: string;
  base64: string;
  mimeType: string;
}

export interface GenerationConfig {
  model: 'gemini-3-pro-image-preview' | 'gemini-2.5-flash-image';
  aspectRatio: '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
  count: number;
}
