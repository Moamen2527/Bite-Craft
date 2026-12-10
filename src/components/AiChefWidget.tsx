import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { detectPromptLanguage, formatAiChefErrorMessage } from '../lib/aiChefHelpers';
import { apiFetch } from '../lib/api';
import { formatEgp, type BurgerConfig, type PizzaConfig } from '../lib/pricing';

interface AiSuggestion {
  studioType: 'burger' | 'pizza';
  title?: string;
  titleEn?: string;
  titleAr?: string;
  flavorNotes?: string;
  rationaleEn?: string;
  rationaleAr?: string;
  totalPriceMinor?: number;
  calories?: number;
  estimatedCalories?: number;
  allergens?: string[];
  config: BurgerConfig | PizzaConfig;
}

interface AiChatResponse {
  conversationId?: number;
  replyText?: string;
  replyEn?: string;
  replyAr?: string;
  suggestion?: AiSuggestion | null;
  recommendation?: AiSuggestion | null;
  estimatedPriceMinor?: number;
  serverCalculatedCalories?: number;
  serverAllergens?: string[];
}

interface ChatTurn {
  id: string;
  role: 'user' | 'chef';
  text: string;
  recommendation?: AiSuggestion | null;
  priceMinor?: number;
  calories?: number;
  allergens?: string[];
  isError?: boolean;
  failedPrompt?: string;
}

const QUICK_PROMPTS_EN = [
  'Spicy crispy chicken burger under 150 EGP',
  'Smoky high-protein wagyu burger with melted cheese',
  'Authentic spicy Neapolitan pizza with burrata & pepperoni',
  'Vegetarian artisan creation under 200 EGP',
];

const QUICK_PROMPTS_AR = [
  'عايز برجر سبايسي بفراخ تحت 150 جنيه',
  'برجر واجيو مدخن غني بالبروتين والجبن الذائب',
  'بيتزا نابوليتان حارة بالبيبروني والبوراتا',
  'وجبة نباتية مميزة بسعر أقل من 200 جنيه',
];

export function AiChefWidget() {
  const { lang, setStudioDraft, navigate, pushToast, currentPath } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [studioPref, setStudioPref] = useState<'auto' | 'burger' | 'pizza'>('auto');
  const [budgetEgp, setBudgetEgp] = useState('');
  const [dietary, setDietary] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [voiceOutput, setVoiceOutput] = useState(false);
  const [listening, setListening] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [conversationId, setConversationId] = useState<number | undefined>(undefined);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<{ studioType?: 'burger' | 'pizza' }>).detail;
      if (detail?.studioType) setStudioPref(detail.studioType);
      setOpen(true);
    };
    window.addEventListener('bitecraft:open-aichef', handler);
    return () => window.removeEventListener('bitecraft:open-aichef', handler);
  }, []);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, open, loading]);

  const isStudioRoute = currentPath.startsWith('/studio/');

  const speakText = (text: string) => {
    if (!voiceOutput || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = detectPromptLanguage(text, lang) === 'ar' ? 'ar-EG' : 'en-US';
    window.speechSynthesis.speak(utter);
  };

  const toggleVoiceInput = () => {
    if (typeof window === 'undefined') return;
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      pushToast(lang === 'ar' ? 'الإدخال الصوتي غير مدعوم في هذا المتصفح' : 'Voice dictation is not supported in this browser', 'info');
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const rec = new SpeechRec();
    rec.lang = lang === 'ar' ? 'ar-EG' : 'en-US';
    rec.interimResults = false;
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) setInput(transcript);
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const sendPrompt = async (messageText: string, retryTurnId?: string) => {
    const clean = messageText.trim();
    if (!clean || inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true);

    const effectiveLang = detectPromptLanguage(clean, lang);
    const snapshotTurns = retryTurnId
      ? turns.filter((t) => t.id !== retryTurnId)
      : [...turns, { id: `u_${Date.now()}`, role: 'user' as const, text: clean }];

    const lastRecommendation =
      [...snapshotTurns].reverse().find((t) => t.recommendation)?.recommendation ?? null;

    setTurns(snapshotTurns);
    if (!retryTurnId) setInput('');

    try {
      const parsedBudget = budgetEgp ? Number(budgetEgp) : undefined;
      const res = await apiFetch<AiChatResponse>('/api/ai-chef/chat', {
        method: 'POST',
        timeoutMs: 20_000,
        body: JSON.stringify({
          message: clean,
          conversationId,
          lang,
          studioType: studioPref === 'auto' ? 'all' : studioPref,
          dietaryNotes: dietary.length > 0 ? dietary.join(', ') : undefined,
          budgetEgp: parsedBudget && Number.isFinite(parsedBudget) ? parsedBudget : undefined,
          previousSuggestion: lastRecommendation,
          history: snapshotTurns
            .filter((t) => !t.isError)
            .slice(-5)
            .map((t) => ({ role: t.role === 'user' ? 'user' : 'model', text: t.text })),
        }),
      });

      if (res.conversationId) {
        setConversationId(res.conversationId);
      }
      const replyText =
        res.replyText ||
        (effectiveLang === 'ar' ? res.replyAr : res.replyEn) ||
        (effectiveLang === 'ar' ? 'إليك اقتراحي المخصص من شيف بايت كرافت!' : 'Here is a custom BiteCraft Chef suggestion!');
      const rec = res.suggestion ?? res.recommendation ?? null;
      const calories = rec?.calories ?? res.serverCalculatedCalories ?? rec?.estimatedCalories;
      const priceMinor = rec?.totalPriceMinor ?? res.estimatedPriceMinor;
      const allergens = res.serverAllergens?.length ? res.serverAllergens : (rec?.allergens ?? []);

      setTurns((prev) => [
        ...prev,
        {
          id: `c_${Date.now()}`,
          role: 'chef',
          text: replyText,
          recommendation: rec,
          priceMinor,
          calories,
          allergens,
        },
      ]);
      speakText(replyText);
    } catch (err) {
      const msg = formatAiChefErrorMessage(err, effectiveLang);
      setTurns((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'chef',
          text: msg,
          isError: true,
          failedPrompt: clean,
        },
      ]);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  const handleApplyRecommendation = (rec: AiSuggestion) => {
    const chosenTitle = rec.title || (lang === 'ar' ? rec.titleAr : rec.titleEn) || 'Chef Special';
    setStudioDraft({
      studioType: rec.studioType,
      name: chosenTitle,
      config: rec.config as never,
    });
    navigate(rec.studioType === 'burger' ? '/studio/burger' : '/studio/pizza');
    pushToast(
      lang === 'ar' ? `تم تجهيز "${chosenTitle}" في الاستوديو!` : `Loaded "${chosenTitle}" in the Studio!`,
      'success',
    );
    setOpen(false);
  };

  const toggleDietary = (tag: string) => {
    setDietary((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]));
  };

  return (
    <>
      {/* Floating Dock Trigger matching mockup */}
      {!open && !isStudioRoute && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          data-testid="ai-chef-floating-btn"
          className="fixed bottom-20 md:bottom-5 start-4 z-40 flex items-center gap-3 rounded-2xl border border-[#6E492D] bg-[#21140E] p-2 pe-3.5 text-start text-[#FFF3DF] shadow-xl transition-transform hover:-translate-y-0.5"
        >
          <img
            src="/src/assets/images/ai_chef_avatar_1796764855272.jpg"
            alt="BiteCraft AI Chef"
            className="h-11 w-11 rounded-xl object-cover border border-[#FFC64A]/40"
          />
          <div>
            <div className="font-display text-xs font-bold text-[#FFC64A]">
              {lang === 'ar' ? 'شيف بايت كرافت الذكي' : 'BiteCraft AI Chef'}
            </div>
            <div className="text-[11px] text-[#FFF3DF]/75">
              {lang === 'ar' ? 'احصل على اقتراحات ذكية!' : 'Get smart suggestions!'}
            </div>
          </div>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F15A3B] text-[#292522]">
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </button>
      )}

      {/* AI Chef Drawer */}
      {open && (
        <div
          className="fixed bottom-20 md:bottom-5 start-4 z-50 flex max-h-[75vh] md:max-h-[82vh] w-[min(430px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-[#6E492D] bg-[#21140E] text-[#FFF3DF] shadow-2xl"
          role="dialog"
          aria-label="BiteCraft AI Chef"
          data-testid="ai-chef-drawer"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#FFF3DF]/10 bg-[#2A1911] px-4 py-3">
            <div className="flex items-center gap-3">
              <img
                src="/src/assets/images/ai_chef_avatar_1796764855272.jpg"
                alt="BiteCraft AI Chef"
                className="h-10 w-10 rounded-xl object-cover border border-[#FFC64A]/50"
              />
              <div>
                <div className="flex items-center gap-1.5 font-display text-sm font-bold text-[#FFC64A]">
                  <Sparkles className="h-3.5 w-3.5 text-[#F15A3B]" />
                  <span>{lang === 'ar' ? 'شيف بايت كرافت الذكي' : 'BiteCraft AI Chef'}</span>
                </div>
                <p className="text-[11px] text-[#FFF3DF]/70">
                  {lang === 'ar' ? 'توصيات فورية مخصصة للاستوديو' : 'Live culinary designer · Studio ready'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setVoiceOutput((v) => !v)}
                aria-label="Toggle voice response"
                className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                  voiceOutput ? 'border-[#FFC64A] bg-[#FFC64A]/20 text-[#FFC64A]' : 'border-[#FFF3DF]/15 text-[#FFF3DF]/70'
                }`}
              >
                {voiceOutput ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Chef"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#FFF3DF]/15 text-[#FFF3DF] hover:border-[#F15A3B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Preferences Bar */}
          <div className="border-b border-[#FFF3DF]/10 bg-[#1B100B] px-4 py-2.5 space-y-2 text-[11px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {(['auto', 'burger', 'pizza'] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    disabled={loading}
                    onClick={() => setStudioPref(sp)}
                    className={`rounded-md px-2.5 py-1 font-semibold capitalize disabled:opacity-50 ${
                      studioPref === sp ? 'bg-[#F15A3B] text-[#292522]' : 'bg-[#2A1911] text-[#FFF3DF]/75'
                    }`}
                  >
                    {sp === 'auto' ? (lang === 'ar' ? 'تلقائي' : 'Any Studio') : sp}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <label htmlFor="aichef-budget" className="text-[#FFF3DF]/65">
                  {lang === 'ar' ? 'الميزانية:' : 'Max EGP:'}
                </label>
                <input
                  id="aichef-budget"
                  type="number"
                  min={80}
                  max={1000}
                  placeholder="250"
                  value={budgetEgp}
                  onChange={(e) => setBudgetEgp(e.target.value)}
                  className="h-6 w-16 rounded border border-[#FFF3DF]/20 bg-[#2A1911] px-2 font-mono-num text-[11px] text-[#FFF3DF]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['Dairy-Free', 'Gluten-Free', 'Nut-Free', 'High-Protein', 'Spicy'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  disabled={loading}
                  onClick={() => toggleDietary(tag)}
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold disabled:opacity-50 ${
                    dietary.includes(tag)
                      ? 'border-[#FFC64A] bg-[#FFC64A]/20 text-[#FFC64A]'
                      : 'border-[#FFF3DF]/15 text-[#FFF3DF]/65'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Thread */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[210px]">
            {turns.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-[#FFF3DF]/80">
                  {lang === 'ar'
                    ? 'قولي نفسك في إيه بالمصري أو الإنجليزي، وهجهزلك وصفة تقدر تبنيها في الاستوديو بنقرة واحدة!'
                    : 'Tell me your cravings in English or Arabic and I will design a custom Burger or Pizza you can build in Studio.'}
                </p>
                <div className="grid gap-1.5">
                  {(lang === 'ar' ? QUICK_PROMPTS_AR : QUICK_PROMPTS_EN).map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={loading}
                      onClick={() => sendPrompt(q)}
                      className="rounded-xl border border-[#FFF3DF]/12 bg-[#2A1911] px-3 py-2 text-start text-xs text-[#FFF3DF]/90 hover:border-[#F15A3B] disabled:opacity-50"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              turns.map((turn) => (
                <div key={turn.id} className={`flex flex-col ${turn.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    dir="auto"
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      turn.role === 'user'
                        ? 'bg-[#F15A3B] text-[#292522] font-semibold'
                        : turn.isError
                          ? 'border border-[#F15A3B]/60 bg-[#3B1814] text-[#FFE4DE]'
                          : 'border border-[#FFF3DF]/12 bg-[#2A1911] text-[#FFF3DF]'
                    }`}
                  >
                    {turn.isError ? (
                      <div className="space-y-2" data-testid="ai-chef-error-card">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F15A3B]" />
                          <span>{turn.text}</span>
                        </div>
                        {turn.failedPrompt && (
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() => sendPrompt(turn.failedPrompt!, turn.id)}
                            data-testid="ai-chef-retry-btn"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#F15A3B] px-2.5 py-1 text-[11px] font-bold text-[#292522] hover:brightness-95 disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>
                              {detectPromptLanguage(turn.failedPrompt, lang) === 'ar' ? 'حاول مرة أخرى' : 'Try again'}
                            </span>
                          </button>
                        )}
                      </div>
                    ) : (
                      turn.text
                    )}
                  </div>

                  {turn.recommendation && (
                    <div
                      dir="auto"
                      data-testid="ai-chef-recipe-card"
                      className="mt-2 w-full rounded-2xl border border-[#FFC64A]/35 bg-[#1B100B] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#F15A3B]">
                            {turn.recommendation.studioType === 'burger' ? 'Burger Studio Recipe' : 'Pizza Studio Recipe'}
                          </div>
                          <div className="font-display text-sm font-bold text-[#FFC64A]">
                            {turn.recommendation.title ||
                              (lang === 'ar' ? turn.recommendation.titleAr : turn.recommendation.titleEn) ||
                              'Chef Creation'}
                          </div>
                        </div>
                        {typeof turn.priceMinor === 'number' && turn.priceMinor > 0 ? (
                          <div
                            data-testid="ai-chef-recipe-price"
                            className="font-mono-num text-sm font-bold text-[#FFF3DF]"
                          >
                            {formatEgp(turn.priceMinor, detectPromptLanguage(turn.text, lang))}
                          </div>
                        ) : null}
                      </div>

                      {(turn.recommendation.flavorNotes || turn.recommendation.rationaleEn || turn.recommendation.rationaleAr) && (
                        <p className="text-[11px] text-[#FFF3DF]/75 leading-relaxed">
                          {turn.recommendation.flavorNotes ||
                            (lang === 'ar' ? turn.recommendation.rationaleAr : turn.recommendation.rationaleEn)}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#88C08D] font-mono-num">
                        {typeof turn.calories === 'number' && <span>{turn.calories} kcal</span>}
                        {turn.allergens && turn.allergens.length > 0 && (
                          <span className="text-[#FFC64A]">Allergens: {turn.allergens.join(', ')}</span>
                        )}
                      </div>

                      {turn.allergens && turn.allergens.length > 0 && (
                        <p className="text-[10px] text-[#FFF3DF]/60">
                          {detectPromptLanguage(turn.text, lang) === 'ar'
                            ? 'لا يمكن ضمان خلو المطبخ من آثار الحساسية — يُرجى التأكيد مع طاقم المطعم.'
                            : 'Allergy safety cannot be guaranteed in a shared kitchen — please confirm with staff.'}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleApplyRecommendation(turn.recommendation!)}
                          data-testid="ai-chef-apply-btn"
                          className="flex-1 rounded-xl bg-[#F15A3B] px-3 py-2 text-xs font-bold text-[#292522] hover:brightness-95"
                        >
                          {detectPromptLanguage(turn.text, lang) === 'ar' ? 'تجهيز في الاستوديو' : 'Build in Studio'}
                        </button>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() =>
                            sendPrompt(
                              detectPromptLanguage(turn.text, lang) === 'ar'
                                ? 'اقترحلي بديل مختلف ومميز'
                                : 'Give me a creative alternative variation',
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-[#FFF3DF]/20 bg-[#2A1911] px-2.5 py-2 text-[11px] font-semibold text-[#FFF3DF] disabled:opacity-50"
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>{detectPromptLanguage(turn.text, lang) === 'ar' ? 'اقتراح آخر' : 'Try Another'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
            {loading && (
              <div data-testid="ai-chef-loading" className="text-xs font-semibold text-[#FFC64A]">
                {lang === 'ar' ? 'الشيف يبتكر وصفتك الآن...' : 'Chef is crafting your custom recipe...'}
              </div>
            )}
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="flex items-center gap-2 border-t border-[#FFF3DF]/10 bg-[#2A1911] p-3"
          >
            <button
              type="button"
              disabled={loading}
              onClick={toggleVoiceInput}
              aria-label="Voice input"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border disabled:opacity-50 ${
                listening ? 'border-[#F15A3B] bg-[#F15A3B] text-[#292522]' : 'border-[#FFF3DF]/15 bg-[#1B100B] text-[#FFF3DF]'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              placeholder={lang === 'ar' ? 'اطلب وصفتك بالمصري أو الإنجليزي...' : 'Ask in English or Arabic (e.g. "عايز برجر سبايسي")...'}
              data-testid="ai-chef-input"
              className="h-10 flex-1 rounded-xl border border-[#FFF3DF]/15 bg-[#1B100B] px-3 text-xs text-[#FFF3DF] placeholder:text-[#FFF3DF]/45 focus:border-[#F15A3B] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              data-testid="ai-chef-send-btn"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F15A3B] text-[#292522] disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
