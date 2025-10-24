import React, { useState, useRef, useEffect, useCallback } from 'react';
import { generateVideoFromText, generateVideoFromImage, analyzeVideo, generateVideoFromReferenceImages, extendVideo } from '../../services/geminiService';
import { VideoAspectRatio, VideoGenerateMode, VideoPayload } from '../../types';
import { fileToBase64 } from '../../utils/fileUtils';
import { Camera, Clapperboard, Download, Film, Upload, VideoIcon, PlusCircle, Trash2 } from 'lucide-react';
import { VEO_LOADING_MESSAGES } from '../../constants';

const videoAspectRatios: VideoAspectRatio[] = ["16:9", "9:16"];

interface ReferenceImage {
    file: File;
    base64: string;
    mimeType: string;
}

const VideoStudio: React.FC = () => {
    const [mode, setMode] = useState<'generate' | 'analyze'>('generate');
    const [generateMode, setGenerateMode] = useState<VideoGenerateMode>('text');
    const [prompt, setPrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState<VideoAspectRatio>('16:9');
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState(VEO_LOADING_MESSAGES[0]);
    const [error, setError] = useState('');
    const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
    const [sourceImage, setSourceImage] = useState<string | null>(null);
    const [sourceImageMimeType, setSourceImageMimeType] = useState<string>('');
    const [referenceImages, setReferenceImages] = useState<ReferenceImage[]>([]);
    const [lastGeneratedVideo, setLastGeneratedVideo] = useState<VideoPayload | null>(null);
    const [extendPrompt, setExtendPrompt] = useState('');
    const [sourceVideo, setSourceVideo] = useState<File | null>(null);
    const [analysisResult, setAnalysisResult] = useState('');

    const loadingIntervalRef = useRef<number | null>(null);
    
    const [apiKeyReady, setApiKeyReady] = useState(false);
    const checkApiKey = useCallback(async () => {
        if (window.aistudio) {
            const hasKey = await window.aistudio.hasSelectedApiKey();
            setApiKeyReady(hasKey);
        }
    }, []);

    useEffect(() => {
        checkApiKey();
    }, [checkApiKey]);
    
    const selectApiKey = async () => {
        if (window.aistudio) {
            await window.aistudio.openSelectKey();
            setApiKeyReady(true);
        }
    };

    useEffect(() => {
        if (isLoading) {
            loadingIntervalRef.current = window.setInterval(() => {
                setLoadingMessage(prev => {
                    const currentIndex = VEO_LOADING_MESSAGES.indexOf(prev);
                    const nextIndex = (currentIndex + 1) % VEO_LOADING_MESSAGES.length;
                    return VEO_LOADING_MESSAGES[nextIndex];
                });
            }, 3000);
        } else {
            if (loadingIntervalRef.current) clearInterval(loadingIntervalRef.current);
        }
        return () => {
            if (loadingIntervalRef.current) clearInterval(loadingIntervalRef.current);
        };
    }, [isLoading]);
    
    const resetGenerationState = () => {
        setError('');
        setGeneratedVideoUrl(null);
        setLastGeneratedVideo(null);
        setExtendPrompt('');
    }

    const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            try {
                const base64 = await fileToBase64(file);
                setSourceImage(base64);
                setSourceImageMimeType(file.type);
            } catch (err) { setError('Falha ao ler o arquivo de imagem.'); }
        }
    };

    const handleReferenceImagesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            const newImages: ReferenceImage[] = [];
            const filesArray = Array.from(files).slice(0, 3 - referenceImages.length);
            for(const file of filesArray) {
                try {
                    // FIX: Cast file to File type to resolve type inference issues.
                    const typedFile = file as File;
                    const base64 = await fileToBase64(typedFile);
                    newImages.push({ file: typedFile, base64, mimeType: typedFile.type });
                } catch (err) { 
                    setError('Falha ao processar uma das imagens.');
                }
            }
            setReferenceImages(prev => [...prev, ...newImages]);
        }
    };

    const removeReferenceImage = (index: number) => {
        setReferenceImages(prev => prev.filter((_, i) => i !== index));
    };

    const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) setSourceVideo(file);
    };

    const handleApiError = (e: any) => {
        if (e.message.includes("Requested entity was not found.")) {
            setError("Chave de API inválida. Por favor, selecione uma chave de API válida.");
            setApiKeyReady(false);
        } else {
            setError('Falha na operação de vídeo.');
        }
        console.error(e);
    };

    const handleGenerate = async () => {
        await checkApiKey();
        if(!apiKeyReady) {
            selectApiKey();
            return;
        }

        if ( (generateMode === 'text' && !prompt) || 
             (generateMode === 'image' && !sourceImage) ||
             (generateMode === 'references' && referenceImages.length === 0) ) return;

        setIsLoading(true);
        resetGenerationState();
        try {
            let result;
            if (generateMode === 'image' && sourceImage) {
                result = await generateVideoFromImage(prompt, sourceImage, sourceImageMimeType, aspectRatio);
            } else if (generateMode === 'references' && referenceImages.length > 0) {
                const imagesPayload = referenceImages.map(img => ({ imageBytes: img.base64, mimeType: img.mimeType }));
                result = await generateVideoFromReferenceImages(prompt, imagesPayload);
            } else {
                result = await generateVideoFromText(prompt, aspectRatio);
            }
            setGeneratedVideoUrl(result.videoUrl);
            setLastGeneratedVideo(result.videoPayload);
        } catch (e: any) {
            handleApiError(e);
        } finally {
            setIsLoading(false);
        }
    };

    const handleExtend = async () => {
        if (!extendPrompt || !lastGeneratedVideo) return;
        setIsLoading(true);
        setError('');
        try {
            const result = await extendVideo(extendPrompt, lastGeneratedVideo);
            setGeneratedVideoUrl(result.videoUrl);
            setLastGeneratedVideo(result.videoPayload);
            setExtendPrompt('');
        } catch (e: any) {
            handleApiError(e);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAnalyze = async () => {
        if (!sourceVideo) return;
        setIsLoading(true);
        setError('');
        setAnalysisResult('');
        try {
            const result = await analyzeVideo(sourceVideo, prompt || "Descreva os principais momentos deste vídeo.");
            setAnalysisResult(result);
        } catch (e) {
            console.error(e);
            setError('Falha ao analisar o vídeo.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
                <div className="flex bg-slate-800 rounded-lg p-1 mb-4">
                    <button onClick={() => setMode('generate')} className={`flex-1 p-2 rounded-md ${mode === 'generate' ? 'bg-primary-600' : 'hover:bg-slate-700'}`}>Gerar Vídeo</button>
                    <button onClick={() => setMode('analyze')} className={`flex-1 p-2 rounded-md ${mode === 'analyze' ? 'bg-primary-600' : 'hover:bg-slate-700'}`}>Analisar Vídeo</button>
                </div>

                {mode === 'generate' && (
                    <div className="space-y-4">
                         {!apiKeyReady && (
                            <div className="bg-amber-500/10 border border-amber-500 text-amber-300 p-4 rounded-lg flex items-center justify-between">
                                <div>
                                    <p className="font-bold">Ação Necessária</p>
                                    <p className="text-sm">Por favor, selecione uma chave de API para usar os modelos de vídeo Veo.</p>
                                    <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-sm underline hover:text-amber-100">Informações de faturamento</a>
                                </div>
                                <button onClick={selectApiKey} className="bg-amber-500 text-slate-900 font-bold py-2 px-4 rounded-lg">Selecionar Chave</button>
                            </div>
                        )}
                        <div className="flex bg-slate-800 rounded-lg p-1">
                            <button onClick={() => setGenerateMode('text')} className={`flex-1 p-2 rounded-md ${generateMode === 'text' ? 'bg-slate-700' : 'hover:bg-slate-600'}`}>Texto</button>
                            <button onClick={() => setGenerateMode('image')} className={`flex-1 p-2 rounded-md ${generateMode === 'image' ? 'bg-slate-700' : 'hover:bg-slate-600'}`}>Imagem</button>
                            <button onClick={() => setGenerateMode('references')} className={`flex-1 p-2 rounded-md ${generateMode === 'references' ? 'bg-slate-700' : 'hover:bg-slate-600'}`}>Referências</button>
                        </div>

                        {generateMode === 'image' && (
                             <div className="bg-slate-800 p-4 rounded-lg">
                                <label className="block text-slate-300 mb-2">Imagem Inicial</label>
                                <input type="file" accept="image/*" onChange={handleImageFileChange} className="w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"/>
                             </div>
                        )}

                        {generateMode === 'references' && (
                            <div className="bg-slate-800 p-4 rounded-lg space-y-3">
                                <label className="block text-slate-300">Imagens de Referência (até 3)</label>
                                <p className="text-sm text-slate-400">Use para guiar o estilo, personagem ou ambiente. Requer prompt. (Modelo: veo-3.1-generate-preview, 16:9, 720p)</p>
                                <div className="grid grid-cols-3 gap-2">
                                    {referenceImages.map((img, index) => (
                                        <div key={index} className="relative">
                                            <img src={`data:${img.mimeType};base64,${img.base64}`} className="w-full h-24 object-cover rounded"/>
                                            <button onClick={() => removeReferenceImage(index)} className="absolute top-1 right-1 bg-black/50 p-0.5 rounded-full text-white"><Trash2 size={14}/></button>
                                        </div>
                                    ))}
                                </div>
                                {referenceImages.length < 3 && (
                                    <input type="file" accept="image/*" multiple onChange={handleReferenceImagesChange} className="w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"/>
                                )}
                            </div>
                        )}

                        <div className="bg-slate-800 p-4 rounded-lg">
                            <label className="block text-slate-300 mb-2">Comando</label>
                            <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Um holograma de néon de um gato dirigindo em alta velocidade" rows={3} className="w-full bg-slate-900 border border-slate-700 rounded-md p-2" />
                        </div>
                        
                        {generateMode !== 'references' && (
                             <div className="bg-slate-800 p-4 rounded-lg">
                                <label className="block text-slate-300 mb-2">Proporção</label>
                                <div className="flex gap-2">
                                    {videoAspectRatios.map(ar => (
                                        <button key={ar} onClick={() => setAspectRatio(ar)} className={`p-2 rounded border-2 flex-1 ${aspectRatio === ar ? 'border-primary-500 bg-primary-500/10' : 'border-slate-600'}`}>
                                            <Clapperboard className="mx-auto" />
                                            <span className="text-xs">{ar}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                       
                        <button onClick={handleGenerate} disabled={isLoading} className="w-full bg-primary-600 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 disabled:bg-slate-500">
                           <Camera /> {isLoading ? 'Gerando...' : 'Gerar Vídeo'}
                        </button>
                    </div>
                )}
                {mode === 'analyze' && (
                    <div className="space-y-4">
                        <div className="bg-slate-800 p-4 rounded-lg">
                            <label className="block text-slate-300 mb-2">Seu Vídeo</label>
                            <input type="file" accept="video/*" onChange={handleVideoFileChange} className="w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"/>
                        </div>
                        <div className="bg-slate-800 p-4 rounded-lg">
                            <label className="block text-slate-300 mb-2">Pergunta (Opcional)</label>
                            <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Descreva os principais momentos deste vídeo." rows={3} className="w-full bg-slate-900 border border-slate-700 rounded-md p-2" />
                        </div>
                        <button onClick={handleAnalyze} disabled={isLoading || !sourceVideo} className="w-full bg-primary-600 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 disabled:bg-slate-500">
                           <Film /> {isLoading ? 'Analisando...' : 'Analisar Vídeo'}
                        </button>
                         {analysisResult && (
                            <div className="bg-slate-800 p-4 rounded-lg mt-4">
                                <h3 className="font-bold mb-2 text-white">Análise do Vídeo:</h3>
                                <p className="text-slate-300 whitespace-pre-wrap">{analysisResult}</p>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className="bg-slate-800 rounded-lg p-4 flex flex-col items-center justify-center aspect-video relative">
                {isLoading && (
                    <div className="absolute inset-0 bg-slate-800/80 flex flex-col items-center justify-center text-center z-10">
                        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                        <p className="mt-4 text-lg font-semibold">{loadingMessage}</p>
                        <p className="text-sm text-slate-400">A geração de vídeo pode levar alguns minutos.</p>
                    </div>
                )}
                {error && <p className="absolute top-4 left-4 right-4 bg-red-900/80 p-2 rounded text-red-200 z-20">{error}</p>}
                
                {generatedVideoUrl && (
                    <div className="w-full h-full flex flex-col gap-4">
                        <div className="flex-grow relative">
                            <video key={generatedVideoUrl} controls autoPlay loop className="w-full h-full object-contain rounded-md" >
                                <source src={generatedVideoUrl} type="video/mp4" />
                            </video>
                             <a href={generatedVideoUrl} download="contentos-video.mp4" className="absolute bottom-2 right-2 bg-slate-900/50 p-2 rounded-full hover:bg-slate-900 text-white">
                                <Download />
                            </a>
                        </div>
                        {lastGeneratedVideo && (
                            <div className="flex-shrink-0 bg-slate-900/50 p-2 rounded-lg flex gap-2 items-center">
                                <input 
                                    type="text" 
                                    value={extendPrompt}
                                    onChange={e => setExtendPrompt(e.target.value)}
                                    placeholder="Comando para continuar a cena..."
                                    className="flex-grow bg-slate-800 border border-slate-700 rounded-md p-2 text-sm"
                                />
                                <button onClick={handleExtend} disabled={isLoading || !extendPrompt} className="bg-primary-600 text-white font-bold py-2 px-3 rounded-md flex items-center gap-1 text-sm disabled:bg-slate-500">
                                    <PlusCircle size={16}/> Estender
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {!isLoading && !generatedVideoUrl && (!sourceVideo || mode === 'generate') && (
                    <div className="text-center text-slate-500">
                        {mode === 'generate' ? <><VideoIcon size={48} className="mx-auto mb-2" /><p>O vídeo gerado aparecerá aqui.</p></> : <><Upload size={48} className="mx-auto mb-2" /><p>Faça upload de um vídeo para analisar.</p></>}
                    </div>
                )}
                {mode === 'analyze' && sourceVideo && !isLoading && !analysisResult && (
                     <video src={URL.createObjectURL(sourceVideo)} controls className="max-w-full max-h-full rounded-md" />
                )}
            </div>
        </div>
    );
};

export default VideoStudio;