import React, { useRef, useState } from 'react';
import {
  Mic,
  Square,
  Send,
  Volume2,
  VolumeX,
  Sparkles,
  ExternalLink,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import type { ChatMessage, LanguageCode } from '../types';

interface ChatAssistantProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  onSendMessage: (payload: { text?: string; audioBase64?: string; audioMimeType?: string }) => Promise<void>;
  geminiConfigured: boolean;
}

const PROMPTS: Record<LanguageCode, string[]> = {
  'te-IN': [
    'నాకు 45 సంవత్సరాలు, తెలంగాణ గ్రామీణ రైతును, 2 ఎకరాలు, ఆదాయం 80,000 రూపాయలు. నాకు ఏ పథకాలు వస్తాయి?',
    'వార్డు 14 లో 5 రోజులుగా తాగునీరు రావడం లేదు, ఫిర్యాదు రాయండి',
  ],
  'hi-IN': [
    'मेरी उम्र 66 साल है, मैं विधवा हूँ और BPL कार्ड है। कौन सी योजना मिलेगी?',
    'वार्ड 14 में 5 दिन से पीने का पानी नहीं आ रहा है, शिकायत दर्ज करनी है',
  ],
  'en-IN': [
    'I am a 20 year old SC student with family income ₹1.8 lakh. Which scholarships can I get?',
    'Streetlights and drainage are broken in Ward 9 for 2 weeks.',
  ],
};

export const ChatAssistant: React.FC<ChatAssistantProps> = ({
  language,
  onLanguageChange,
  messages,
  isLoading,
  error,
  onSendMessage,
  geminiConfigured,
}) => {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const speechRecRef = useRef<any>(null);

  const speakText = (text: string, lang: string) => {
    if (!ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang || language;
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput('');
    await onSendMessage({ text: trimmed });
  };

  const stopVoice = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  };

  const startVoice = async () => {
    setVoiceNote(null);
    if (isListening) {
      stopVoice();
      return;
    }

    if (geminiConfigured && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
        const recorder = new MediaRecorder(stream, { mimeType });
        audioChunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(audioChunksRef.current, { type: mimeType });
          const reader = new FileReader();
          reader.onloadend = async () => {
            const base64 = String(reader.result || '').split(',')[1] || '';
            if (base64) {
              await onSendMessage({ audioBase64: base64, audioMimeType: mimeType });
            }
          };
          reader.readAsDataURL(blob);
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
        setIsListening(true);
        return;
      } catch {
        setVoiceNote('Microphone permission denied. Please type below or allow mic access.');
      }
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNote(
        'Voice recognition is not supported in this browser. Please type your message below.'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = language;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = async (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        setIsListening(false);
        if (transcript.trim()) {
          await onSendMessage({ text: transcript.trim() });
        }
      };
      rec.onerror = () => {
        setIsListening(false);
        setVoiceNote('Could not capture speech clearly. You can type your question below.');
      };
      rec.onend = () => setIsListening(false);
      speechRecRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setVoiceNote('Speech recognition unavailable. Please use the text box below.');
    }
  };

  return (
    <aside className="bg-white border border-slate-200 rounded-2xl flex flex-col h-full min-h-[500px]">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/70 rounded-t-2xl">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-orange-500" />
            <h2 className="text-sm font-bold text-[#111827]">AI Citizen Assistant</h2>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Telugu • Hindi • English (Voice &amp; Text)
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            aria-label="Assistant language"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-slate-700 focus:outline-none focus:border-indigo-400"
          >
            <option value="te-IN">తెలుగు (TE)</option>
            <option value="hi-IN">हिंदी (HI)</option>
            <option value="en-IN">English (EN)</option>
          </select>
          <button
            type="button"
            onClick={() => {
              if (ttsEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel();
              setTtsEnabled(!ttsEnabled);
            }}
            title={ttsEnabled ? 'Mute voice replies' : 'Enable voice replies'}
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-[#111827]"
          >
            {ttsEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
              msg.role === 'user'
                ? 'bg-indigo-50 border border-indigo-200 text-[#111827] ml-6'
                : 'bg-slate-50 border border-slate-200 text-slate-800 mr-4'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {msg.role === 'user' ? 'Citizen' : 'JanSahayak AI'}
              </span>
              {msg.role === 'assistant' && (
                <button
                  type="button"
                  onClick={() => speakText(msg.text, msg.language || language)}
                  className="text-[10px] text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1 font-medium"
                >
                  <Volume2 className="w-3 h-3" /> Listen
                </button>
              )}
            </div>
            <p className="whitespace-pre-wrap">{msg.text}</p>

            {msg.sources && msg.sources.length > 0 && (
              <div className="mt-2.5 pt-2 border-t border-slate-200 space-y-1">
                <p className="text-[10px] font-semibold text-slate-500">Official Sources:</p>
                <div className="flex flex-wrap gap-1.5">
                  {msg.sources.map((src) => (
                    <a
                      key={src.id}
                      href={src.officialPortal}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-white border border-slate-200 text-indigo-700 hover:underline"
                    >
                      {src.name.split('(')[0].trim().slice(0, 26)}
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-indigo-700 p-3 rounded-xl bg-indigo-50 border border-indigo-200">
            <Loader2 className="w-4 h-4 animate-spin" />
            Checking verified schemes &amp; rules...
          </div>
        )}
      </div>

      {/* Quick sample chips */}
      <div className="px-4 pb-2 flex flex-wrap gap-1.5">
        {(PROMPTS[language] || PROMPTS['en-IN']).map((prompt, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onSendMessage({ text: prompt })}
            disabled={isLoading}
            className="text-[11px] text-left px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-[#111827] truncate max-w-full"
          >
            Try: {prompt.slice(0, 52)}...
          </button>
        ))}
      </div>

      {(error || voiceNote) && (
        <div className="mx-4 mb-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error || voiceNote}</span>
        </div>
      )}

      {/* Voice + Text Controls */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-slate-200 space-y-2">
        {isListening && (
          <div className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200">
            <span className="text-[11px] font-medium text-rose-700 mr-2">
              Listening ({language})... click stop when done
            </span>
            {[0, 1, 2, 3, 4].map((idx) => (
              <span
                key={idx}
                className="w-1 h-4 bg-rose-500 rounded-full wave-bar"
                style={{ animationDelay: `${idx * 0.12}s` }}
              />
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={startVoice}
            disabled={isLoading}
            aria-label={isListening ? 'Stop voice recording' : 'Start voice input'}
            className={`p-2.5 rounded-xl border transition-all ${
              isListening
                ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                : 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-500 hover:text-white'
            }`}
          >
            {isListening ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              language === 'te-IN'
                ? 'తెలుగులో టైప్ చేయండి...'
                : language === 'hi-IN'
                  ? 'हिंदी में लिखें...'
                  : 'Ask about schemes, forms, or complaints...'
            }
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
          />

          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            aria-label="Send message"
            className="p-2.5 rounded-xl bg-[#111827] text-white hover:bg-slate-800 disabled:opacity-40 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </aside>
  );
};
