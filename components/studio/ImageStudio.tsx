import React, { useState } from 'react';
import { generateImage, editImage, analyzeImage } from '../../services/geminiService';
import { Crop as AspectRatioIcon, Download, Upload, Wand2, Eye } from 'lucide-react';
import { AspectRatio } from '../../types';
import { fileToBase64 } from '../../utils/fileUtils';

const aspectRatios: AspectRatio[] = ["1:1", "16:9", "9:16", "4:3", "3:4"];

const ImageStudio: React.FC = () => {
    const [mode, setMode] = useState<'generate' | 'edit' | 'analyze'>('generate');
    const [prompt, setPrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [originalImage, setOriginalImage] = useState<string | null>(null);
    const [originalMimeType, setOriginalMimeType] = useState<string>('');
    const [analysisResult, setAnalysisResult] = useState<string>('');
    const [editPrompt, setEditPrompt] = useState('');

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            try {
                const base64 = await fileToBase64(file);
                setOriginalImage(base64);
                setOriginalMimeType(file.type);
                setGeneratedImage(null);
                setAnalysisResult('');
            } catch (err) {
                setError('Falha ao ler o arquivo.');
            }
        }
    };

    const handleGenerate = async () => {
        if (!prompt) return;
        setIsLoading(true);
        setError('');
        setGeneratedImage(null);
        try {
            const b64Image = await generateImage(prompt, aspectRatio);
            setGeneratedImage(`data:image/jpeg;base64,${b64Image}`);
        } catch (e) {
            console.error(e);
            setError('Falha ao gerar a imagem.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleEdit = async () => {
        if (!editPrompt || !originalImage) return;
        setIsLoading(true);
        setError('');
        setGeneratedImage(null);
        try {
            const b64Image = await editImage(editPrompt, originalImage, originalMimeType);
            setGeneratedImage(`data:image/png;base64,${b64Image}`);
        } catch (e) {
            console.error(e);
            setError('Falha ao editar a imagem.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleAnalyze = async () => {
        if (!originalImage) return;
        setIsLoading(true);
        setError('');
        setAnalysisResult('');
        try {
            const result = await analyzeImage(originalImage, originalMimeType, prompt || 'Descreva esta imagem em detalhes.');
            setAnalysisResult(result);
        } catch (e) {
            console.error(e);
            setError('Falha ao analisar a imagem.');
        } finally {
            setIsLoading(false);
        }
    };

    const commonControls = (
        <>
        {(mode === 'edit' || mode === 'analyze') && (
            <div className="bg-slate-800 p-4 rounded-lg">
                <label className="block text-slate-300 mb-2">Sua Imagem</label>
                <input type="file" accept="image/*" onChange={handleFileChange} className="w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"/>
            </div>
        )}
        </>
    )

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="flex flex-col gap-4">
                <div className="flex bg-slate-800 rounded-lg p-1">
                    <button onClick={() => setMode('generate')} className={`flex-1 p-2 rounded-md transition-colors ${mode === 'generate' ? 'bg-primary-600' : 'hover:bg-slate-700'}`}>Gerar</button>
                    <button onClick={() => setMode('edit')} className={`flex-1 p-2 rounded-md transition-colors ${mode === 'edit' ? 'bg-primary-600' : 'hover:bg-slate-700'}`}>Editar</button>
                    <button onClick={() => setMode('analyze')} className={`flex-1 p-2 rounded-md transition-colors ${mode === 'analyze' ? 'bg-primary-600' : 'hover:bg-slate-700'}`}>Analisar</button>
                </div>

                {mode === 'generate' && (
                    <>
                        <div className="bg-slate-800 p-4 rounded-lg">
                            <label className="block text-slate-300 mb-2">Comando</label>
                            <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Ex: Um robô segurando um skate vermelho." rows={3} className="w-full bg-slate-900 border border-slate-700 rounded-md p-2" />
                        </div>
                        <div className="bg-slate-800 p-4 rounded-lg">
                            <label className="block text-slate-300 mb-2">Proporção</label>
                            <div className="grid grid-cols-5 gap-2">
                                {aspectRatios.map(ar => (
                                    <button key={ar} onClick={() => setAspectRatio(ar)} className={`p-2 rounded border-2 ${aspectRatio === ar ? 'border-primary-500 bg-primary-500/10' : 'border-slate-600'}`}>
                                        <AspectRatioIcon className="mx-auto" />
                                        <span className="text-xs">{ar}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                        <button onClick={handleGenerate} disabled={isLoading || !prompt} className="w-full bg-primary-600 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 disabled:bg-slate-500">
                           <Wand2 /> {isLoading ? 'Gerando...' : 'Gerar Imagem'}
                        </button>
                    </>
                )}
                
                {mode === 'edit' && (
                    <>
                        {commonControls}
                        <div className="bg-slate-800 p-4 rounded-lg">
                            <label className="block text-slate-300 mb-2">Comando de Edição</label>
                            <textarea value={editPrompt} onChange={(e) => setEditPrompt(e.target.value)} placeholder="Ex: Adicione um filtro retrô" rows={3} className="w-full bg-slate-900 border border-slate-700 rounded-md p-2" />
                        </div>
                        <button onClick={handleEdit} disabled={isLoading || !originalImage || !editPrompt} className="w-full bg-primary-600 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 disabled:bg-slate-500">
                           <Wand2 /> {isLoading ? 'Editando...' : 'Editar Imagem'}
                        </button>
                    </>
                )}

                {mode === 'analyze' && (
                    <>
                        {commonControls}
                        <div className="bg-slate-800 p-4 rounded-lg">
                            <label className="block text-slate-300 mb-2">Pergunta (Opcional)</label>
                            <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Descreva esta imagem em detalhes." rows={3} className="w-full bg-slate-900 border border-slate-700 rounded-md p-2" />
                        </div>
                        <button onClick={handleAnalyze} disabled={isLoading || !originalImage} className="w-full bg-primary-600 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 disabled:bg-slate-500">
                           <Eye /> {isLoading ? 'Analisando...' : 'Analisar Imagem'}
                        </button>
                    </>
                )}

            </div>
            
            <div className="bg-slate-800 rounded-lg p-4 flex flex-col items-center justify-center aspect-square relative">
                {isLoading && <div className="absolute inset-0 bg-slate-800/50 flex items-center justify-center"><div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div></div>}
                {error && <p className="text-red-400">{error}</p>}
                
                {(mode === 'edit' || mode === 'analyze') && originalImage && !generatedImage && (
                    <img src={`data:${originalMimeType};base64,${originalImage}`} alt="Original" className="max-w-full max-h-full rounded-md object-contain" />
                )}

                {generatedImage && (
                    <>
                        <img src={generatedImage} alt="Generated" className="max-w-full max-h-full rounded-md object-contain" />
                        <a href={generatedImage} download="contentos-image.jpg" className="absolute bottom-4 right-4 bg-slate-900/50 p-2 rounded-full hover:bg-slate-900">
                            <Download />
                        </a>
                    </>
                )}

                {analysisResult && (
                     <div className="absolute inset-0 bg-slate-800/90 p-4 overflow-y-auto text-slate-200">
                        <h3 className="font-bold mb-2">Análise da Imagem:</h3>
                        <p>{analysisResult}</p>
                    </div>
                )}

                {!isLoading && !generatedImage && (!originalImage || mode === 'generate') && !analysisResult && (
                    <div className="text-center text-slate-500">
                        {mode === 'generate' && <><Wand2 size={48} className="mx-auto mb-2" /><p>A imagem gerada aparecerá aqui.</p></>}
                        {(mode === 'edit' || mode === 'analyze') && <><Upload size={48} className="mx-auto mb-2" /><p>Faça o upload de uma imagem para começar.</p></>}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ImageStudio;