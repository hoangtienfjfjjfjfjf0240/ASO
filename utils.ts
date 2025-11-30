import { ImageFile } from './types';

export const fileToGenerativePart = async (file: File): Promise<ImageFile> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Extract the base64 part (remove "data:image/jpeg;base64," prefix)
      const base64Data = base64String.split(',')[1];
      resolve({
        file,
        preview: base64String,
        base64: base64Data,
        mimeType: file.type,
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const parseASOResponse = (text: string): { strategy: string; prompt: string } => {
  const strategyMatch = text.match(/\[CHIẾN LƯỢC\]\s*([\s\S]*?)\s*\[PROMPT\]/i);
  const promptMatch = text.match(/\[PROMPT\]\s*([\s\S]*)/i);

  return {
    strategy: strategyMatch ? strategyMatch[1].trim() : "Unable to parse strategy.",
    prompt: promptMatch ? promptMatch[1].trim() : text.trim(), // Fallback to full text if parsing fails
  };
};
