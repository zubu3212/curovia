import { useDisplayPreferences } from '../context/DisplayPreferences';
import { displayLabel } from '../displayLabels';
import React, { useState } from 'react';
import { MessageSquare, X, Send, ShieldAlert, Sparkles, AlertCircle } from 'lucide-react';
import client from '../api/client';

export default function BanglaAssistantModal({ isOpen, onClose, activePlanId }) {
  const { t, language } = useDisplayPreferences();
  const [history, setHistory] = useState({});
  const messages = [
    {
      sender: 'assistant',
      text: t("আসসালামু আলাইকুম! আমি কিউরোভিয়া বাংলা সহকারী। আপনার স্বাস্থ্য পরিকল্পনা এবং টেস্টের খরচ বা প্রস্তুতি সংক্রান্ত যেকোনো প্রশ্ন করতে পারেন।", "Hello, I’m the Curovia assistant. Ask me about your care plan, test costs, or preparation."),
      dataSource: 'Curovia Clinical Guide',
      safetyRefusal: false,
    },
    ...(history[language] ?? []),
  ];
  const addMessage = (message) => setHistory((previous) => ({
    ...previous,
    [language]: [...(previous[language] ?? []), message],
  }));
  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const sampleQuestions = [
    t("আমার কোন কোন টেস্ট বাকি আছে?", "Which tests are still pending?"),
    t("আমার মোট খরচ কত?", "What is my total cost?"),
    t("কোন টেস্টটি আগে করতে হবে?", "Which test should I do first?"),
    t("কোন ডায়াগনস্টিক সেন্টারে কম খরচ হবে?", "Which diagnostic center costs less?"),
  ];

  const handleSend = async (questionText) => {
    const text = questionText || inputQuery;
    if (!text.trim() || loading) return;

    const userMessage = { sender: 'user', text };
    addMessage(userMessage);
    if (!questionText) setInputQuery('');
    setLoading(true);

    try {
      const res = await client.post('/api/assistant/chat', {
        question: text,
        planId: activePlanId || null,
      }, { headers: { 'Accept-Language': language } });

      if (res.success && res.data) {
        addMessage({
            sender: 'assistant',
            text: res.data.answer,
            dataSource: res.data.dataSource,
            safetyRefusal: res.data.safetyRefusal,
        });
      }
    } catch (e) {
      addMessage({
          sender: 'assistant',
          text: t("দুঃখিত, তথ্য প্রক্রিয়া করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।", "Could not process your request. Try again."),
          dataSource: 'Error Handler',
          safetyRefusal: false,
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-end sm:justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div role="dialog" aria-modal="true" aria-label={t('বাংলা সহকারী', 'Bangla assistant')}
        className="care-chat-panel bg-white w-full sm:max-w-lg sm:rounded-3xl rounded-t-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="care-assistant-header px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/10 backdrop-blur flex items-center justify-center text-teal-300">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm leading-tight flex items-center gap-1.5">
                <span>{t("বাংলা সহকারী", "Bangla assistant")}</span>
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t('বন্ধ করুন', 'Close')}
            className="p-1.5 text-teal-200 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Safety Disclaimer Banner */}
        <div className="bg-amber-50 px-4 py-2 border-b border-amber-200 text-[11px] text-amber-900 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span>
            {t("ওষুধ ও চিকিৎসার জন্য ডাক্তারের নির্দেশ অনুসরণ করুন।", "Follow your doctor’s instructions for medicines and treatment.")}
          </span>
        </div>

        {/* Messages Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 bg-slate-50/50">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] break-words rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-xs ${
                  msg.sender === 'user'
                    ? 'bg-[#0d9488] text-white rounded-br-xs'
                    : msg.safetyRefusal
                    ? 'bg-amber-50 text-amber-950 border border-amber-200 rounded-bl-xs'
                    : 'bg-white text-slate-800 border border-slate-200 rounded-bl-xs'
                }`}
              >
                {msg.text}
              </div>
              {msg.dataSource && (
                <span className="text-[10px] text-slate-400 mt-1 px-1">
                  {t("উৎস:", "Source:")}{" "}{displayLabel(t, msg.dataSource)}
                </span>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center space-x-2 text-xs text-slate-400 p-2">
              <Sparkles className="w-3.5 h-3.5 animate-spin text-teal-600" />
              <span>{t("উত্তর তৈরি হচ্ছে…", "Preparing a response…")}</span>
            </div>
          )}
        </div>

        {/* Quick Question Chips */}
        <div className="care-chat-prompts px-4 py-2.5 bg-white border-t border-slate-100 flex flex-wrap gap-1.5">
          {sampleQuestions.map((q, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSend(q)}
              className="text-[11px] bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200/70 rounded-full px-3 py-1 font-medium transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="care-chat-entry shrink-0 p-3.5 bg-white border-t border-slate-200 flex items-center space-x-2">
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={t("আপনার প্রশ্ন বাংলায় লিখুন...", "Type your question…")}
            className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all"
          />
          <button
            onClick={() => handleSend()}
            disabled={loading || !inputQuery.trim()}
            className="p-2.5 bg-[#0d9488] hover:bg-[#0f766e] text-white rounded-xl shadow-xs transition-colors disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
