import React, { useState, useRef, useCallback } from 'react';
import { Mic, Square, Play, Pause, FileText, Speaker, Users } from 'lucide-react';
import { transcribeAudio, generateSpeech, generateMultiSpeakerSpeech } from '../../services/geminiService';
// FIX: Imported `decode` and updated `decodeAudioData` call to align with guideline-compliant implementation.
import { decode, decodeAudioData } from '../../utils/audioUtils';

type TtsMode = 'single' | 'multi';

const AudioStudio: React.FC = () => {
    const [mode, setMode] = useState<'transcribe' | 'tts'>('transcribe');
    const [isRecording, setIsRecording] = useState(false);
    const [transcription, setTranscription] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);

    const [ttsText, setTtsText] = useState('');
    const [ttsMode, setTtsMode] = useState<TtsMode>('single');
    const [isPlaying, setIsPlaying] = useState(false);
    const audioContextRef = useRef<AudioContext | null>(null);
    const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);


    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            mediaRecorderRef.current.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };
            mediaRecorderRef.current.onstop = handleTranscription;
            audioChunksRef.current = [];
            mediaRecorderRef.current.start();
            setIsRecording(true);
            setTranscription('');
            setError('');
        } catch (err) {
            console.error("Error accessing microphone:", err);
            setError("Não foi possível acessar o microfone. Verifique as permissões.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            setIsLoading(true); // Show loading while transcribing
        }
    };
    
    const handleTranscription = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        try {
            const result = await transcribeAudio(audioBlob);
            setTranscription(result);
        } catch (err) {
            console.error(err);
            setError('Falha ao transcrever o áudio.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handlePlayPauseTTS = async () => {
        if (isPlaying) {
            if (audioSourceRef.current) {
                audioSourceRef.current.stop();
            }
            setIsPlaying(false);
            return;
        }

        if (!ttsText) return;
        setIsLoading(true);
        setError('');
        try {
            let audioBase64;
            if (ttsMode === 'single') {
                 audioBase64 = await generateSpeech(ttsText);
            } else {
                 audioBase64 = await generateMultiSpeakerSpeech(ttsText);
            }
            
            
            if (!audioContextRef.current) {
                audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
            }
            // FIX: Corrected call to decodeAudioData to match updated signature in audioUtils, which expects a Uint8Array.
            const audioBuffer = await decodeAudioData(decode(audioBase64), audioContextRef.current, 24000, 1);
            
            const source = audioContextRef.current.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioContextRef.current.destination);
            source.onended = () => {
                setIsPlaying(false);
                audioSourceRef.current = null;
            };
            source.start(0);
            audioSourceRef.current = source;
            setIsPlaying(true);
        } catch (err) {
            console.error(err);
            setError("Falha ao gerar ou reproduzir o áudio.");
        } finally {
            setIsLoading(false);
        }
    };


    return (
        <div>
            <div className="flex bg-slate-800 rounded-lg p-1 mb-6 max-w-sm mx-auto">
                <button onClick={() => setMode('transcribe')} className={`flex-1 p-2 rounded-md transition-colors flex items-center justify-center gap-2 ${mode === 'transcribe' ? 'bg-primary-600' : 'hover:bg-slate-700'}`}><FileText size={18}/> Transcrição</button>
                <button onClick={() => setMode('tts')} className={`flex-1 p-2 rounded-md transition-colors flex items-center justify-center gap-2 ${mode === 'tts' ? 'bg-primary-600' : 'hover:bg-slate-700'}`}><Speaker size={18}/> Texto para Fala (TTS)</button>
            </div>

            {mode === 'transcribe' && (
                <div className="max-w-2xl mx-auto text-center">
                    <h2 className="text-2xl font-bold mb-4">Transcrição de Áudio</h2>
                    <p className="text-slate-400 mb-6">Grave sua voz e a IA irá transcrevê-la em texto.</p>
                    <button
                        onClick={isRecording ? stopRecording : startRecording}
                        className={`mx-auto w-24 h-24 rounded-full flex items-center justify-center text-white transition-all duration-300 ${isRecording ? 'bg-red-600 animate-pulse' : 'bg-primary-600 hover:bg-primary-700'}`}
                    >
                        {isRecording ? <Square size={40} /> : <Mic size={40} />}
                    </button>
                    <p className="mt-4 text-lg font-semibold">{isRecording ? "Gravando..." : "Clique para gravar"}</p>

                    <div className="mt-8 text-left bg-slate-800 p-4 rounded-lg min-h-[150px]">
                        <h3 className="font-bold text-white mb-2">Transcrição:</h3>
                        {isLoading && <p className="text-slate-400">Processando áudio...</p>}
                        {error && <p className="text-red-400">{error}</p>}
                        <p className="text-slate-200 whitespace-pre-wrap">{transcription}</p>
                    </div>
                </div>
            )}
            
            {mode === 'tts' && (
                <div className="max-w-2xl mx-auto">
                    <h2 className="text-2xl font-bold mb-4 text-center">Texto para Fala (TTS)</h2>
                    <p className="text-slate-400 mb-6 text-center">Digite um texto e ouça a IA narrando com uma voz natural.</p>
                    
                    <div className="flex bg-slate-800 rounded-lg p-1 mb-4 max-w-xs mx-auto">
                        <button onClick={() => setTtsMode('single')} className={`flex-1 p-2 rounded-md transition-colors flex items-center justify-center gap-2 ${ttsMode === 'single' ? 'bg-slate-700' : 'hover:bg-slate-600'}`}><Speaker size={18}/> Locutor Único</button>
                        <button onClick={() => setTtsMode('multi')} className={`flex-1 p-2 rounded-md transition-colors flex items-center justify-center gap-2 ${ttsMode === 'multi' ? 'bg-slate-700' : 'hover:bg-slate-600'}`}><Users size={18}/> Diálogo</button>
                    </div>

                    <textarea
                        value={ttsText}
                        onChange={(e) => setTtsText(e.target.value)}
                        placeholder={ttsMode === 'single' ? "Digite o texto aqui..." : "Formato: \nJoe: Olá, como vai?\nJane: Estou bem, e você?"}
                        rows={6}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-slate-100 focus:ring-2 focus:ring-primary-500"
                    />
                    <button
                        onClick={handlePlayPauseTTS}
                        disabled={isLoading || !ttsText}
                        className="mt-4 w-full bg-primary-600 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 disabled:bg-slate-500"
                    >
                        {isLoading ? 'Gerando...' : (isPlaying ? <><Pause/> Pausar</> : <><Play/> Reproduzir</>)}
                    </button>
                    {error && <p className="text-red-400 mt-4 text-center">{error}</p>}
                </div>
            )}
        </div>
    );
};

export default AudioStudio;