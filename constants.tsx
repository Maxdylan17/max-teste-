
import React from 'react';
import { BrainCircuit, Target, Brush, MessageCircle } from 'lucide-react';
import { NavItem } from './types';

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'creation_studio',
    label: 'Estúdio de Criação',
    icon: <Brush className="w-6 h-6" />,
  },
  {
    id: 'campaign_generator',
    label: 'Gerador de Campanhas',
    icon: <Target className="w-6 h-6" />,
  },
  {
    id: 'brand_brain',
    label: 'Cérebro da Marca',
    icon: <BrainCircuit className="w-6 h-6" />,
  },
  {
    id: 'chatbot',
    label: 'Chatbot de Marketing',
    icon: <MessageCircle className="w-6 h-6" />,
  },
];

export const VEO_LOADING_MESSAGES = [
  "Aquecendo os motores de renderização...",
  "Consultando a musa da criatividade...",
  "Compilando pixels em uma obra-prima...",
  "Aguarde, a magia está acontecendo...",
  "Quase lá, adicionando os toques finais...",
  "Seu vídeo está sendo criado com cuidado...",
];
