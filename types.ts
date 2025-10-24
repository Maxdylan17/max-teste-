import { ReactElement } from 'react';

export type NavItemKey = 'brand_brain' | 'campaign_generator' | 'creation_studio' | 'chatbot';

export interface NavItem {
  id: NavItemKey;
  label: string;
  icon: ReactElement;
}

export interface CampaignPlan {
  campaignTitle: string;
  targetAudience: string;
  duration: string;
  contentPlan: ContentPillar[];
}

export interface ContentPillar {
  pillar: string;
  description: string;
  channels: ChannelContent[];
}

export interface ChannelContent {
  channel: string;
  format: string;
  topic: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

export type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";
export type VideoAspectRatio = "16:9" | "9:16";

export interface HeadlineVariation {
  headline: string;
  analysis: string;
}

export interface WebSource {
    title: string;
    uri: string;
}

export interface MapSource {
    title: string;
    uri: string;
    placeId: string;
}

export type VideoGenerateMode = 'text' | 'image' | 'references';
// Since the Video type is not exported from @google/genai, we use 'any' for broader compatibility.
export type VideoPayload = any; 

export type TranscriptionEntry =
  | { type: 'turn'; user: string; model: string }
  | { type: 'action'; text: string; result?: string };

// Keep in sync with `window.aistudio`
// This is not exhaustive, but covers what we need.
declare global {
  // FIX: Moved the AIStudio interface declaration into the `declare global` block.
  // This ensures it correctly merges with any existing global definitions and resolves the type conflict.
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
  interface Window {
    // FIX: Made the `aistudio` property optional to resolve a declaration conflict and match its usage in the app.
    aistudio?: AIStudio;
    webkitAudioContext: typeof AudioContext
  }
}
