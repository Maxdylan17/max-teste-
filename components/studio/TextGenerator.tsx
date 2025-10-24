import React, { useState } from 'react';
import { generateGroundedText, generateHeadlineVariations } from '../../services/geminiService';
import { Clipboard, MapPin, Search, Sparkles, Zap } from 'lucide-react';
import { marked } from 'marked';
import { HeadlineVariation, MapSource, WebSource } from '../../types';

type ModelType = 'flash' | 'pro';
type ToolType = 'general' | 'headlines';

const TextGenerator: React.FC = () => {
    const [prompt, setPrompt] = useState('');
    const [model, setModel] = useState<ModelType>('flash');
    const [tool, setTool] = useState<ToolType>('general');
    const [useSearch, setUseSearch] = useState(false);
    const [useMaps, setUseMaps] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState('');
    const [headlineResults, setHeadlineResults] = useState<HeadlineVariation[]>([]);
    const [webSources, setWebSources] = useState<WebSource[]>([]);
    const [mapSources, setMapSources] = useState<MapSource[]>([]);
    const [error, setError] = useState('');

    const handleGenerate = async () => {
        if (!prompt.trim()) return;
        setIsLoading(true);
        setError('');
        setResult('');
        setHeadlineResults([]);
        setWebSources([]);
        setMapSources([]);

        try {
            if (tool === 'general') {
                const response = await generateGroundedText(prompt, model, useSearch, useMaps);
                setResult(response.text);
                if(response.webSources) setWebSources(response.webSources);
                if(response.mapSources) setMapSources(response.mapSources);
            } else if (tool === 'headlines') {
                 const response = await generateHeadlineVariations(prompt);
                 setHeadlineResults(response);
            }
        } catch (e) {
            console.error(e);
            setError('Ocorreu uma falha. Tente novamente.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleCopy = () => {
        const textToCopy = tool === 'general' ? result : headlineResults.map(h => h.headline).join('\n');
        navigator.clipboard.writeText(textToCopy);
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="flex flex-col gap-4">
                <h2 className="text-2xl font-bold text-white">Painel de Comando</h2>
                
                <div className="bg-slate-800 p-4 rounded-lg">
                    <label className="block text-slate-300 mb-2">Ferramenta</label>
                    <div className="flex gap-2">
                        <button onClick={() => setTool('general')} className={`flex-1 p-2 rounded ${tool === 'general' ? 'bg-primary-600' : 'bg-slate-700'}`}>Escrita Geral</button>
                        <button onClick={() => setTool('headlines')} className={`flex-1 p-2 rounded ${tool === 'headlines' ? 'bg-primary-600' : 'bg-slate-700'}`}>Gerador de Títulos A/B</button>
                    </div>
                </div>

                <div className="bg-slate-800 p-4 rounded-lg">
                     <label className="block text-slate-300 mb-2">Modelo de IA</label>
                     <div className="flex gap-2">
                         <button onClick={() => setModel('flash')} className={`flex-1 p-2 rounded ${model === 'flash' ? 'bg-primary-600' : 'bg-slate-700'}`}>Flash (Rápido)</button>
                         <button onClick={() => setModel('pro')} className={`flex-1 p-2 rounded ${model === 'pro' ? 'bg-primary-600' : 'bg-slate-700'}`}>Pro (Complexo)</button>
                     </div>
                </div>

                {tool === 'general' && (
                    <div className="bg-slate-800 p-4 rounded-lg space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="text-slate-300 flex items-center gap-2"><Search size={18}/> Usar Google Search?</label>
                            <label htmlFor="search-toggle" className="inline-flex relative items-center cursor-pointer">
                                <input type="checkbox" checked={useSearch} onChange={(e) => setUseSearch(e.target.checked)} id="search-toggle" className="sr-only peer" />
                                <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                            </label>
                        </div>
                        <div className="flex items-center justify-between">
                            <label className="text-slate-300 flex items-center gap-2"><MapPin size={18}/> Usar Google Maps?</label>
                            <label htmlFor="maps-toggle" className="inline-flex relative items-center cursor-pointer">
                                <input type="checkbox" checked={useMaps} onChange={(e) => setUseMaps(e.target.checked)} id="maps-toggle" className="sr-only peer" />
                                <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                            </label>
                        </div>
                    </div>
                )}
                

                <div>
                     <label htmlFor="prompt" className="block text-slate-300 mb-2">{tool === 'general' ? 'Seu Comando' : 'Tópico ou Conteúdo do Artigo'}</label>
                    <textarea
                        id="prompt"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder={tool === 'general' ? "Ex: Escreva um post de blog sobre as 5 principais tendências..." : "Ex: Cole aqui o corpo do seu artigo ou descreva o tópico principal..."}
                        rows={8}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-slate-100 focus:ring-2 focus:ring-primary-500"
                    />
                </div>

                <button
                    onClick={handleGenerate}
                    disabled={isLoading}
                    className="w-full bg-primary-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-primary-700 transition-colors flex items-center justify-center gap-2 disabled:bg-slate-500 disabled:cursor-not-allowed"
                >
                    {isLoading ? 'Gerando...' : 'Gerar'}
                    <Zap size={18} />
                </button>
            </div>
            
            <div className="flex flex-col">
                <div className="flex justify-between items-center mb-2">
                    <h2 className="text-2xl font-bold text-white">Resultado</h2>
                    {(result || headlineResults.length > 0) && (
                        <button onClick={handleCopy} className="text-slate-400 hover:text-white flex items-center gap-1 text-sm"><Clipboard size={14}/> Copiar</button>
                    )}
                </div>
                <div className="bg-slate-800 rounded-lg p-4 flex-grow relative min-h-[300px] overflow-y-auto">
                    {isLoading && <div className="absolute inset-0 bg-slate-800/50 flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div></div>}
                    {error && <p className="text-red-400">{error}</p>}
                    
                    {tool === 'general' && result && <div className="prose prose-invert max-w-none text-slate-200" dangerouslySetInnerHTML={{ __html: marked(result) }} />}

                    {tool === 'headlines' && headlineResults.length > 0 && (
                        <div className="space-y-4">
                            {headlineResults.map((item, index) => (
                                <div key={index} className="bg-slate-900 p-3 rounded-md">
                                    <h3 className="font-bold text-primary-300 text-lg">{item.headline}</h3>
                                    <p className="text-slate-400 text-sm">{item.analysis}</p>
                                </div>
                            ))}
                        </div>
                    )}
                    
                    {!isLoading && !result && headlineResults.length === 0 && <div className="flex flex-col items-center justify-center h-full text-slate-500"><Sparkles size={48} className="mb-2"/><p>O conteúdo gerado aparecerá aqui.</p></div>}
                
                    {(webSources.length > 0 || mapSources.length > 0) && (
                        <div className="mt-6 border-t border-slate-700 pt-4">
                            <h3 className="text-lg font-semibold text-slate-300 mb-2">Fontes:</h3>
                            {webSources.length > 0 && (
                                <ul className="list-disc list-inside space-y-1 mb-3">
                                    {webSources.map((source, index) => (
                                        <li key={`web-${index}`}>
                                            <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-primary-400 hover:underline">{source.title}</a>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {mapSources.length > 0 && (
                                 <ul className="list-disc list-inside space-y-1">
                                    {mapSources.map((source, index) => (
                                        <li key={`map-${index}`}>
                                            <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-primary-400 hover:underline">{source.title}</a>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TextGenerator;