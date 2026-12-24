import {
  DialogueTemplate,
  SingleTemplate,
  StylePreset,
  VoiceProfile,
} from '../types/studio';

export const VOICE_PROFILES: VoiceProfile[] = [
  {
    name: 'Kore',
    register: 'Balanced Alto',
    character: 'Clear, poised, and articulate with natural warmth',
    bestFor: 'News briefings, explainers, narration, and product walkthroughs',
    sampleStyle: 'Clear, composed broadcast presenter with crisp diction',
    sampleLine:
      'Good morning. Today we examine how acoustic engineering shapes the way people absorb spoken stories across digital media.',
  },
  {
    name: 'Puck',
    register: 'Bright Tenor',
    character: 'Lively, expressive, and agile with quick conversational rhythm',
    bestFor: 'Podcast hosting, promos, upbeat commentary, and dialogue leads',
    sampleStyle: 'Upbeat, conversational podcast host with natural energy',
    sampleLine:
      'Welcome back to the studio! <breath> You are not going to believe what happened when we tested the new acoustics chamber this morning.',
  },
  {
    name: 'Charon',
    register: 'Deep Baritone',
    character: 'Measured, resonant, and grounded with documentary gravitas',
    bestFor: 'Long-form documentaries, audiobooks, trailers, and serious briefs',
    sampleStyle: 'Deep, unhurried documentary narrator with quiet authority',
    sampleLine:
      'Three thousand meters beneath the Atlantic surface, sunlight disappears completely, leaving only the steady pulse of sonar echoes.',
  },
  {
    name: 'Fenrir',
    register: 'Textured Bass-Baritone',
    character: 'Bold, dramatic, and commanding with sharp rhythmic emphasis',
    bestFor: 'Character performances, high-impact commercials, and dramatic fiction',
    sampleStyle: 'Commanding, cinematic storyteller with dramatic pacing',
    sampleLine:
      'Every clock in the observatory stopped at eleven forty-two. <breath> Nobody inside the control room dared to speak first.',
  },
  {
    name: 'Zephyr',
    register: 'Airy Soprano',
    character: 'Calm, gentle, and breathable with an effortless modern cadence',
    bestFor: 'Guided focus sessions, concierge interfaces, and soft narration',
    sampleStyle: 'Calm, warm, and unhurried with gentle phrasing',
    sampleLine:
      'Take a slow breath in, let your shoulders drop away from your ears, and notice the quiet rhythm of the room around you.',
  },
];

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'broadcast',
    label: 'Broadcast Anchor',
    direction: 'Clear, composed news anchor with crisp articulation and steady cadence',
    recommendedModel: 'gemini-3.8-flash-lite-tts',
  },
  {
    id: 'documentary',
    label: 'Documentary Narrator',
    direction: 'Unhurried, cinematic documentary narrator with warm authority and thoughtful pauses',
    recommendedModel: 'gemini-3.8-flash-lite-tts',
  },
  {
    id: 'podcast',
    label: 'Conversational Host',
    direction: 'Natural, engaging podcast host speaking directly to a close friend',
    recommendedModel: 'gemini-3.8-flash-tts',
  },
  {
    id: 'audiobook',
    label: 'Intimate Audiobook',
    direction: 'Rich literary audiobook reader with nuanced emotional pacing and subtle inflection',
    recommendedModel: 'gemini-3.8-flash-tts',
  },
  {
    id: 'calm',
    label: 'Guided Calm',
    direction: 'Soft, grounded, unhurried voice with gentle phrasing and calm breath',
    recommendedModel: 'gemini-3.8-flash-lite-tts',
  },
  {
    id: 'launch',
    label: 'Keynote Launch',
    direction: 'Confident, energetic product keynote speaker with crisp emphasis on key phrases',
    recommendedModel: 'gemini-3.8-flash-lite-tts',
  },
];

export const EXPRESSIVE_CUES = [
  { token: '<breath>', label: 'Breath', detail: 'Natural inhale pause', dialogueOnly: false },
  { token: '<laugh>', label: 'Laugh', detail: 'Light natural chuckle', dialogueOnly: false },
  { token: '<gasp>', label: 'Gasp', detail: 'Sharp surprised intake', dialogueOnly: false },
  { token: '|yeah|', label: 'Backchannel: yeah', detail: 'Listener agreement cue', dialogueOnly: true },
  { token: '|mhm|', label: 'Backchannel: mhm', detail: 'Subtle active listening cue', dialogueOnly: true },
] as const;

export const SINGLE_TEMPLATES: SingleTemplate[] = [
  {
    id: 'news-brief',
    title: 'Morning Briefing',
    category: 'Broadcast',
    voiceName: 'Kore',
    model: 'gemini-3.8-flash-lite-tts',
    style: 'Clear, composed news anchor with crisp articulation and steady cadence',
    text: 'Good morning. Here is your sixty-second briefing. Overnight transit sensors across the harbor recorded record commuter efficiency following yesterday’s timetable update. Meanwhile, coastal weather stations forecast clear skies and light winds through late afternoon.',
  },
  {
    id: 'doc-ocean',
    title: 'Deep Ocean Narration',
    category: 'Documentary',
    voiceName: 'Charon',
    model: 'gemini-3.8-flash-lite-tts',
    style: 'Unhurried, cinematic documentary narrator with warm authority and thoughtful pauses',
    text: 'Beneath the shifting surface currents lies a landscape older than any mountain range on land. Here, pressure shapes every living form, and sound travels farther than light ever could.',
  },
  {
    id: 'story-scene',
    title: 'Expressive Storytelling',
    category: 'Voice Design',
    voiceName: 'Fenrir',
    model: 'gemini-3.8-flash-tts',
    style: 'Warm, expressive mystery storyteller with subtle theatrical suspense',
    text: 'She reached for the brass key hanging beside the cellar door. <breath> For ten years it had never moved an inch. Tonight, the hook was empty. <gasp> Someone else was already downstairs.',
  },
  {
    id: 'mindful-reset',
    title: 'Focus Reset',
    category: 'Wellness',
    voiceName: 'Zephyr',
    model: 'gemini-3.8-flash-lite-tts',
    style: 'Soft, grounded, unhurried voice with gentle phrasing and calm breath',
    text: 'Step back from the screen for just a moment. Rest your hands comfortably, soften your gaze, and allow the next breath to arrive without rushing it.',
  },
];

export const DIALOGUE_TEMPLATES: DialogueTemplate[] = [
  {
    id: 'design-podcast',
    title: 'Design Studio Podcast',
    category: 'Podcast',
    speakers: [
      {
        id: 'spk-1',
        name: 'Alex',
        voiceName: 'Puck',
        style: 'Enthusiastic, bright podcast host with quick conversational pacing',
      },
      {
        id: 'spk-2',
        name: 'Maya',
        voiceName: 'Kore',
        style: 'Thoughtful, articulate acoustic designer with warm curiosity',
      },
    ],
    turns: [
      {
        id: 'turn-1',
        speakerId: 'spk-1',
        text: 'Welcome back to Sound Craft! <breath> Maya, you spent the last six months recording vintage tape rooms across Europe. What surprised you most?',
        styleOverride: '',
      },
      {
        id: 'turn-2',
        speakerId: 'spk-2',
        text: 'Honestly, |yeah| how much character comes from the room itself rather than the microphone. You step into a cedar-lined booth and your voice immediately relaxes.',
        styleOverride: '',
      },
      {
        id: 'turn-3',
        speakerId: 'spk-1',
        text: 'Wait, even before you touch a single equalizer? <laugh> That explains why my closet recordings still sound like a cardboard box.',
        styleOverride: '',
      },
      {
        id: 'turn-4',
        speakerId: 'spk-2',
        text: '|mhm| Exactly. Great audio always starts with pacing, breath, and letting a quiet pause do half the storytelling.',
        styleOverride: '',
      },
    ],
  },
  {
    id: 'radio-thriller',
    title: 'Midnight Observatory Scene',
    category: 'Screenplay',
    speakers: [
      {
        id: 'spk-1',
        name: 'Elena',
        voiceName: 'Zephyr',
        style: 'Alert, tense astrophysicist whispering in a quiet control room',
      },
      {
        id: 'spk-2',
        name: 'Marcus',
        voiceName: 'Charon',
        style: 'Calm, seasoned mission director trying to stay composed',
      },
    ],
    turns: [
      {
        id: 'turn-1',
        speakerId: 'spk-1',
        text: 'Marcus, look at channel four. <breath> That pattern is repeating every nine seconds on the dot.',
        styleOverride: '',
      },
      {
        id: 'turn-2',
        speakerId: 'spk-2',
        text: '|mhm| Could be orbital reflection from the relay array. Run the baseline filter again.',
        styleOverride: '',
      },
      {
        id: 'turn-3',
        speakerId: 'spk-1',
        text: 'I already ran it twice! <gasp> Wait—the frequency just shifted up an octave.',
        styleOverride: '',
      },
      {
        id: 'turn-4',
        speakerId: 'spk-2',
        text: 'Alright. Lock the telemetry recorder and wake up the morning team. We are staying right here.',
        styleOverride: '',
      },
    ],
  },
  {
    id: 'product-briefing',
    title: 'Product Architecture Review',
    category: 'Briefing',
    speakers: [
      {
        id: 'spk-1',
        name: 'Jordan',
        voiceName: 'Fenrir',
        style: 'Direct, analytical engineering lead',
      },
      {
        id: 'spk-2',
        name: 'Claire',
        voiceName: 'Kore',
        style: 'Crisp, upbeat product strategist',
      },
    ],
    turns: [
      {
        id: 'turn-1',
        speakerId: 'spk-1',
        text: 'Latency dropped under three hundred milliseconds once we switched the voice pipeline to raw PCM streaming.',
        styleOverride: '',
      },
      {
        id: 'turn-2',
        speakerId: 'spk-2',
        text: '|yeah| Listeners notice that immediately. When audio starts before they even shift their eyes back to the script, the entire workflow feels instantaneous.',
        styleOverride: '',
      },
    ],
  },
];
