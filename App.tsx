
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { User, Loader2, Sparkles, Moon, Sun, Hash, Wind, List, MessageCircle, Send, Target, RefreshCw, Palette, Anchor, Volume2, Calendar, X, Clock, Zap, Flower2, Scroll, Share2, Check, ArrowLeft, ArrowUp, Download, PlayCircle, StopCircle } from 'lucide-react';
import { BirthData, Gender, LunarDate, AppTheme } from './types';
import { getCanChiYear, getCanChiMonth, getCanChiDay, convertSolarToLunar, convertLunarToSolar, getHourCanChi, getElementByYear, getAuspiciousHours, getZodiacSign, CHI } from './utils/lunar';
import TuViChart from './components/TuViChart';
import { getInterpretation, askOracle, generateSpeech, analyzeDay } from './services/gemini';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const STORAGE_KEY = 'vmd_user_data';

const POEMS = [
  "Thịt mỡ dưa hành câu đối đỏ\nCây nêu tràng pháo bánh chưng xanh.",
  "Đa lộc đa tài đa phú quý\nĐắc thời đắc lợi đắc nhân tâm.",
  "Mỗi người có một vì sao\nChiếu soi số phận thấp cao đời người.",
  "Xuân sang cành lá đâm chồi\nPhúc tài thịnh vượng trọn đời ấm no.",
  "Bát tự định sẵn âm dương\nTu thân tích đức tỏ tường vận may.",
  "Trăng thanh sao sáng trên đầu\nMệnh trung hữu định chẳng cầu cũng nên.",
  "Số kia đã định sẵn rồi\nNhân hòa đức độ đổi dời phong ba.",
  "Tân niên hạnh phúc bình an tiến\nXuân nhật vinh hoa phú quý lai."
];

const App: React.FC = () => {
  const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  const [formData, setFormData] = useState<BirthData>(savedData || {
    name: '',
    day: new Date().getDate(),
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    hour: 12,
    minute: 0,
    gender: Gender.MALE,
  });

  const [isLunarInput, setIsLunarInput] = useState(false);
  const [focusAreas, setFocusAreas] = useState<string[]>(['Sự nghiệp', 'Tình duyên']);
  const [result, setResult] = useState<any>(null);
  const [interpretation, setInterpretation] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [currentPoem, setCurrentPoem] = useState('');
  const [tab, setTab] = useState<'chart' | 'reading' | 'oracle'>('chart');
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  
  const [oracleQuestion, setOracleQuestion] = useState('');
  const [oracleChat, setOracleChat] = useState<{ role: 'user' | 'bot', text: string }[]>([]);
  const [oracleLoading, setOracleLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState<number | string | null>(null);
  
  // PDF & Scroll State
  const [pdfExporting, setPdfExporting] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const readingContainerRef = useRef<HTMLDivElement>(null);

  const [selectedCalendarDate, setSelectedCalendarDate] = useState<{ d: number, m: number, y: number } | null>(null);
  const [calendarAnalysis, setCalendarAnalysis] = useState<string>('');
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const availableFocus = ['Sự nghiệp', 'Tình duyên', 'Sức khỏe', 'Tài lộc', 'Gia đạo', 'Con cái'];

  // Scroll handler for Reading tab
  const handleReadingScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const scrollTop = e.currentTarget.scrollTop;
    setShowScrollTop(scrollTop > 300);
  };

  const scrollToTop = () => {
    if (readingContainerRef.current) {
      readingContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const formattedInterpretation = useMemo(() => {
    if (!interpretation) return null;
    return (
      <div className="space-y-6 animate-reveal py-4 px-2">
        {interpretation.split('\n').filter(line => line.trim()).map((line, i) => {
          if (line.match(/^\d+\./) || line.startsWith('##')) {
            return (
              <h3 key={i} className="text-xl md:text-3xl font-calligraphy text-[#d32f2f] border-b-2 border-[#d32f2f]/20 pb-2 mt-8 first:mt-0 flex items-center gap-2">
                <Sparkles size={24} className="text-[#fbc02d]" />
                {line.trim().replace(/^#+\s*/, '')}
              </h3>
            );
          }
          const isListItem = line.trim().startsWith('•') || line.trim().startsWith('-') || line.trim().startsWith('*');
          if (isListItem) {
             return (
               <div key={i} className="flex gap-3 pl-4 md:pl-6 group">
                 <span className="text-[#2e7d32] mt-1.5 transition-transform group-hover:scale-125 font-bold text-xl">•</span>
                 <p className="text-base md:text-lg leading-relaxed font-traditional text-[#7f1d1d] opacity-90 group-hover:opacity-100 transition-opacity text-justify">{line.trim().replace(/^[•\-*]\s*/, '')}</p>
               </div>
             );
          }
          return (
            <p key={i} className="text-base md:text-lg leading-relaxed font-traditional text-[#7f1d1d] opacity-85 text-justify">
              {line.trim()}
            </p>
          );
        })}
      </div>
    );
  }, [interpretation]);

  // Spring Flower Rain Effect
  useEffect(() => {
    const canvas = document.getElementById('bg-canvas') as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let particles: any[] = [];
    let animationFrameId: number;
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    
    class Flower {
      x: number; y: number; size: number; speedX: number; speedY: number; 
      rotation: number; rotationSpeed: number; color: string; type: 'mai' | 'dao';
      constructor() { this.reset(true); }
      reset(initial = false) {
        this.x = Math.random() * width;
        this.y = initial ? Math.random() * height : -20;
        this.size = Math.random() * 6 + 4;
        this.speedY = Math.random() * 1.5 + 0.5;
        this.speedX = Math.random() * 2 - 1;
        this.rotation = Math.random() * 360;
        this.rotationSpeed = (Math.random() - 0.5) * 2;
        this.type = Math.random() > 0.3 ? 'mai' : 'dao';
        if (this.type === 'mai') this.color = `rgba(255, ${200 + Math.random() * 55}, 0, ${0.6 + Math.random() * 0.4})`; // Gold
        else this.color = `rgba(255, ${150 + Math.random() * 50}, ${180 + Math.random() * 75}, ${0.6 + Math.random() * 0.4})`; // Pink
      }
      update() {
        this.y += this.speedY;
        this.x += Math.sin(this.y * 0.02) + this.speedX * 0.5;
        this.rotation += this.rotationSpeed;
        if (this.y > height + 20 || this.x < -20 || this.x > width + 20) this.reset();
      }
      draw() {
        ctx!.save();
        ctx!.translate(this.x, this.y);
        ctx!.rotate((this.rotation * Math.PI) / 180);
        ctx!.fillStyle = this.color;
        ctx!.beginPath();
        for (let i = 0; i < 5; i++) {
             ctx!.rotate(Math.PI * 2 / 5);
             ctx!.ellipse(0, this.size / 2, this.size / 3, this.size, 0, 0, Math.PI * 2);
        }
        ctx!.fill();
        ctx!.beginPath(); ctx!.fillStyle = '#FFF'; ctx!.arc(0, 0, this.size / 4, 0, Math.PI * 2); ctx!.fill();
        ctx!.restore();
      }
    }

    const init = () => { particles = []; const count = width < 768 ? 30 : 60; for (let i = 0; i < count; i++) particles.push(new Flower()); };
    const loop = () => { ctx.clearRect(0, 0, width, height); particles.forEach((p: any) => { p.update(); p.draw(); }); animationFrameId = requestAnimationFrame(loop); };
    const handleResize = () => { width = canvas.width = window.innerWidth; height = canvas.height = window.innerHeight; init(); };
    window.addEventListener('resize', handleResize); init(); loop();
    return () => { window.removeEventListener('resize', handleResize); cancelAnimationFrame(animationFrameId); };
  }, []);

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(formData)); }, [formData]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [oracleChat]);
  useEffect(() => {
    if (loading) {
      setCurrentPoem(POEMS[Math.floor(Math.random() * POEMS.length)]);
      const interval = setInterval(() => { setCurrentPoem(POEMS[Math.floor(Math.random() * POEMS.length)]); }, 3500);
      return () => clearInterval(interval);
    }
  }, [loading]);

  const decodeBase64 = (base64: string) => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
    return bytes;
  };

  const decodeAudioData = async (data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> => {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
    return buffer;
  };

  const handleSpeak = async (text: string, id: number | string) => {
    if (isSpeaking === id) {
        setIsSpeaking(null);
        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }
        return;
    }
    
    if (isSpeaking !== null) return; // Busy
    setIsSpeaking(id);
    
    try {
      const textToSpeak = text.length > 500 ? text.substring(0, 500) + "..." : text;
      
      const base64Audio = await generateSpeech(textToSpeak);
      if (!base64Audio) throw new Error("No audio data");
      
      if (audioContextRef.current) {
         audioContextRef.current.close();
      }
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      const ctx = audioContextRef.current;
      const audioData = decodeBase64(base64Audio);
      const audioBuffer = await decodeAudioData(audioData, ctx, 24000, 1);
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.onended = () => setIsSpeaking(null);
      source.start();
    } catch (error) { console.error("TTS Error:", error); setIsSpeaking(null); }
  };

  const handleShare = async () => {
    if (!interpretation) return;
    const shareData = { title: 'Vận Mệnh Đồ', text: `Luận giải lá số tử vi cho ${formData.name}:\n\n${interpretation.substring(0, 200)}...\n\nXem chi tiết tại Vận Mệnh Đồ.`, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(shareData);
      else { await navigator.clipboard.writeText(shareData.text); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch (err) { console.error('Error sharing:', err); }
  };

  const handleExportPDF = async () => {
    if (!result || !interpretation) return;
    setPdfExporting(true);
    await new Promise(resolve => setTimeout(resolve, 500));
    const element = document.getElementById('pdf-export-container');
    if (!element) { setPdfExporting(false); return; }
    try {
        const canvas = await html2canvas(element, { scale: 1.5, useCORS: true, backgroundColor: '#ffffff' });
        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const imgWidth = pdfWidth;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        let heightLeft = imgHeight;
        let position = 0;
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
        while (heightLeft > 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
            heightLeft -= pdfHeight;
        }
        pdf.save(`TuVi_${formData.name}_${new Date().getFullYear()}.pdf`);
    } catch (err) { console.error("PDF Export failed", err); alert("Có lỗi khi xuất PDF. Vui lòng thử lại."); } finally { setPdfExporting(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTab('chart');
    setOracleChat([]);
    setTimeout(async () => {
      let solar = { day: formData.day, month: formData.month, year: formData.year };
      let lunar = isLunarInput ? { day: formData.day, month: formData.month, year: formData.year, isLeap: false } : convertSolarToLunar(formData.day, formData.month, formData.year);
      if (isLunarInput) solar = convertLunarToSolar(lunar.day, lunar.month, lunar.year);
      
      const dayCanChi = getCanChiDay(solar.day, solar.month, solar.year);
      const lunarData: LunarDate = {
        ...lunar,
        canChiYear: getCanChiYear(lunar.year),
        canChiMonth: getCanChiMonth(lunar.month, lunar.year),
        canChiDay: dayCanChi,
        canChiHour: getHourCanChi(formData.hour, dayCanChi),
      };

      const birthResult = { ...formData, day: solar.day, month: solar.month, year: solar.year, lunar: lunarData, element: getElementByYear(lunar.year) };
      setResult(birthResult);
      const readingRaw = await getInterpretation(formData, lunarData, isLunarInput, focusAreas);
      setInterpretation(readingRaw.replace(/\*\*/g, '').replace(/\*/g, '•').trim());
      setLoading(false);
    }, 2800);
  };

  const handleAskOracle = async () => {
    if (!oracleQuestion.trim() || !result || oracleLoading) return;
    const q = oracleQuestion;
    setOracleQuestion('');
    setOracleChat(prev => [...prev, { role: 'user', text: q }]);
    setOracleLoading(true);
    const response = await askOracle(result, q, interpretation);
    setOracleChat(prev => [...prev, { role: 'bot', text: response.replace(/\*\*/g, '') }]);
    setOracleLoading(false);
  };

  const handleSelectCalendarDate = async (d: number, m: number, y: number) => {
    setSelectedCalendarDate({ d, m, y });
    setCalendarLoading(true);
    const lunar = convertSolarToLunar(d, m, y);
    const analysis = await analyzeDay(d, m, y, lunar.day, lunar.month);
    setCalendarAnalysis(analysis);
    setCalendarLoading(false);
  };

  const toggleFocus = (area: string) => {
    setFocusAreas(prev => prev.includes(area) ? prev.filter(a => a !== area) : [...prev, area]);
  };

  const LunarCalendarView = () => {
    const today = new Date();
    const calendarDays = useMemo(() => {
        const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).getDay();
        const days = [];
        for (let i = 0; i < firstDay; i++) days.push(null);
        for (let i = 1; i <= daysInMonth; i++) {
             const lunar = convertSolarToLunar(i, today.getMonth() + 1, today.getFullYear());
             days.push({ day: i, lunar });
        }
        return days;
    }, []);

    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-3xl bg-white/40 animate-reveal overflow-y-auto">
        <div className="glass rounded-[1rem] w-full max-w-5xl p-6 md:p-12 border-2 border-[#d32f2f] shadow-2xl relative flex flex-col lg:flex-row gap-8 bg-[#fffde7]">
          <button onClick={() => setIsCalendarOpen(false)} className="absolute top-6 right-6 p-2 rounded-full hover:bg-black/5 transition-all text-[#d32f2f] z-10"><X size={28}/></button>
          
          <div className="lg:w-2/3">
            <h2 className="text-4xl font-calligraphy text-[#d32f2f] mb-8 text-center flex items-center justify-center gap-4 drop-shadow-sm">
              <Calendar className="text-[#d32f2f]" size={32}/>
              LỊCH VẠN NIÊN
            </h2>
            <div className="text-center mb-6">
              <p className="text-xl font-traditional font-bold text-[#2e7d32] border-b-2 border-[#d32f2f] inline-block pb-2">Tháng {today.getMonth() + 1} Năm {today.getFullYear()}</p>
            </div>
            <div className="grid grid-cols-7 gap-2 md:gap-4">
              {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(d => (
                <div key={d} className="text-center text-[12px] font-bold text-[#d32f2f] py-2 uppercase tracking-widest">{d}</div>
              ))}
              {calendarDays.map((item, i) => {
                if (item === null) return <div key={`empty-${i}`} className="p-2" />;
                const { day: d, lunar } = item;
                const isToday = d === today.getDate();
                const isSelected = selectedCalendarDate?.d === d;
                return (
                  <div key={d} 
                    onClick={() => handleSelectCalendarDate(d, today.getMonth() + 1, today.getFullYear())}
                    className={`p-2 md:p-4 rounded-lg flex flex-col items-center justify-center relative transition-all cursor-pointer group hover:bg-white duration-300 border ${isToday ? 'bg-white border-[#d32f2f] shadow-lg' : isSelected ? 'bg-white border-[#fbc02d]' : 'bg-[#fffde7] border-transparent hover:border-[#fbc02d]/50'}`}>
                    <span className={`text-base md:text-xl font-black font-traditional ${isToday ? 'text-[#d32f2f]' : 'text-[#2e7d32] opacity-80'}`}>{d}</span>
                    <span className="text-[10px] font-bold opacity-60 text-[#2e7d32]">{lunar.day}/{lunar.month}</span>
                  </div>
                );
              })}
            </div>
            <button 
                onClick={() => setIsCalendarOpen(false)}
                className="mt-6 w-full md:hidden flex items-center justify-center gap-2 py-3 bg-[#d32f2f] text-white font-bold uppercase tracking-widest rounded shadow-md active:scale-95 transition-all"
            >
                <ArrowLeft size={16} /> Quay Lại
            </button>
          </div>

          <div className="lg:w-1/3 border-l-2 border-[#d32f2f]/10 pl-0 lg:pl-8 pt-8 lg:pt-0">
            {selectedCalendarDate ? (
              <div className="space-y-6 animate-reveal">
                <div className="pb-4 border-b border-[#d32f2f]/20">
                   <h3 className="text-3xl font-calligraphy text-[#d32f2f] text-center mb-2">Chi Tiết Ngày</h3>
                   <div className="text-center">
                     <p className="text-xs opacity-60 font-bold tracking-widest uppercase mt-1 text-[#2e7d32]">Dương Lịch: {selectedCalendarDate.d}/{selectedCalendarDate.m}/{selectedCalendarDate.y}</p>
                   </div>
                   {(() => {
                     const lunar = convertSolarToLunar(selectedCalendarDate.d, selectedCalendarDate.m, selectedCalendarDate.y);
                     const chi = getCanChiDay(selectedCalendarDate.d, selectedCalendarDate.m, selectedCalendarDate.y).split(' ')[1];
                     const ausHours = getAuspiciousHours(chi);
                     return (
                       <div className="mt-6 space-y-4 bg-white/50 p-4 rounded-xl border border-[#d32f2f]/10 shadow-sm">
                         <div className="flex items-center gap-3">
                           <Moon size={20} className="text-[#d32f2f]" />
                           <p className="text-sm font-bold font-traditional text-[#2e7d32]">Âm lịch: <span className="text-[#d32f2f] text-lg ml-1">{lunar.day}/{lunar.month}</span> <br/><span className="text-xs opacity-60 uppercase tracking-wider">{getCanChiYear(lunar.year)}</span></p>
                         </div>
                         <div className="space-y-2 pt-2 border-t border-[#d32f2f]/10">
                           <p className="text-xs font-black opacity-50 uppercase tracking-widest flex items-center gap-2 text-[#2e7d32]"><Clock size={14}/> Giờ Hoàng Đạo</p>
                           <div className="flex flex-wrap gap-2">
                             {ausHours.map(h => (
                               <span key={h} className="px-2 py-1 bg-[#d32f2f]/5 text-[#d32f2f] text-[10px] font-black rounded border border-[#d32f2f]/20">{h}</span>
                             ))}
                           </div>
                         </div>
                       </div>
                     );
                   })()}
                </div>

                <div className="bg-[#fbc02d]/5 p-4 rounded-xl border border-[#fbc02d]/20 space-y-4 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-2 opacity-10 text-[#d32f2f]"><Sparkles size={40}/></div>
                  <h4 className="text-sm font-black text-[#d32f2f] flex items-center gap-2 uppercase tracking-wider"><Scroll size={16}/> Lời Khuyên Cổ Nhân</h4>
                  {calendarLoading ? (
                    <div className="flex items-center gap-2 text-xs opacity-40 animate-pulse text-[#2e7d32]"><Loader2 size={12} className="animate-spin" /> Đang gieo quẻ...</div>
                  ) : (
                    <div className="text-xs font-medium leading-relaxed space-y-4 font-traditional text-[#2e7d32]">
                      {calendarAnalysis.split('|').map((part, pi) => {
                        const [label, content] = part.split(':');
                        if (!content) return <p key={pi}>{part}</p>;
                        return (
                          <div key={pi} className="space-y-1">
                            <span className="font-black opacity-50 uppercase tracking-tighter text-[9px] text-[#d32f2f]">{label.trim()}</span>
                            <p className={label.includes('Thơ') ? 'italic whitespace-pre-line text-[#d32f2f] font-calligraphy text-base border-l-2 border-[#d32f2f] pl-3 py-1' : 'opacity-90 text-justify'}>{content.trim()}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-30 p-8">
                <div className="w-20 h-20 rounded-full border-2 border-dashed border-[#d32f2f] flex items-center justify-center mb-4 animate-spin-slow">
                    <Calendar size={30} className="text-[#d32f2f]" />
                </div>
                <p className="text-base font-calligraphy text-[#2e7d32]">"Chọn ngày lành tháng tốt"</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col relative z-10 selection:bg-[#fbc02d] selection:text-white">
      
      {/* Sticky Header */}
      <header className="py-4 md:py-6 text-center sticky top-0 z-50 px-6 bg-[#fffde7]/90 backdrop-blur-xl border-b border-[#d32f2f]/10 shadow-sm transition-all duration-300">
        <div className="absolute top-4 left-4 z-50 md:hidden">
            {/* Mobile Calendar Button in Header */}
            <button 
              onClick={() => setIsCalendarOpen(true)}
              className="p-2 rounded-full glass border border-[#d32f2f]/30 text-[#d32f2f] hover:bg-[#d32f2f] hover:text-white transition-all shadow-md active:scale-95"
              title="Lịch Âm"
            >
              <Calendar size={20} />
            </button>
        </div>
        
        <div className="relative inline-block">
             <h1 className="text-4xl md:text-6xl font-calligraphy font-black text-glow-dynamic tracking-tighter leading-tight drop-shadow-sm text-[#d32f2f] transition-all">Vận Mệnh Đồ</h1>
        </div>
        
        <div className="h-[2px] w-full max-w-xs mx-auto bg-gradient-to-r from-transparent via-[#d32f2f] to-transparent opacity-50 mt-2 mb-1"></div>
        <div className="flex flex-col items-center gap-0.5">
            <p className="text-[#2e7d32] text-[10px] md:text-xs tracking-[0.4em] uppercase font-bold flex items-center justify-center gap-2 opacity-90 font-traditional">
            <span className="text-[#2e7d32] scale-75">🌿</span> KHAI MỞ THIÊN CƠ <span className="text-[#2e7d32] scale-75">🌿</span>
            </p>
            <div className="flex items-center gap-2 mt-1">
                 <User size={12} className="text-[#d32f2f] opacity-80" />
                 <p className="text-[9px] font-bold opacity-60 font-traditional text-[#2e7d32] tracking-widest">Nguyễn Thanh Tú</p>
            </div>
        </div>

        {/* Desktop Calendar Button in Header */}
        <button 
              onClick={() => setIsCalendarOpen(true)}
              className="absolute top-1/2 right-6 -translate-y-1/2 hidden md:flex items-center gap-2 px-4 py-2 rounded-full glass border border-[#d32f2f]/30 text-[#d32f2f] hover:bg-[#d32f2f] hover:text-white transition-all shadow-md group"
        >
              <Calendar size={18} />
              <span className="text-xs font-bold uppercase tracking-widest">Lịch Âm</span>
        </button>
      </header>

      <main className="flex-grow container mx-auto px-4 md:px-8 max-w-[1200px] pb-24 mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* LEFT PANEL: Form & Controls */}
          <div className="lg:col-span-5 h-full">
            <div className="glass tet-border rounded-[4px] p-6 md:p-8 relative overflow-hidden group h-full bg-[#fffde7]">
              <div className="absolute top-0 right-0 opacity-10 pointer-events-none">
                 <svg width="100" height="100" viewBox="0 0 24 24" fill="currentColor" className="text-[#2e7d32]"><path d="M12 2C13.1 2 14 2.9 14 4V6C14 7.1 13.1 8 12 8C10.9 8 10 7.1 10 6V4C10 2.9 10.9 2 12 2M12 22C10.9 22 10 21.1 10 20V18C10 16.9 10.9 16 12 16C13.1 16 14 16.9 14 18V20C14 21.1 13.1 22 12 22M12 14C10.9 14 10 13.1 10 12V10C10 8.9 10.9 8 12 8C13.1 8 14 8.9 14 10V12C14 13.1 13.1 14 12 14Z" /></svg>
              </div>

              <div className="flex items-center justify-between mb-8 border-b-2 border-[#d32f2f]/10 pb-6 relative">
                <div className="flex items-center gap-4">
                     <div className="relative z-10 p-2 rounded-full border-2 border-[#d32f2f] shadow-lg bg-white">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8 text-[#d32f2f]">
                             <circle cx="12" cy="12" r="10" />
                             <path d="M12 2a5 5 0 0 1 5 5 5 5 0 0 1-5 5v0a5 5 0 0 0-5 5 5 5 0 0 0 5 5" />
                             <circle cx="12" cy="7" r="1" fill="currentColor" stroke="none" />
                             <circle cx="12" cy="17" r="1" fill="currentColor" stroke="none" />
                        </svg>
                     </div>
                     <div className="relative z-10">
                       <h2 className="text-2xl font-calligraphy font-black text-[#d32f2f] tracking-tight">Bát Tự Trụ</h2>
                       <p className="text-[9px] text-[#2e7d32] tracking-[0.2em] uppercase font-bold mt-0.5 opacity-60 font-traditional">Tinh hoa lý số phương Đông</p>
                     </div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
                <div className="space-y-2">
                  <label className="block text-[10px] font-bold text-[#2e7d32] opacity-70 uppercase tracking-widest ml-1 font-traditional">Họ Tên Đương Số</label>
                  <input type="text" required className="w-full input-3d px-5 py-4 rounded-none border-l-4 border-l-[#d32f2f] outline-none text-xl font-calligraphy tracking-wide bg-white" placeholder="Nhập danh tính..." value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                </div>

                <div className="p-1 bg-white border border-[#d32f2f]/20 flex gap-1 shadow-sm">
                    <button type="button" onClick={() => setIsLunarInput(false)} className={`flex-1 py-2 text-[10px] font-bold tracking-widest transition-all uppercase font-traditional ${!isLunarInput ? 'bg-[#d32f2f] text-white shadow-md' : 'text-[#d32f2f] opacity-50'}`}>Dương Lịch</button>
                    <button type="button" onClick={() => setIsLunarInput(true)} className={`flex-1 py-2 text-[10px] font-bold tracking-widest transition-all uppercase font-traditional ${isLunarInput ? 'bg-[#d32f2f] text-white shadow-md' : 'text-[#d32f2f] opacity-50'}`}>Âm Lịch</button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {availableFocus.map(area => (
                    <button key={area} type="button" onClick={() => toggleFocus(area)} className={`px-4 py-1.5 text-[10px] font-bold tracking-wider border transition-all font-traditional uppercase ${focusAreas.includes(area) ? 'bg-[#d32f2f]/10 border-[#d32f2f] text-[#d32f2f] shadow-sm' : 'bg-white border-black/10 text-[#2e7d32] opacity-60'}`}>{area}</button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {['day', 'month', 'year'].map(f => (
                    <div key={f} className="space-y-1">
                      <label className="text-[9px] font-bold uppercase opacity-50 ml-1 font-traditional text-[#2e7d32]">{f === 'day' ? 'Ngày' : f === 'month' ? 'Tháng' : 'Năm'}</label>
                      <input type="number" className="w-full input-3d py-3 rounded-none text-center text-lg font-bold bg-white border-b-2 border-b-[#d32f2f] border-t-0 border-x-0 focus:border-b-[#fbc02d]" value={(formData as any)[f]} onChange={(e) => setFormData({ ...formData, [f]: parseInt(e.target.value) || 1 })} />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label className="text-[9px] font-bold uppercase opacity-50 ml-1 font-traditional text-[#2e7d32]">Giới Tính</label>
                    <div className="p-1 bg-white border border-[#d32f2f]/20 flex gap-1 shadow-sm">
                        <button type="button" onClick={() => setFormData({ ...formData, gender: Gender.MALE })} className={`flex-1 py-2 text-[9px] font-bold transition-all uppercase ${formData.gender === Gender.MALE ? 'bg-[#d32f2f] text-white' : 'text-[#d32f2f] opacity-50'}`}>NAM</button>
                        <button type="button" onClick={() => setFormData({ ...formData, gender: Gender.FEMALE })} className={`flex-1 py-2 text-[9px] font-bold transition-all uppercase ${formData.gender === Gender.FEMALE ? 'bg-[#d32f2f] text-white' : 'text-[#d32f2f] opacity-50'}`}>NỮ</button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[9px] font-bold uppercase opacity-50 ml-1 font-traditional text-[#2e7d32]">Giờ Sinh</label>
                    <div className="flex gap-1">
                        <input type="number" className="w-1/2 input-3d py-2 rounded-none text-center text-base font-bold bg-white border border-[#d32f2f]/30" value={formData.hour} onChange={(e) => setFormData({ ...formData, hour: parseInt(e.target.value) || 0 })} />
                        <input type="number" className="w-1/2 input-3d py-2 rounded-none text-center text-base font-bold bg-white border border-[#d32f2f]/30" value={formData.minute} onChange={(e) => setFormData({ ...formData, minute: parseInt(e.target.value) || 0 })} />
                    </div>
                  </div>
                </div>

                <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-[#d32f2f] to-[#b71c1c] hover:to-[#ff1744] text-white font-black py-4 border-2 border-[#fbc02d] shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-3 text-lg tracking-[0.2em] uppercase group mt-6 font-traditional relative overflow-hidden rounded-sm">
                  <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/wood-pattern.png')] opacity-30"></div>
                  <span className="relative z-10 flex items-center gap-2">{loading ? <RefreshCw className="animate-spin" size={20} /> : <Zap size={20} className="animate-pulse" />} LẬP LÁ SỐ</span>
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT PANEL: Results */}
          <div className="lg:col-span-7 flex flex-col h-full">
            {!result && !loading ? (
              <div className="flex flex-col items-center justify-center glass rounded-[4px] p-10 text-center border-2 border-[#d32f2f]/10 relative overflow-hidden shadow-lg flex-grow h-full bg-[#fffde7]">
                <div className="opacity-10 absolute inset-0 flex items-center justify-center">
                    <svg viewBox="0 0 100 100" className="w-96 h-96 animate-spin-slow text-[#d32f2f] fill-current opacity-20">
                         <path d="M50 10 L60 30 L40 30 Z" transform="rotate(0 50 50)" />
                         <path d="M50 10 L60 30 L40 30 Z" transform="rotate(45 50 50)" />
                         <path d="M50 10 L60 30 L40 30 Z" transform="rotate(90 50 50)" />
                         <path d="M50 10 L60 30 L40 30 Z" transform="rotate(135 50 50)" />
                         <path d="M50 10 L60 30 L40 30 Z" transform="rotate(180 50 50)" />
                         <path d="M50 10 L60 30 L40 30 Z" transform="rotate(225 50 50)" />
                         <path d="M50 10 L60 30 L40 30 Z" transform="rotate(270 50 50)" />
                         <path d="M50 10 L60 30 L40 30 Z" transform="rotate(315 50 50)" />
                    </svg>
                </div>
                <Sparkles size={60} className="text-[#fbc02d] opacity-80 animate-pulse mb-6 relative z-10" />
                <h2 className="text-4xl font-calligraphy font-black text-[#d32f2f] mb-4 relative z-10">Mệnh Bàn Khai Mở</h2>
                <p className="opacity-70 max-w-xs leading-relaxed text-xl font-traditional italic relative z-10 text-[#2e7d32]">"Thiên thời, Địa lợi, Nhân hòa"</p>
              </div>
            ) : loading ? (
              <div className="flex flex-col items-center justify-center glass rounded-[4px] p-10 text-center shadow-lg animate-reveal flex-grow h-full bg-[#fffde7]">
                <div className="relative mb-8">
                    <div className="absolute inset-0 bg-[#fbc02d] blur-2xl opacity-20 animate-pulse"></div>
                    <img src="https://www.svgrepo.com/show/305372/yin-yang.svg" className="w-24 h-24 animate-spin-slow opacity-80" style={{filter: 'sepia(1) hue-rotate(-50deg) saturate(3)'}} />
                </div>
                <h2 className="text-4xl font-calligraphy font-black text-[#d32f2f] mb-4 animate-pulse">Tinh Hà Hội Tụ...</h2>
                <div className="mt-8 opacity-80 italic text-xl whitespace-pre-line leading-relaxed max-w-md border-t border-[#d32f2f]/30 pt-8 animate-reveal font-traditional text-[#2e7d32]" key={currentPoem}>
                    {currentPoem}
                </div>
              </div>
            ) : (
              <div className="flex flex-col flex-grow h-full space-y-6">
                <div className="flex bg-[#fef2f2] p-1 rounded-none border border-[#d32f2f]/30 shadow-lg shrink-0">
                  {['chart', 'reading', 'oracle'].map((t) => (
                    <button key={t} onClick={() => setTab(t as any)} className={`flex-1 py-3 text-[10px] md:text-xs font-bold tracking-widest transition-all uppercase font-traditional ${tab === t ? 'bg-[#d32f2f] text-white shadow-md' : 'text-[#d32f2f] opacity-60 hover:opacity-100'}`}>{t === 'chart' ? 'LÁ SỐ' : t === 'reading' ? 'LUẬN GIẢI' : 'VẤN ĐẠO'}</button>
                  ))}
                </div>

                <div className="flex-grow flex flex-col overflow-hidden relative">
                  {tab === 'chart' && (
                      <div className="overflow-auto custom-scrollbar h-full" id="chart-container-view">
                          <TuViChart data={result} />
                          {/* Export button specifically for chart view if needed, but the main export is better */}
                          <div className="text-center py-4 flex items-center justify-center gap-4">
                             <button onClick={() => handleSpeak(`Đây là lá số tử vi của ${formData.name}, sinh năm ${result.lunar.canChiYear}. Mệnh ${result.element}.`, 'chart_summary')} className={`inline-flex items-center gap-2 px-4 py-2 bg-[#fbc02d] text-white font-bold uppercase text-xs rounded hover:bg-[#f9a825] transition-all ${isSpeaking === 'chart_summary' ? 'animate-pulse' : ''}`}>
                                 <Volume2 size={16}/> Đọc Tóm Tắt
                             </button>
                             <button onClick={handleExportPDF} disabled={pdfExporting} className="inline-flex items-center gap-2 px-4 py-2 bg-[#2e7d32] text-white font-bold uppercase text-xs rounded hover:bg-[#1b5e20] transition-all">
                                 {pdfExporting ? <Loader2 className="animate-spin" size={16}/> : <Download size={16}/>} Xuất File PDF
                             </button>
                          </div>
                      </div>
                  )}
                  {tab === 'reading' && (
                    <div 
                        className="overflow-y-auto custom-scrollbar pr-2 h-full glass bg-white/80 border-[#d32f2f]/20 p-6 rounded-[4px] font-traditional relative"
                        ref={readingContainerRef}
                        onScroll={handleReadingScroll}
                    >
                        <div className="flex justify-end gap-2 absolute top-4 right-4 z-20">
                            <button 
                                onClick={() => handleSpeak(interpretation, 'reading_main')}
                                className={`p-2 rounded-full glass border border-[#fbc02d]/30 hover:bg-[#fbc02d] hover:text-white transition-all group text-[#f9a825] ${isSpeaking === 'reading_main' ? 'animate-pulse bg-[#fbc02d] text-white' : ''}`}
                                title="Đọc luận giải"
                            >
                                {isSpeaking === 'reading_main' ? <StopCircle size={18} /> : <Volume2 size={18} />}
                            </button>
                            <button 
                                onClick={handleExportPDF} 
                                className="p-2 rounded-full glass border border-[#2e7d32]/30 hover:bg-[#2e7d32] hover:text-white transition-all group text-[#2e7d32]"
                                title="Xuất PDF"
                            >
                                {pdfExporting ? <Loader2 className="animate-spin" size={18}/> : <Download size={18}/>}
                            </button>
                            <button 
                              onClick={handleShare}
                              className="p-2 rounded-full glass border border-[#d32f2f]/30 hover:bg-[#d32f2f] hover:text-white transition-all group text-black"
                              title="Chia sẻ kết quả"
                            >
                              {copied ? <Check size={18} /> : <Share2 size={18} />}
                            </button>
                        </div>
                        
                        <div id="reading-content-view">
                            {formattedInterpretation}
                        </div>
                        
                        {/* Back To Top Button */}
                        <div className={`fixed bottom-24 right-6 transition-all duration-300 transform ${showScrollTop ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0 pointer-events-none'}`}>
                           <button 
                               onClick={scrollToTop}
                               className="p-3 rounded-full bg-[#fbc02d] text-white shadow-xl hover:bg-[#f9a825] hover:scale-110 transition-all border-2 border-white"
                               title="Lên đầu trang"
                           >
                               <ArrowUp size={20} strokeWidth={3} />
                           </button>
                        </div>
                    </div>
                  )}
                  {tab === 'oracle' && (
                    <div className="glass rounded-[4px] p-6 md:p-8 flex flex-col border border-[#d32f2f]/20 shadow-xl relative overflow-hidden h-full flex-grow bg-white/80">
                      <div className="flex-grow overflow-y-auto space-y-8 pr-4 custom-scrollbar mb-6">
                        {oracleChat.length === 0 && <p className="text-center opacity-50 italic text-2xl py-20 font-calligraphy text-[#d32f2f]">"Hữu duyên thiên lý năng tương ngộ..."</p>}
                        {oracleChat.map((msg, i) => (
                          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`relative max-w-[90%] p-5 md:p-6 rounded-none text-sm md:text-lg font-medium leading-relaxed shadow-lg font-traditional border ${msg.role === 'user' ? 'bg-[#fef2f2] border-[#d32f2f]/40 text-black rounded-tl-xl rounded-br-xl' : 'bg-white border-black/10 text-black rounded-tr-xl rounded-bl-xl'}`}>
                              <div className="whitespace-pre-wrap">{msg.text}</div>
                              {msg.role === 'bot' && (
                                <button 
                                  onClick={() => handleSpeak(msg.text, i)}
                                  disabled={isSpeaking !== null && isSpeaking !== i}
                                  className={`absolute -bottom-4 -right-4 p-2 rounded-full glass border border-[#d32f2f]/30 transition-all hover:scale-110 shadow-lg bg-white ${isSpeaking === i ? 'animate-pulse text-[#d32f2f]' : 'text-gray-400 hover:text-[#d32f2f]'}`}
                                >
                                  <Volume2 size={16} />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                        {oracleLoading && <div className="w-12 h-8 bg-[#d32f2f]/20 rounded animate-pulse ml-4"></div>}
                        <div ref={chatEndRef} />
                      </div>
                      <div className="flex gap-0 p-1 bg-white border border-[#d32f2f]/30 mt-auto shrink-0 relative shadow-inner">
                        <input type="text" value={oracleQuestion} onChange={(e) => setOracleQuestion(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleAskOracle()} placeholder="Nhập câu hỏi..." className="flex-grow bg-transparent px-4 py-3 outline-none font-bold text-base md:text-lg font-traditional text-black placeholder-gray-400" />
                        <button onClick={handleAskOracle} disabled={!oracleQuestion.trim() || oracleLoading} className="bg-[#d32f2f] text-white px-6 hover:bg-[#b71c1c] transition-all disabled:opacity-30 font-bold uppercase tracking-widest text-xs">Gửi</button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {isCalendarOpen && <LunarCalendarView />}

      <footer className="py-8 mt-12 border-t border-[#d32f2f]/20 bg-white/80 backdrop-blur-3xl relative overflow-hidden">
        <div className="container mx-auto px-8 flex flex-col md:flex-row items-center justify-between text-black text-[10px] font-bold opacity-60">
          <p className="tracking-[0.3em] uppercase font-traditional">© 2025 THIÊN CƠ THẦN BÍ</p>
          <div className="mt-4 md:mt-0 flex items-center gap-3">
             <img src="https://www.svgrepo.com/show/305372/yin-yang.svg" className="w-4 h-4 opacity-50" />
          </div>
        </div>
      </footer>

      {/* Hidden Container for PDF Export */}
      {pdfExporting && result && (
        <div id="pdf-export-container">
           <div className="text-center mb-8 border-b-2 border-[#d32f2f] pb-4">
               <h1 className="text-4xl font-calligraphy text-[#d32f2f] mb-2">Vận Mệnh Đồ - Luận Giải</h1>
               <p className="text-sm font-bold uppercase text-gray-600">Họ tên: {formData.name} • {formData.year} ({result.lunar.canChiYear})</p>
           </div>
           
           <div className="mb-8">
               <h2 className="text-2xl font-black text-[#d32f2f] mb-4 uppercase tracking-wider border-l-4 border-[#2e7d32] pl-3">I. Lá Số Tử Vi</h2>
               <div className="transform scale-90 origin-top-left">
                  <TuViChart data={result} />
               </div>
           </div>
           
           <div className="mt-8">
               <h2 className="text-2xl font-black text-[#d32f2f] mb-4 uppercase tracking-wider border-l-4 border-[#2e7d32] pl-3">II. Luận Giải Chi Tiết</h2>
               <div className="text-justify font-serif text-sm leading-relaxed">
                   {formattedInterpretation}
               </div>
           </div>
           
           <div className="mt-12 text-center text-xs text-gray-400 border-t pt-4">
               <p>Được tạo bởi Vận Mệnh Đồ - Ứng dụng AI Huyền Học</p>
           </div>
        </div>
      )}

    </div>
  );
};

export default App;
