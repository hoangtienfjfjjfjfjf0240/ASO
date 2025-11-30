import React, { useState, useRef } from 'react';
import { Layers, Plus, Trash2, ArrowRight, Play, CheckCircle2, Code, FileImage, Settings, Grid } from 'lucide-react';
import { ImageFile, ASOAnalysisResult, GenerationConfig } from '../types';
import { fileToGenerativePart, parseASOResponse } from '../utils';
import { analyzeASORequest, generateImagesFromPrompt } from '../services/geminiService';

interface ASOGeneratorProps {
  apiKey: string;
}

const ASOGenerator: React.FC<ASOGeneratorProps> = ({ apiKey }) => {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [description, setDescription] = useState('');
  
  // Settings
  const [config, setConfig] = useState<GenerationConfig>({
    model: 'gemini-3-pro-image-preview',
    aspectRatio: '9:16',
    count: 1
  });

  // Phase 1: Analysis State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ASOAnalysisResult | null>(null);
  
  // Phase 2: Generation State
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && images.length < 2) {
      const newFiles = Array.from(e.target.files).slice(0, 2 - images.length);
      const processed = await Promise.all(newFiles.map(fileToGenerativePart));
      setImages(prev => [...prev, ...processed]);
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const runBatchAnalysis = async () => {
    if (!description && images.length === 0) return;
    
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setGeneratedImages([]);
    
    try {
      const rawText = await analyzeASORequest(apiKey, description, images);
      const parsed = parseASOResponse(rawText);
      setAnalysisResult(parsed);
    } catch (error) {
      console.error("Analysis failed", error);
      alert("Analysis failed. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const runImageGeneration = async () => {
    if (!analysisResult?.prompt) return;

    setIsGeneratingImage(true);
    setGeneratedImages([]);
    try {
      const responses = await generateImagesFromPrompt(apiKey, analysisResult.prompt, config);
      
      const newImages: string[] = [];
      
      responses.forEach(response => {
        if (response.candidates?.[0]?.content?.parts) {
          for (const part of response.candidates[0].content.parts) {
              if (part.inlineData) {
                  newImages.push(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
                  break;
              }
          }
        }
      });

      if (newImages.length > 0) {
        setGeneratedImages(newImages);
      } else {
        alert("Model returned text only, no image.");
      }
    } catch (error) {
      console.error(error);
      alert("Image generation failed.");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* Header Info */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-900 p-4 rounded-xl border border-slate-700 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-1">
            <Layers className="text-green-400" /> ASO Screenshot Architect
          </h2>
          <p className="text-slate-400 text-xs">
            Auto-detects mode: <span className="text-slate-300">Text Only</span>, <span className="text-slate-300">1 Image</span>, or <span className="text-slate-300">2 Images</span>.
          </p>
        </div>

        {/* Configuration Toolbar */}
        <div className="flex flex-wrap items-center gap-3 bg-slate-900/50 p-2 rounded-lg border border-slate-700">
           
           {/* Model Selector */}
           <div className="flex flex-col">
              <label className="text-[10px] text-slate-500 uppercase font-bold px-1">Model</label>
              <select 
                value={config.model}
                onChange={(e) => setConfig({...config, model: e.target.value as any})}
                className="bg-slate-800 text-white text-xs rounded border border-slate-600 px-2 py-1 outline-none focus:border-green-500"
              >
                <option value="gemini-3-pro-image-preview">Gemini 3.0 Pro (High Quality)</option>
                <option value="gemini-2.5-flash-image">Gemini 2.5 Flash (Fast)</option>
              </select>
           </div>

           {/* Ratio Selector */}
           <div className="flex flex-col">
              <label className="text-[10px] text-slate-500 uppercase font-bold px-1">Size</label>
              <select 
                value={config.aspectRatio}
                onChange={(e) => setConfig({...config, aspectRatio: e.target.value as any})}
                className="bg-slate-800 text-white text-xs rounded border border-slate-600 px-2 py-1 outline-none focus:border-green-500"
              >
                <option value="9:16">9:16 (Portrait)</option>
                <option value="16:9">16:9 (Landscape)</option>
                <option value="1:1">1:1 (Square)</option>
                <option value="3:4">3:4</option>
                <option value="4:3">4:3</option>
              </select>
           </div>

           {/* Count Selector */}
           <div className="flex flex-col">
              <label className="text-[10px] text-slate-500 uppercase font-bold px-1">Count</label>
              <select 
                value={config.count}
                onChange={(e) => setConfig({...config, count: Number(e.target.value)})}
                className="bg-slate-800 text-white text-xs rounded border border-slate-600 px-2 py-1 outline-none focus:border-green-500"
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
                <option value={4}>4</option>
              </select>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 h-full overflow-hidden">
        
        {/* Column 1: Inputs */}
        <div className="xl:col-span-1 flex flex-col gap-4 overflow-y-auto">
          <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">1. Inputs</h3>
            
            <div className="mb-6">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Description / Requirement
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder='e.g., "Antivirus feature, shield icon flying up" or "Make it orange theme"'
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white h-32 focus:ring-2 focus:ring-green-500 focus:outline-none resize-none"
              />
            </div>

            <div className="mb-6">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex justify-between">
                Reference Images <span>{images.length}/2</span>
              </label>
              
              <div className="grid grid-cols-2 gap-3">
                {images.map((img, idx) => (
                  <div key={idx} className="relative aspect-[9/16] bg-slate-900 rounded-lg overflow-hidden border border-slate-600 group">
                    <img src={img.preview} alt={`Ref ${idx}`} className="w-full h-full object-cover" />
                    <button 
                      onClick={() => removeImage(idx)}
                      className="absolute top-2 right-2 bg-red-500/80 hover:bg-red-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition"
                    >
                      <Trash2 size={14} />
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-[10px] text-center py-1 text-slate-200">
                      {idx === 0 ? 'Style/Base' : 'UI Content'}
                    </div>
                  </div>
                ))}

                {images.length < 2 && (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-[9/16] border-2 border-dashed border-slate-700 rounded-lg flex flex-col items-center justify-center text-slate-500 hover:border-green-500 hover:text-green-400 hover:bg-slate-800/50 cursor-pointer transition"
                  >
                    <Plus size={24} className="mb-1" />
                    <span className="text-xs">Add Image</span>
                  </div>
                )}
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept="image/*"
                multiple
              />
            </div>

            <button
              onClick={runBatchAnalysis}
              disabled={isAnalyzing || (!description && images.length === 0)}
              className="w-full bg-green-600 hover:bg-green-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition shadow-lg"
            >
              {isAnalyzing ? (
                <>Analyzing Inputs...</>
              ) : (
                <>Run Architect <Play size={18} fill="currentColor" /></>
              )}
            </button>
          </div>
        </div>

        {/* Column 2: Architect Output */}
        <div className="xl:col-span-1 flex flex-col gap-4 overflow-y-auto">
           <div className={`bg-slate-800/50 p-6 rounded-2xl border border-slate-700 h-full flex flex-col ${!analysisResult ? 'opacity-50' : ''}`}>
             <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
               2. Architect Plan <Code size={18} className="text-blue-400"/>
             </h3>

             {isAnalyzing ? (
               <div className="flex-1 flex flex-col items-center justify-center text-slate-500 gap-4">
                 <div className="w-8 h-8 border-4 border-green-500/30 border-t-green-500 rounded-full animate-spin"></div>
                 <p className="text-sm">Designing layout...</p>
               </div>
             ) : analysisResult ? (
               <div className="flex flex-col gap-4 h-full">
                 <div className="bg-slate-900 p-4 rounded-lg border-l-4 border-blue-500">
                   <span className="text-xs font-bold text-blue-400 uppercase">Strategy</span>
                   <p className="text-slate-200 text-sm mt-1">{analysisResult.strategy}</p>
                 </div>

                 <div className="flex-1 bg-slate-950 rounded-lg p-4 font-mono text-xs text-slate-300 overflow-y-auto border border-slate-800 relative max-h-[400px]">
                   <div className="absolute top-2 right-2 text-[10px] text-slate-600 uppercase">Generated Prompt</div>
                   {analysisResult.prompt}
                 </div>

                 <button
                    onClick={runImageGeneration}
                    disabled={isGeneratingImage}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition shadow-lg mt-auto"
                  >
                    {isGeneratingImage ? "Rendering..." : `Generate (${config.count})`}
                    {!isGeneratingImage && <ArrowRight size={18} />}
                  </button>
               </div>
             ) : (
               <div className="flex-1 flex items-center justify-center text-slate-600 text-sm text-center px-8">
                 Run the Architect to generate a strategy and prompt.
               </div>
             )}
           </div>
        </div>

        {/* Column 3: Final Image */}
        <div className="xl:col-span-1 flex flex-col gap-4 overflow-y-auto">
          <div className={`bg-slate-800/50 p-6 rounded-2xl border border-slate-700 h-full flex flex-col ${generatedImages.length === 0 ? 'opacity-50' : ''}`}>
             <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
               3. Result <FileImage size={18} className="text-purple-400"/>
             </h3>

             <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 relative overflow-hidden min-h-[400px]">
                {isGeneratingImage ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                    <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
                    <p className="text-indigo-400 text-sm font-medium animate-pulse">
                      Generating {config.count} image(s)...
                    </p>
                  </div>
                ) : generatedImages.length > 0 ? (
                  <div className="w-full h-full overflow-y-auto p-4 grid grid-cols-1 gap-4">
                    {generatedImages.map((img, idx) => (
                      <div key={idx} className="relative group rounded-lg overflow-hidden border border-slate-700">
                        <img src={img} alt={`Result ${idx}`} className="w-full h-auto object-contain" />
                        <div className="absolute bottom-0 left-0 right-0 bg-black/70 p-2 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity">
                           <span className="text-xs text-white">#{idx + 1}</span>
                           <a 
                             href={img} 
                             download={`aso-gen-${idx+1}.png`}
                             className="text-xs bg-white text-black px-2 py-1 rounded hover:bg-slate-200"
                           >
                             Download
                           </a>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-slate-600 text-sm gap-2">
                    <Settings className="w-8 h-8 opacity-50" />
                    <span>Ready to Generate</span>
                  </div>
                )}
             </div>
             
             {generatedImages.length > 0 && (
                <div className="mt-4 flex justify-between items-center">
                   <div className="flex items-center gap-2 text-green-400 text-sm">
                      <CheckCircle2 size={16} /> Done ({config.model === 'gemini-3-pro-image-preview' ? '3.0 Pro' : '2.5 Flash'})
                   </div>
                </div>
             )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default ASOGenerator;
