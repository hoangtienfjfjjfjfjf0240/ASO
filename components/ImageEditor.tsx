import React, { useState, useRef } from 'react';
import { Upload, Wand2, Download, RefreshCw, AlertCircle } from 'lucide-react';
import { ImageFile } from '../types';
import { fileToGenerativePart } from '../utils';
import { editImageWithGemini } from '../services/geminiService';

interface ImageEditorProps {
  apiKey: string;
}

const ImageEditor: React.FC<ImageEditorProps> = ({ apiKey }) => {
  const [sourceImage, setSourceImage] = useState<ImageFile | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [model, setModel] = useState('gemini-2.5-flash-image');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const img = await fileToGenerativePart(e.target.files[0]);
        setSourceImage(img);
        setResultImage(null);
        setError(null);
      } catch (err) {
        setError("Failed to load image");
      }
    }
  };

  const handleGenerate = async () => {
    if (!sourceImage || !prompt || !apiKey) return;

    setLoading(true);
    setError(null);
    try {
      const response = await editImageWithGemini(apiKey, sourceImage, prompt, model);
      
      let imageUrl = null;
      // Iterate to find image part
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
                break;
            }
        }
      }

      if (imageUrl) {
        setResultImage(imageUrl);
      } else {
        setError("No image generated. The model might have returned text only.");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to generate image.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
      {/* Left Panel: Input */}
      <div className="bg-slate-800/50 rounded-2xl p-6 border border-slate-700 flex flex-col h-full">
        <div className="flex items-center justify-between mb-4">
             <h3 className="text-xl font-semibold text-white flex items-center gap-2">
                <Upload size={20} className="text-blue-400" /> Source
             </h3>
             <select 
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="bg-slate-900 text-slate-200 text-xs rounded border border-slate-600 px-3 py-1.5 outline-none focus:border-blue-500"
              >
                <option value="gemini-2.5-flash-image">Gemini 2.5 Flash (Fast)</option>
                <option value="gemini-3-pro-image-preview">Gemini 3.0 Pro (Quality)</option>
              </select>
        </div>

        <div 
          className="flex-1 border-2 border-dashed border-slate-600 rounded-xl flex items-center justify-center bg-slate-900/50 relative overflow-hidden group hover:border-blue-500/50 transition-colors cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          {sourceImage ? (
            <img 
              src={sourceImage.preview} 
              alt="Source" 
              className="w-full h-full object-contain p-4" 
            />
          ) : (
            <div className="text-center p-6">
              <Upload className="w-12 h-12 text-slate-500 mx-auto mb-3 group-hover:text-blue-400 transition" />
              <p className="text-slate-400">Click to upload an image to edit</p>
            </div>
          )}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
            accept="image/*"
          />
        </div>

        <div className="mt-6">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            What do you want to change?
          </label>
          <div className="relative">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Add a cyberpunk filter, remove the background, make it look like a sketch..."
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none h-24"
            />
            <button
              onClick={handleGenerate}
              disabled={loading || !sourceImage || !prompt}
              className="absolute bottom-3 right-3 bg-blue-600 hover:bg-blue-500 text-white p-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition shadow-lg"
            >
              {loading ? <RefreshCw className="animate-spin w-5 h-5" /> : <Wand2 className="w-5 h-5" />}
            </button>
          </div>
          {error && (
            <div className="mt-3 text-red-400 text-sm flex items-center gap-2">
              <AlertCircle size={16} /> {error}
            </div>
          )}
        </div>
      </div>

      {/* Right Panel: Result */}
      <div className="bg-slate-800/50 rounded-2xl p-6 border border-slate-700 flex flex-col h-full">
        <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
          <Wand2 size={20} className="text-purple-400" /> Result
        </h3>
        
        <div className="flex-1 bg-slate-900/50 rounded-xl flex items-center justify-center border border-slate-800 overflow-hidden relative">
          {loading ? (
             <div className="flex flex-col items-center gap-3">
               <div className="w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
               <p className="text-blue-400 font-medium animate-pulse">Generating...</p>
             </div>
          ) : resultImage ? (
            <>
              <img 
                src={resultImage} 
                alt="Result" 
                className="w-full h-full object-contain" 
              />
              <a 
                href={resultImage} 
                download="gemini-edit.png"
                className="absolute top-4 right-4 bg-black/60 hover:bg-black/80 text-white p-2 rounded-lg backdrop-blur-md transition"
              >
                <Download size={20} />
              </a>
            </>
          ) : (
            <p className="text-slate-600">Generated image will appear here</p>
          )}
        </div>
        
        {resultImage && (
             <div className="mt-6 h-24 flex items-center justify-center text-slate-500 text-sm">
                 Result from {model === 'gemini-3-pro-image-preview' ? 'Gemini 3.0 Pro' : 'Gemini 2.5 Flash'}
             </div>
        )}
      </div>
    </div>
  );
};

export default ImageEditor;
