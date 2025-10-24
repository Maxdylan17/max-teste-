import React, { useState } from 'react';
import { BrainCircuit, Save } from 'lucide-react';

const BrandBrain: React.FC = () => {
    const [brandInfo, setBrandInfo] = useState({
        styleGuide: '',
        toneOfVoice: '',
        personas: '',
        caseStudies: '',
        products: ''
    });
    const [isSaving, setIsSaving] = useState(false);
    const [hasSaved, setHasSaved] = useState(false);

    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setBrandInfo(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = () => {
        setIsSaving(true);
        // In a real app, this would be an API call.
        // We'll use localStorage to simulate persistence.
        setTimeout(() => {
            localStorage.setItem('contentos_brand_brain', JSON.stringify(brandInfo));
            setIsSaving(false);
            setHasSaved(true);
            setTimeout(() => setHasSaved(false), 3000);
        }, 1000);
    };
    
    // On mount, load from localStorage
    React.useEffect(() => {
        const savedBrain = localStorage.getItem('contentos_brand_brain');
        if (savedBrain) {
            setBrandInfo(JSON.parse(savedBrain));
        }
    }, []);

    return (
        <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-4 mb-6">
                <BrainCircuit className="w-10 h-10 text-primary-400"/>
                <div>
                    <h1 className="text-3xl font-bold text-white">Cérebro da Marca (Brand Brain)</h1>
                    <p className="text-slate-400">Alimente a plataforma com a essência da sua marca. Este será o guia para toda a criação de conteúdo.</p>
                </div>
            </div>

            <div className="space-y-6 bg-slate-800/50 p-6 rounded-lg">
                <div>
                    <label htmlFor="styleGuide" className="block text-lg font-medium text-slate-200 mb-2">Guia de Estilo da Marca</label>
                    <textarea
                        id="styleGuide"
                        name="styleGuide"
                        value={brandInfo.styleGuide}
                        onChange={handleInputChange}
                        rows={4}
                        className="w-full bg-slate-900 border border-slate-700 rounded-md p-3 text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition"
                        placeholder="Ex: Cores primárias, fontes, regras de uso do logo..."
                    />
                </div>
                 <div>
                    <label htmlFor="toneOfVoice" className="block text-lg font-medium text-slate-200 mb-2">Tom de Voz</label>
                    <textarea
                        id="toneOfVoice"
                        name="toneOfVoice"
                        value={brandInfo.toneOfVoice}
                        onChange={handleInputChange}
                        rows={4}
                        className="w-full bg-slate-900 border border-slate-700 rounded-md p-3 text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition"
                        placeholder="Ex: Amigável e didático, mas nunca infantil. Usar emojis com moderação..."
                    />
                </div>
                 <div>
                    <label htmlFor="personas" className="block text-lg font-medium text-slate-200 mb-2">Personas do Público-Alvo</label>
                    <textarea
                        id="personas"
                        name="personas"
                        value={brandInfo.personas}
                        onChange={handleInputChange}
                        rows={4}
                        className="w-full bg-slate-900 border border-slate-700 rounded-md p-3 text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition"
                        placeholder="Ex: Persona 1: 'Mariana, Gerente de Marketing', 35 anos, seus desafios são X, Y, Z..."
                    />
                </div>
                <div>
                    <label htmlFor="caseStudies" className="block text-lg font-medium text-slate-200 mb-2">Estudos de Caso e Depoimentos</label>
                    <textarea
                        id="caseStudies"
                        name="caseStudies"
                        value={brandInfo.caseStudies}
                        onChange={handleInputChange}
                        rows={4}
                        className="w-full bg-slate-900 border border-slate-700 rounded-md p-3 text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition"
                        placeholder="Cole aqui o texto de seus melhores cases de sucesso..."
                    />
                </div>
                <div>
                    <label htmlFor="products" className="block text-lg font-medium text-slate-200 mb-2">Produtos e Serviços</label>
                    <textarea
                        id="products"
                        name="products"
                        value={brandInfo.products}
                        onChange={handleInputChange}
                        rows={4}
                        className="w-full bg-slate-900 border border-slate-700 rounded-md p-3 text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition"
                        placeholder="Descreva seus principais produtos, suas funcionalidades e diferenciais..."
                    />
                </div>

                <div className="text-right">
                    <button 
                        onClick={handleSave}
                        disabled={isSaving}
                        className="bg-primary-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2 disabled:bg-slate-500 disabled:cursor-not-allowed">
                        <Save className="w-5 h-5"/>
                        {isSaving ? "Salvando..." : hasSaved ? "Salvo com Sucesso!" : "Salvar no Cérebro da Marca"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default BrandBrain;