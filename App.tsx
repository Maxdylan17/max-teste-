
import React, { useState } from 'react';
import Header from './components/Sidebar';
import BrandBrain from './components/BrandBrain';
import CampaignGenerator from './components/CampaignGenerator';
import CreationStudio from './components/CreationStudio';
import Chatbot from './components/Chatbot';
import LiveAssistant from './components/LiveAssistant';
import { NavItemKey } from './types';

const App: React.FC = () => {
  const [activeView, setActiveView] = useState<NavItemKey>('creation_studio');

  const renderView = () => {
    switch (activeView) {
      case 'brand_brain':
        return <BrandBrain />;
      case 'campaign_generator':
        return <CampaignGenerator />;
      case 'creation_studio':
        return <CreationStudio />;
      case 'chatbot':
        return <Chatbot />;
      default:
        return <CreationStudio />;
    }
  };

  const handleNavItemClick = (view: NavItemKey) => {
    setActiveView(view);
  };

  return (
    <div className="flex flex-col h-screen bg-slate-900 text-slate-100 font-sans">
      <Header activeView={activeView} onNavItemClick={handleNavItemClick} />
      
      <main className="flex-1 overflow-y-auto">
        <div className="container mx-auto p-4 sm:p-6 lg:p-8">
          {renderView()}
        </div>
      </main>

      <LiveAssistant />
    </div>
  );
};

export default App;