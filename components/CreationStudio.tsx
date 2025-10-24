
import React, { useState } from 'react';
import { FileText, Image, Video, Mic } from 'lucide-react';
import TextGenerator from './studio/TextGenerator';
import ImageStudio from './studio/ImageStudio';
import VideoStudio from './studio/VideoStudio';
import AudioStudio from './studio/AudioStudio';

type StudioTab = 'text' | 'image' | 'video' | 'audio';

const TABS: { id: StudioTab; label: string; icon: React.ElementType }[] = [
    { id: 'text', label: 'Redator AI', icon: FileText },
    { id: 'image', label: 'Designer AI', icon: Image },
    { id: 'video', label: 'ClipMaker AI', icon: Video },
    { id: 'audio', label: 'Estúdio de Áudio', icon: Mic },
];

const CreationStudio: React.FC = () => {
    const [activeTab, setActiveTab] = useState<StudioTab>('text');

    const renderContent = () => {
        switch (activeTab) {
            case 'text':
                return <TextGenerator />;
            case 'image':
                return <ImageStudio />;
            case 'video':
                return <VideoStudio />;
            case 'audio':
                return <AudioStudio />;
            default:
                return null;
        }
    };

    return (
        <div>
            <div className="flex items-center gap-4 mb-6">
                 <h1 className="text-3xl font-bold text-white">Estúdio de Criação Multimodal</h1>
            </div>
            <div className="mb-6 border-b border-slate-700">
                <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                    {TABS.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-lg flex items-center gap-2 transition-colors ${
                                activeTab === tab.id
                                    ? 'border-primary-500 text-primary-400'
                                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-500'
                            }`}
                        >
                            <tab.icon className="w-5 h-5" />
                            {tab.label}
                        </button>
                    ))}
                </nav>
            </div>
            
            <div>
                {renderContent()}
            </div>
        </div>
    );
};

export default CreationStudio;
