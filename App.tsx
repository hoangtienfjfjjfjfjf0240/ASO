import React, { useState, useEffect } from 'react';
import { Image, Layers, Zap, Key, Settings2 } from 'lucide-react';
import ApiKeyInput from './components/ApiKeyInput';
import ImageEditor from './components/ImageEditor';
import ASOGenerator from './components/ASOGenerator';
import { AppMode } from './types';

const App: React.FC = () => {
  const [apiKey, setApiKey] = useState<string>('');
  const [mode, setMode] = useState<AppMode>(AppMode.EDITOR);
  const [isKeyVisible, setIsKeyVisible] = useState(false);

  // Initialize from env if available
  useEffect(() => {
    if (process.env.API_KEY) {
      setApiKey(process.env.API_KEY);
    }
  }, []);

  if (!apiKey && !process.env.API_KEY) {
    return <ApiKeyInput onKeySet={setApiKey} />;
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 flex flex-col">
      {/* Navigation Header */}
      <header className="border-b border-slate-800 bg-[#0f172a]/95 backdrop-blur-sm sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Zap className="text-white w-5 h-5 fill-current" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white hidden sm:inline">Modify Scale</span>
          </div>
          
          <nav className="flex bg-slate-800/50 p-1 rounded-lg shrink-0">
            <button
              onClick={() => setMode(AppMode.EDITOR)}
              className={`px-3 sm:px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
                mode === AppMode.EDITOR
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              <Image size={16} /> <span className="hidden sm:inline">Editor</span>
            </button>
            <button
              onClick={() => setMode(AppMode.ASO)}
              className={`px-3 sm:px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
                mode === AppMode.ASO
                  ? 'bg-green-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              <Layers size={16} /> <span className="hidden sm:inline">ASO Architect</span>
            </button>
          </nav>

          <div className="flex items-center gap-3 flex-1 justify-end min-w-0">
             <div className="relative group flex items-center bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-all max-w-[200px] sm:max-w-[240px]">
                <Key size={14} className="text-slate-500 shrink-0 mr-2" />
                <input 
                  type={isKeyVisible ? "text" : "password"}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter API Key"
                  className="bg-transparent border-none outline-none text-xs sm:text-sm text-slate-300 w-full placeholder-slate-600"
                />
             </div>
             <button 
                onClick={() => setIsKeyVisible(!isKeyVisible)}
                className="text-slate-500 hover:text-slate-300 transition"
                title="Toggle API Key visibility"
             >
                <Settings2 size={18} />
             </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        <div className="h-[calc(100vh-8rem)]">
          {mode === AppMode.EDITOR ? (
            <ImageEditor apiKey={apiKey} />
          ) : (
            <ASOGenerator apiKey={apiKey} />
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
