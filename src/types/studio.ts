export type PrebuiltVoice = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export type TtsModel = 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts';

export type DeliveryMode = 'wav' | 'stream';

export type StudioView = 'episode3' | 'single' | 'dialogue' | 'presets' | 'library';

export interface VoiceProfile {
  name: PrebuiltVoice;
  register: string;
  character: string;
  bestFor: string;
  sampleStyle: string;
  sampleLine: string;
}

export interface StylePreset {
  id: string;
  label: string;
  direction: string;
  recommendedModel: TtsModel;
}

export interface SingleTemplate {
  id: string;
  title: string;
  category: string;
  voiceName: PrebuiltVoice;
  model: TtsModel;
  style: string;
  text: string;
}

export interface DialogueSpeaker {
  id: string;
  name: string;
  voiceName: PrebuiltVoice;
  style: string;
}

export interface DialogueTurn {
  id: string;
  speakerId: string;
  text: string;
  styleOverride: string;
}

export interface DialogueTemplate {
  id: string;
  title: string;
  category: string;
  speakers: [DialogueSpeaker, DialogueSpeaker];
  turns: DialogueTurn[];
}

export interface AudioTake {
  id: string;
  title: string;
  createdAt: number;
  mode: 'single' | 'dialogue';
  delivery: DeliveryMode;
  model: TtsModel;
  voiceSummary: string;
  styleSummary: string;
  scriptText: string;
  durationSec: number;
  byteLength: number;
  sampleRate: number;
  wavBlob: Blob;
  peaks: number[];
  singleSnapshot?: {
    text: string;
    voiceName: PrebuiltVoice;
    style: string;
    model: TtsModel;
  };
  dialogueSnapshot?: {
    speakers: [DialogueSpeaker, DialogueSpeaker];
    turns: DialogueTurn[];
  };
}
