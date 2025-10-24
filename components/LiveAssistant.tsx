import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Bot, Mic, Phone, X, Zap } from 'lucide-react';
import { startLiveSession } from '../services/geminiService';
import { encode, decode, decodeAudioData } from '../utils/audioUtils';
import { LiveServerMessage, RealtimeToolResponse } from '@google/genai';
import { TranscriptionEntry } from '../types';

type LiveSession = Awaited<ReturnType<typeof startLiveSession>>;

const LiveAssistant: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [isConnected, setIsConnected] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [error, setError] = useState('');
    const [transcriptionLog, setTranscriptionLog] = useState<TranscriptionEntry[]>([]);
    
    const sessionRef = useRef<LiveSession | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const nextStartTimeRef = useRef(0);
    const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    
    const currentUserTranscription = useRef('');
    const currentModelTranscription = useRef('');

    const handleServerMessage = async (message: LiveServerMessage) => {
        const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
        if (base64Audio && outputAudioContextRef.current) {
            const ctx = outputAudioContextRef.current;
            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
            const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
            const source = ctx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(ctx.destination);
            source.addEventListener('ended', () => {
                audioSourcesRef.current.delete(source);
            });
            source.start(nextStartTimeRef.current);
            nextStartTimeRef.current += audioBuffer.duration;
            audioSourcesRef.current.add(source);
        }

        if (message.serverContent?.interrupted) {
            audioSourcesRef.current.forEach(source => source.stop());
            audioSourcesRef.current.clear();
            nextStartTimeRef.current = 0;
        }

        if (message.serverContent?.inputTranscription) {
            currentUserTranscription.current += message.serverContent.inputTranscription.text;
        }
        if (message.serverContent?.outputTranscription) {
            currentModelTranscription.current += message.serverContent.outputTranscription.text;
        }
        if (message.serverContent?.turnComplete) {
            setTranscriptionLog(prev => [...prev, {
                type: 'turn', 
                user: currentUserTranscription.current, 
                model: currentModelTranscription.current
            }]);
            currentUserTranscription.current = '';
            currentModelTranscription.current = '';
        }

        if (message.toolCall?.functionCalls) {
            for (const fc of message.toolCall.functionCalls) {
                setTranscriptionLog(prev => [...prev, {
                    type: 'action',
                    text: `Executando: ${fc.name}(${JSON.stringify(fc.args)})`,
                }]);

                // Simulate async tool execution
                setTimeout(() => {
                    const result = { result: "ok, post agendado com sucesso!" };
                    const toolResponse: RealtimeToolResponse = {
                        functionResponses: { id : fc.id, name: fc.name, response: result }
                    };
                    sessionRef.current?.sendToolResponse(toolResponse);
                    setTranscriptionLog(prev => prev.map(entry => 
                        entry.type === 'action' && entry.text.includes(fc.name) ? { ...entry, result: "Concluído!" } : entry
                    ));
                }, 1500);
            }
        }
    };

    const cleanup = useCallback(() => {
        sessionRef.current?.close();
        scriptProcessorRef.current?.disconnect();
        mediaStreamRef.current?.getTracks().forEach(track => track.stop());
        inputAudioContextRef.current?.close().catch(console.error);
        outputAudioContextRef.current?.close().catch(console.error);
        
        sessionRef.current = null;
        scriptProcessorRef.current = null;
        mediaStreamRef.current = null;

        setIsConnecting(false);
        setIsConnected(false);
        setIsListening(false);
        nextStartTimeRef.current = 0;
        audioSourcesRef.current.clear();
    }, []);

    const connect = async () => {
        if (isConnected || isConnecting) return;
        setIsConnecting(true);
        setError('');
        setTranscriptionLog([]);
        currentUserTranscription.current = '';
        currentModelTranscription.current = '';

        try {
            inputAudioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
            
            const session = await startLiveSession({
                onOpen: () => setIsConnected(true),
                onMessage: handleServerMessage,
                onError: (e: ErrorEvent) => {
                    console.error('Live session error:', e);
                    setError('Ocorreu um erro na conexão.');
                    cleanup();
                },
                onClose: () => cleanup()
            });
            sessionRef.current = session;
        } catch (err) {
            console.error(err);
            setError('Falha ao iniciar a sessão.');
            cleanup();
        } finally {
            setIsConnecting(false);
        }
    };

    const startListening = useCallback(async () => {
        if (!inputAudioContextRef.current) return;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;
            
            const source = inputAudioContextRef.current.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;

            scriptProcessor.onaudioprocess = (event) => {
                const inputData = event.inputBuffer.getChannelData(0);
                const l = inputData.length;
                const int16 = new Int16Array(l);
                for (let i = 0; i < l; i++) {
                    int16[i] = inputData[i] * 32768;
                }
                const base64 = encode(new Uint8Array(int16.buffer));
                sessionRef.current?.send({ media: { data: base64, mimeType: 'audio/pcm;rate=16000' } });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContextRef.current.destination);
            setIsListening(true);
        } catch (err) {
            setError("Não foi possível acessar o microfone.");
            cleanup();
        }
    }, [cleanup]);

    useEffect(() => {
        if(isConnected && !isListening) {
            startListening();
        }
    }, [isConnected, isListening, startListening]);

    const toggleAssistant = () => {
        if(isOpen) {
            cleanup();
            setIsOpen(false);
        } else {
            setIsOpen(true);
        }
    };
    
    useEffect(() => {
        if (isOpen && !isConnected && !isConnecting) {
            connect();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);


    return (
        <>
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-8 right-8 bg-primary-600 text-white w-16 h-16 rounded-full shadow-lg flex items-center justify-center hover:bg-primary-700 transition-transform hover:scale-110 z-50"
                aria-label="Abrir Assistente de Voz"
            >
                <Mic size={32} />
            </button>
            {isOpen && (
                 <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 flex items-center justify-center animate-fade-in">
                    <div className="w-full max-w-md bg-slate-800 rounded-2xl shadow-2xl p-6 relative">
                        <button onClick={toggleAssistant} className="absolute top-4 right-4 text-slate-400 hover:text-white">
                            <X size={24}/>
                        </button>
                        <div className="text-center">
                            <h2 className="text-2xl font-bold">Assistente Criativo</h2>
                            <p className="text-slate-400 mb-6">Fale suas ideias e receba sugestões em tempo real.</p>
                            
                            <div className="w-32 h-32 mx-auto rounded-full flex items-center justify-center transition-all" style={{background: isConnected ? 'radial-gradient(circle, rgba(59,130,246,0.5) 0%, rgba(30,58,138,0) 70%)' : 'transparent'}}>
                                 <div className={`w-24 h-24 rounded-full flex items-center justify-center text-white transition-colors ${isConnected ? 'bg-primary-600' : 'bg-slate-600'}`}>
                                    {isListening ? <Phone size={40} className="animate-pulse"/> : <Mic size={40}/>}
                                </div>
                            </div>
                            
                            <p className="mt-4 text-lg font-semibold h-7">
                                {isConnecting && 'Conectando...'}
                                {isConnected && !isListening && 'Iniciando microfone...'}
                                {isListening && 'Ouvindo...'}
                                {!isConnecting && !isConnected && 'Pronto para começar'}
                            </p>
                            {error && <p className="text-red-400 mt-2">{error}</p>}

                            <div className="mt-4 h-32 overflow-y-auto text-left text-sm p-2 bg-slate-900/50 rounded-lg space-y-2">
                                {transcriptionLog.length === 0 && <p className="text-slate-500 text-center pt-4">O histórico da conversa aparecerá aqui...</p>}
                                {transcriptionLog.map((t, i) => (
                                    <div key={i}>
                                        {t.type === 'turn' && (
                                            <>
                                                <p><strong className="text-primary-400">Você:</strong> {t.user}</p>
                                                <p><strong className="text-teal-400 flex items-center gap-1"><Bot size={14}/> AI:</strong> {t.model}</p>
                                            </>
                                        )}
                                        {t.type === 'action' && (
                                            <p className="text-amber-400 flex items-center gap-2">
                                                <Zap size={14}/> {t.text} {t.result && <span className="text-xs bg-green-500/20 text-green-300 px-1.5 py-0.5 rounded-full">{t.result}</span>}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default LiveAssistant;