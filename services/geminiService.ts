import { GoogleGenAI, Type, LiveServerMessage, RealtimeInput, Modality, Tool, FunctionDeclaration, RealtimeToolResponse, VideoGenerationReferenceImage, VideoGenerationReferenceType } from '@google/genai';
import { AspectRatio, CampaignPlan, VideoAspectRatio, HeadlineVariation, WebSource, MapSource, VideoPayload } from '../types';
import { fileToGenerativePart } from '../utils/fileUtils';

const API_KEY = process.env.API_KEY;

const getAI = () => new GoogleGenAI({ apiKey: API_KEY });


// === Helper Functions ===
const getCurrentLocation = (): Promise<{ latitude: number, longitude: number }> => {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error("Geolocalização não é suportada por este navegador."));
        } else {
            navigator.geolocation.getCurrentPosition(
                (position) => resolve({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                }),
                (error) => reject(error)
            );
        }
    });
};


// === Text Generation ===
export const generateGroundedText = async (prompt: string, modelType: 'flash' | 'pro', useSearch: boolean, useMaps: boolean) => {
    const ai = getAI();
    const model = modelType === 'pro' ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
    
    const tools: Tool[] = [];
    if(useSearch) tools.push({ googleSearch: {} });
    if(useMaps) tools.push({ googleMaps: {} });

    let toolConfig: any = {};
    if (useMaps) {
        try {
            const location = await getCurrentLocation();
            toolConfig = {
                retrievalConfig: { latLng: location }
            };
        } catch (e) {
            console.warn("Não foi possível obter a localização. A busca por mapas pode ser menos precisa.");
        }
    }
    
    const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
            tools: tools.length > 0 ? tools : undefined,
            toolConfig: Object.keys(toolConfig).length > 0 ? toolConfig : undefined,
        },
    });

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    const webSources: WebSource[] = groundingChunks
        .filter((chunk: any) => chunk.web && chunk.web.uri)
        .map((chunk: any) => ({
            title: chunk.web.title,
            uri: chunk.web.uri,
        }));
    
    const mapSources: MapSource[] = groundingChunks
        .filter((chunk: any) => chunk.maps && chunk.maps.uri)
        .map((chunk: any) => ({
            title: chunk.maps.title,
            uri: chunk.maps.uri,
            placeId: chunk.maps.placeId
        }));
        
    return { text: response.text, webSources, mapSources };
};

export const generateHeadlineVariations = async (topic: string): Promise<HeadlineVariation[]> => {
    const ai = getAI();
    const prompt = `Para o seguinte tópico ou conteúdo de artigo, gere 5 variações de títulos criativos e otimizados para cliques. Para cada título, forneça uma breve análise sobre sua eficácia.

Tópico/Conteúdo: "${topic}"

Responda APENAS com o objeto JSON.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        headline: { type: Type.STRING },
                        analysis: { type: Type.STRING }
                    },
                    required: ["headline", "analysis"]
                }
            }
        }
    });

    return JSON.parse(response.text);
}


export const generateCampaignPlan = async (goal: string): Promise<CampaignPlan> => {
    const ai = getAI();
    const brandBrainData = localStorage.getItem('contentos_brand_brain') || '{}';
    const prompt = `
        Com base no seguinte "Cérebro da Marca":
        ${brandBrainData}

        E com o seguinte objetivo de negócio: "${goal}"

        Crie um plano de campanha de marketing detalhado. O plano deve ser estruturado e criativo,
        com pilares de conteúdo e sugestões específicas para cada canal.
        Responda APENAS com o objeto JSON.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
            thinkingConfig: { thinkingBudget: 32768 },
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    campaignTitle: { type: Type.STRING },
                    targetAudience: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    contentPlan: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                pillar: { type: Type.STRING },
                                description: { type: Type.STRING },
                                channels: {
                                    type: Type.ARRAY,
                                    items: {
                                        type: Type.OBJECT,
                                        properties: {
                                            channel: { type: Type.STRING },
                                            format: { type: Type.STRING },
                                            topic: { type: Type.STRING },
                                        },
                                        required: ["channel", "format", "topic"],
                                    },
                                },
                            },
                             required: ["pillar", "description", "channels"],
                        },
                    },
                },
                required: ["campaignTitle", "targetAudience", "duration", "contentPlan"],
            },
        },
    });

    return JSON.parse(response.text);
};


// === Chat ===
export const createChat = async () => {
    const ai = getAI();
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: 'Você é um chatbot especialista em marketing, integrado à plataforma ContentOS. Seja prestativo, criativo e forneça respostas práticas.',
        },
    });
};


// === Image Generation & Understanding ===
export const generateImage = async (prompt: string, aspectRatio: AspectRatio) => {
    const ai = getAI();
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio,
        },
    });
    return response.generatedImages[0].image.imageBytes;
};

export const editImage = async (prompt: string, imageBase64: string, mimeType: string) => {
    const ai = getAI();
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                { inlineData: { data: imageBase64, mimeType } },
                { text: prompt },
            ],
        },
        config: { responseModalities: [Modality.IMAGE] },
    });
    const part = response.candidates[0].content.parts.find(p => p.inlineData);
    return part!.inlineData!.data;
};

export const analyzeImage = async (imageBase64: string, mimeType: string, prompt: string) => {
    const ai = getAI();
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
            parts: [
                { text: prompt },
                { inlineData: { data: imageBase64, mimeType } }
            ]
        },
    });
    return response.text;
};


// === Video Generation & Understanding ===
const pollVideoOperation = async (operation: any) => {
    const ai = getAI();
    let currentOperation = operation;
     while (!currentOperation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        currentOperation = await ai.operations.getVideosOperation({ operation: currentOperation });
    }
    const videoPayload = currentOperation.response?.generatedVideos?.[0]?.video;
    if (!videoPayload || !videoPayload.uri) throw new Error("Video generation failed to produce a URI.");
    const response = await fetch(`${videoPayload.uri}&key=${API_KEY}`);
    const blob = await response.blob();
    return {
        videoUrl: URL.createObjectURL(blob),
        videoPayload: videoPayload
    };
}

export const generateVideoFromText = async (prompt: string, aspectRatio: VideoAspectRatio) => {
    const ai = getAI();
    const operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt,
        config: {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio,
        },
    });
    return pollVideoOperation(operation);
};

export const generateVideoFromImage = async (prompt: string, imageBase64: string, mimeType: string, aspectRatio: VideoAspectRatio) => {
    const ai = getAI();
    const operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt,
        image: { imageBytes: imageBase64, mimeType },
        config: {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio,
        },
    });
    return pollVideoOperation(operation);
};

export const generateVideoFromReferenceImages = async (prompt: string, referenceImages: { imageBytes: string, mimeType: string }[]) => {
    const ai = getAI();
    const referenceImagesPayload: VideoGenerationReferenceImage[] = referenceImages.map(img => ({
        image: { imageBytes: img.imageBytes, mimeType: img.mimeType },
        referenceType: VideoGenerationReferenceType.ASSET,
    }));

    const operation = await ai.models.generateVideos({
        model: 'veo-3.1-generate-preview',
        prompt,
        config: {
            numberOfVideos: 1,
            referenceImages: referenceImagesPayload,
            resolution: '720p',
            aspectRatio: '16:9',
        },
    });
    return pollVideoOperation(operation);
};

export const extendVideo = async (prompt: string, previousVideo: VideoPayload) => {
    const ai = getAI();
    const operation = await ai.models.generateVideos({
        model: 'veo-3.1-generate-preview',
        prompt,
        video: previousVideo,
        config: {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio: previousVideo.aspectRatio,
        },
    });
    return pollVideoOperation(operation);
};


export const analyzeVideo = async (videoFile: File, prompt: string) => {
    const ai = getAI();
    const videoPart = await fileToGenerativePart(videoFile);
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: {
            parts: [
                { text: prompt },
                videoPart
            ]
        },
    });
    return response.text;
};


// === Audio ===
export const transcribeAudio = async (audioBlob: Blob) => {
    const ai = getAI();
    const audioPart = await fileToGenerativePart(audioBlob);
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
            parts: [
                { text: "Transcreva este áudio em português:" },
                audioPart,
            ],
        },
    });
    return response.text;
};

export const generateSpeech = async (text: string) => {
    const ai = getAI();
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-preview-tts',
        contents: [{ parts: [{ text: `Say with a professional and clear Brazilian Portuguese voice: ${text}` }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } },
            },
        },
    });
    return response.candidates![0].content.parts[0].inlineData!.data;
};

export const generateMultiSpeakerSpeech = async (text: string) => {
    const ai = getAI();
    const prompt = `TTS the following conversation between Joe and Jane:
      ${text}`;
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                multiSpeakerVoiceConfig: {
                    speakerVoiceConfigs: [
                        { speaker: 'Joe', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
                        { speaker: 'Jane', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } }
                    ]
                }
            }
        }
    });
    return response.candidates![0].content.parts[0].inlineData!.data;
};


// === Live Assistant ===
interface LiveCallbacks {
    onOpen: () => void;
    onMessage: (message: LiveServerMessage) => void;
    onError: (event: ErrorEvent) => void;
    onClose: () => void;
}

const schedulePostFunctionDeclaration: FunctionDeclaration = {
  name: 'scheduleSocialMediaPost',
  parameters: {
    type: Type.OBJECT,
    description: 'Agenda um post para uma plataforma de rede social.',
    properties: {
      platform: {
        type: Type.STRING,
        description: 'A plataforma onde o post será publicado (ex: Instagram, Twitter, Facebook).',
      },
      contentText: {
        type: Type.STRING,
        description: 'O conteúdo de texto do post.',
      },
      scheduleTime: {
          type: Type.STRING,
          description: 'A data e hora para agendar o post no formato ISO 8601.'
      }
    },
    required: ['platform', 'contentText', 'scheduleTime'],
  },
};

export const startLiveSession = async (callbacks: LiveCallbacks) => {
    const ai = getAI();
    const session = await ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
            onopen: callbacks.onOpen,
            onmessage: callbacks.onMessage,
            onerror: callbacks.onError,
            onclose: callbacks.onClose,
        },
        config: {
            responseModalities: [Modality.AUDIO],
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            tools: [{functionDeclarations: [schedulePostFunctionDeclaration]}],
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
            },
            systemInstruction: 'Você é um assistente criativo para profissionais de marketing. Dê ideias curtas e inspiradoras. Use português do Brasil. Quando um usuário pedir para agendar um post, use a ferramenta scheduleSocialMediaPost.'
        }
    });

    return {
        send: (data: RealtimeInput) => session.sendRealtimeInput(data),
        sendToolResponse: (response: RealtimeToolResponse) => session.sendToolResponse(response),
        close: () => session.close(),
    };
};