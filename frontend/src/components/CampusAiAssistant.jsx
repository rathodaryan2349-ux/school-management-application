import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import apiClient from '../api/client';
import { useLanguage } from '../context/LanguageContext';

const UI_COPY = {
  en: {
    fabLabel: 'AI Assistant',
    title: 'School AI Assistant',
    subtitle: 'Admissions, Campus & Enquiry Help',
    welcome: 'Hello! How can I help you explore our campus, admissions, fees, or contact details today?',
    placeholder: 'Ask a question...',
    send: 'Send',
    chips: ['Admission process?', 'Fee information?', 'Campus labs & library?', 'Office contact details?'],
  },
  mr: {
    fabLabel: 'AI सहाय्यक',
    title: 'शाळा AI सहाय्यक',
    subtitle: 'प्रवेश, कॅम्पस आणि माहिती मदत',
    welcome: 'नमस्कार! प्रवेश, फी, कॅम्पस सुविधा किंवा शाळेच्या माहितीबद्दल मी तुम्हाला कशी मदत करू?',
    placeholder: 'तुमचा प्रश्न विचारा...',
    send: 'पाठवा',
    chips: ['प्रवेश प्रक्रिया काय आहे?', 'फी माहिती सांगा', 'कॅम्पस व प्रयोगशाळा सुविधा', 'शाळेचा संपर्क पत्ता'],
  },
  hi: {
    fabLabel: 'AI सहायक',
    title: 'स्कूल AI सहायक',
    subtitle: 'प्रवेश, परिसर एवं जानकारी सहायता',
    welcome: 'नमस्ते! प्रवेश प्रक्रिया, शुल्क, परिसर सुविधाओं या संपर्क विवरण के लिए मुझसे कुछ भी पूछें।',
    placeholder: 'अपना प्रश्न पूछें...',
    send: 'भेजें',
    chips: ['प्रवेश प्रक्रिया क्या है?', 'शुल्क की जानकारी दें', 'प्रयोगशाला व पुस्तकालय सुविधाएँ', 'संपर्क एवं पता विवरण'],
  },
};

export default function CampusAiAssistant() {
  const { language } = useLanguage();
  const location = useLocation();
  const copy = UI_COPY[language] || UI_COPY.en;

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    { id: 'welcome', sender: 'bot', text: copy.welcome, actions: [] },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [{ id: 'welcome', sender: 'bot', text: copy.welcome, actions: [] }];
      }
      return prev;
    });
  }, [copy.welcome]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const askQuestion = async (questionText) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, sender: 'user', text: trimmed }]);
    setInput('');
    setSending(true);
    try {
      const res = await apiClient.post('/public/assistant/ask', {
        message: trimmed,
        language,
        currentPath: location.pathname,
      });
      const data = res.data?.data;
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: data?.reply || copy.welcome,
          actions: data?.actions || [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, sender: 'bot', text: copy.welcome, actions: [] },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="ai-bot-corner">
      {open && (
        <div className="ai-bot-panel card-enterprise overflow-hidden shadow-lg" role="dialog" aria-label={copy.title}>
          <div className="bg-navy text-white px-3 py-2 d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center gap-2">
              <div className="rounded-circle bg-gold-soft text-gold d-flex align-items-center justify-content-center" style={{ width: 32, height: 32 }}>
                <i className="bi bi-robot" />
              </div>
              <div className="lh-sm">
                <div className="fw-bold small">{copy.title}</div>
                <div className="text-white-50" style={{ fontSize: '0.68rem' }}>{copy.subtitle}</div>
              </div>
            </div>
            <button type="button" className="btn btn-sm text-white-50 p-1" onClick={() => setOpen(false)} aria-label="Close AI Assistant">
              <i className="bi bi-x-lg" />
            </button>
          </div>

          <div className="p-3 ai-bot-messages surface-soft">
            {messages.map((m) => (
              <div key={m.id} className={`mb-2 d-flex flex-column ${m.sender === 'user' ? 'align-items-end' : 'align-items-start'}`}>
                <div
                  className={`px-3 py-2 rounded-3 small ${
                    m.sender === 'user'
                      ? 'bg-primary text-white'
                      : 'surface-section border text-body'
                  }`}
                  style={{ maxWidth: '88%' }}
                >
                  {m.text}
                </div>
                {m.actions && m.actions.length > 0 && (
                  <div className="d-flex flex-wrap gap-1 mt-1">
                    {m.actions.map((act) => (
                      <Link
                        key={act.route + act.label}
                        to={act.route}
                        onClick={() => setOpen(false)}
                        className="btn btn-outline-primary btn-sm rounded-pill py-0 px-2"
                        style={{ fontSize: '0.72rem' }}
                      >
                        {act.label} <i className="bi bi-arrow-right ms-1" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {sending && <div className="small text-secondary fst-italic">Thinking...</div>}
            <div ref={endRef} />
          </div>

          <div className="px-2 pt-2 pb-1 border-top surface-section d-flex flex-wrap gap-1">
            {copy.chips.map((chip) => (
              <button
                key={chip}
                type="button"
                className="filter-pill py-0 px-2"
                style={{ fontSize: '0.7rem' }}
                onClick={() => askQuestion(chip)}
                disabled={sending}
              >
                {chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion(input);
            }}
            className="p-2 border-top surface-section d-flex gap-2"
          >
            <input
              type="text"
              className="form-control form-control-sm rounded-pill"
              placeholder={copy.placeholder}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn btn-royal btn-sm rounded-pill px-3" disabled={sending || !input.trim()}>
              <i className="bi bi-send-fill" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        className="btn btn-royal rounded-pill shadow-lg d-inline-flex align-items-center gap-2 px-3 py-2 ai-bot-fab"
        onClick={() => setOpen((v) => !v)}
        aria-label={copy.title}
      >
        <i className="bi bi-robot fs-5" />
        <span className="fw-semibold small">{copy.fabLabel}</span>
      </button>
    </div>
  );
}
