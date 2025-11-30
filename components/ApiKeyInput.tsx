import React, { useState, useEffect } from 'react';
import { Key } from 'lucide-react';

interface ApiKeyInputProps {
  onKeySet: (key: string) => void;
}

const ApiKeyInput: React.FC<ApiKeyInputProps> = ({ onKeySet }) => {
  const [key, setKey] = useState('');

  // Check environment variable on mount
  useEffect(() => {
    if (process.env.API_KEY) {
      onKeySet(process.env.API_KEY);
    }
  }, [onKeySet]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (key.trim()) {
      onKeySet(key.trim());
    }
  };

  if (process.env.API_KEY) return null; // Don't show if env var exists

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 p-8 rounded-xl shadow-2xl max-w-md w-full">
        <div className="flex flex-col items-center mb-6">
          <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center mb-4">
            <Key className="text-white w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-white">Enter Gemini API Key</h2>
          <p className="text-slate-400 text-center mt-2 text-sm">
            To use Modify Scale, you need a valid Google GenAI API key.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="AIzaSy..."
            className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          />
          <button
            type="submit"
            disabled={!key}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Start App
          </button>
        </form>
        <p className="mt-4 text-xs text-center text-slate-500">
          Your key is stored in memory only.
        </p>
      </div>
    </div>
  );
};

export default ApiKeyInput;