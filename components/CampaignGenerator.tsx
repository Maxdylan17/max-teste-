
import React, { useState } from 'react';
import { Target, Zap } from 'lucide-react';
import { generateCampaignPlan } from '../services/geminiService';
import { CampaignPlan } from '../types';
import { marked } from 'marked';

const CampaignGenerator: React.FC = () => {
    const [goal, setGoal] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [campaignPlan, setCampaignPlan] = useState<CampaignPlan | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!goal.trim()) {
            setError("Por favor, insira um objetivo para a campanha.");
            return;
        }
        setIsLoading(true);
        setError(null);
        setCampaignPlan(null);

        try {
            const plan = await generateCampaignPlan(goal);
            setCampaignPlan(plan);
        } catch (err) {
            setError("Ocorreu um erro ao gerar a campanha. Tente novamente.");
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const renderMarkdown = (text: string) => {
        return { __html: marked(text, { sanitize: true }) };
    };

    return (
        <div className="max-w-5xl mx-auto">
            <div className="flex items-center gap-4 mb-6">
                <Target className="w-10 h-10 text-primary-400"/>
                <div>
                    <h1 className="text-3xl font-bold text-white">Gerador de Campanhas Estratégicas</h1>
                    <p className="text-slate-400">Insira seu objetivo de negócio e deixe a IA criar um plano de conteúdo completo.</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="mb-8">
                <div className="relative">
                    <input
                        type="text"
                        value={goal}
                        onChange={(e) => setGoal(e.target.value)}
                        placeholder="Ex: Lançar o produto X para o público Y em 30 dias"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-4 pr-32 text-slate-100 text-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition"
                        disabled={isLoading}
                    />
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-primary-600 text-white font-bold py-2 px-5 rounded-md hover:bg-primary-700 transition-colors flex items-center gap-2 disabled:bg-slate-500 disabled:cursor-not-allowed"
                    >
                        <Zap className="w-5 h-5"/>
                        Gerar Plano
                    </button>
                </div>
            </form>
            
            {isLoading && (
                <div className="text-center p-8">
                    <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-300 text-lg">A IA está pensando... Isso pode levar um momento.</p>
                </div>
            )}

            {error && <div className="bg-red-500/20 border border-red-500 text-red-300 p-4 rounded-lg">{error}</div>}

            {campaignPlan && (
                <div className="bg-slate-800/50 p-6 rounded-lg animate-fade-in">
                    <h2 className="text-2xl font-bold mb-1 text-primary-300">{campaignPlan.campaignTitle}</h2>
                    <p className="text-slate-400 mb-2"><strong>Público-Alvo:</strong> {campaignPlan.targetAudience}</p>
                    <p className="text-slate-400 mb-6"><strong>Duração:</strong> {campaignPlan.duration}</p>
                    
                    <div className="space-y-6">
                        {campaignPlan.contentPlan.map((pillar, pIndex) => (
                            <div key={pIndex} className="bg-slate-900 p-4 rounded-lg">
                                <h3 className="text-xl font-semibold text-white mb-2">{pillar.pillar}</h3>
                                <div className="text-slate-300 mb-4 prose prose-invert" dangerouslySetInnerHTML={renderMarkdown(pillar.description)}></div>
                                <div className="space-y-3">
                                    {pillar.channels.map((content, cIndex) => (
                                        <div key={cIndex} className="bg-slate-800 p-3 rounded-md">
                                            <p className="font-bold text-slate-100">{content.channel} <span className="text-sm font-normal bg-primary-500/20 text-primary-300 px-2 py-0.5 rounded-full ml-2">{content.format}</span></p>
                                            <p className="text-slate-400">{content.topic}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default CampaignGenerator;
