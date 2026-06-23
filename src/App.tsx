/// <reference types="vite/client" />
import React, { useState, useEffect, useRef } from "react";
import { 
  Sparkles, 
  Cake, 
  Heart, 
  Send, 
  Volume2, 
  VolumeX, 
  Music, 
  Settings, 
  CheckCircle, 
  AlertCircle, 
  Calendar, 
  ArrowRight, 
  Smile, 
  RefreshCw,
  Info
} from "lucide-react";

// ============================================================================
// KONFIGURASI TELEGRAM (Aman & Diambil otomatis dari Environment Variables)
// ============================================================================
// Token & Chat ID diambil secara aman dari Environment Variables (Vercel)
const TELEGRAM_BOT_TOKEN_DEFAULT = (import.meta.env.VITE_TELEGRAM_BOT_TOKEN || "").trim(); 
const TELEGRAM_CHAT_ID_DEFAULT = (import.meta.env.VITE_TELEGRAM_CHAT_ID || "").trim();
// ============================================================================

// Pilihan Lagu Latar Belakang (Acoustic Guitar/Lofi Calming Track)
const BACKGROUND_MUSIC_URL = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3";

// Daun Botani SVG untuk efek melayang
interface LeafParticle {
  id: number;
  x: number; // persentase horizontal
  delay: number; // detik delay
  duration: number; // detik durasi
  scale: number; // ukuran skala
  rotationSpeed: number; // kecepatan putar
  type: number; // tipe bentuk daun
}

export default function App() {
  // --- STATE ---
  const [isOpen, setIsOpen] = useState(false); // Membuka surat / envelope
  const [isPlaying, setIsPlaying] = useState(false); // Mengendalikan musik
  const [activeMessageIndex, setActiveMessageIndex] = useState(0); // Carousel pesan
  
  // State Form Telegram
  const [senderName, setSenderName] = useState("");
  const [messageText, setMessageText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [showSecretApology, setShowSecretApology] = useState(false);

  // Konfigurasi Kredensial via Drawer untuk testing yang mudah
  const [showConfig, setShowConfig] = useState(false);
  const [botToken, setBotToken] = useState(() => {
    try {
      return localStorage.getItem("alin_bot_token") || TELEGRAM_BOT_TOKEN_DEFAULT;
    } catch (e) {
      console.warn("localStorage is disabled or blocked in this environment:", e);
      return TELEGRAM_BOT_TOKEN_DEFAULT;
    }
  });
  const [chatId, setChatId] = useState(() => {
    try {
      return localStorage.getItem("alin_chat_id") || TELEGRAM_CHAT_ID_DEFAULT;
    } catch (e) {
      console.warn("localStorage is disabled or blocked in this environment:", e);
      return TELEGRAM_CHAT_ID_DEFAULT;
    }
  });

  // Background floating particles state
  const [leaves, setLeaves] = useState<LeafParticle[]>([]);
  
  // Vanta.js Clouds Background Ref & State
  const vantaRef = useRef<HTMLDivElement>(null);
  const vantaEffectRef = useRef<any>(null);

  // Refs untuk Audio Player
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // --- INISIALISASI VANTA CLOUDS & PARTIKEL ---
  useEffect(() => {
    // Generate 25 partikel daun sage melayang yang acak & natural
    const generatedLeaves: LeafParticle[] = Array.from({ length: 25 }).map((_, i) => ({
      id: i,
      x: Math.random() * 95, // sebaran horizontal
      delay: Math.random() * 12,
      duration: 12 + Math.random() * 10, // waktu mengapung lambat
      scale: 0.5 + Math.random() * 1.2,
      rotationSpeed: 10 + Math.random() * 30,
      type: Math.floor(Math.random() * 3) + 1
    }));
    setLeaves(generatedLeaves);

    // Initialize Vanta.js Clouds background dynamically once files load
    let checkVantaLoaded = setInterval(() => {
      if ((window as any).VANTA && (window as any).VANTA.CLOUDS && vantaRef.current) {
        clearInterval(checkVantaLoaded);
        try {
          vantaEffectRef.current = (window as any).VANTA.CLOUDS({
            el: vantaRef.current,
            mouseControls: true,
            touchControls: true,
            gyroControls: false,
            minHeight: 200.00,
            minWidth: 200.00,
            // A beautiful dynamic palette blending sage shades with sweet golden sun highlights:
            skyColor: 0x1d2922, // Dark forest slate twilight
            cloudColor: 0x98b88a, // Soft sage green clouds
            cloudShadowColor: 0x101a15, // Darker shadow density
            sunColor: 0xd98b59, // Radiant terracotta sun
            sunGlazeColor: 0xede8dc,  // Bright cream ray hue
            sunlightColor: 0xe8e2d5 // Soft amber ambient light
          });
        } catch (e) {
          console.warn("VANTA CLOUDS failed to initialize:", e);
        }
      }
    }, 100);

    return () => {
      clearInterval(checkVantaLoaded);
      if (vantaEffectRef.current) {
        try {
          vantaEffectRef.current.destroy();
        } catch (err) {
          console.warn("Failed to destroy Vanta effect:", err);
        }
      }
    };
  }, []);

  // --- AUDIO LOGIC ---
  useEffect(() => {
    try {
      if (typeof window !== "undefined" && typeof Audio !== "undefined") {
        audioRef.current = new Audio(BACKGROUND_MUSIC_URL);
        audioRef.current.loop = true;
        audioRef.current.volume = 0.4;
      }
    } catch (e) {
      console.warn("Failed to initialize Audio (might be running in an restrictive environment):", e);
    }

    return () => {
      try {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current = null;
        }
      } catch (e) {
        console.warn("Failed to pause or clean up Audio:", e);
      }
    };
  }, []);

  const toggleMusic = () => {
    try {
      if (!audioRef.current && typeof Audio !== "undefined") {
        audioRef.current = new Audio(BACKGROUND_MUSIC_URL);
        audioRef.current.loop = true;
        audioRef.current.volume = 0.4;
      }
      
      if (!audioRef.current) return;

      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              setIsPlaying(true);
            })
            .catch(err => {
              console.warn("Autoplay terhalang oleh kebijakan browser, butuh interaksi:", err);
              setIsPlaying(false);
            });
        }
      }
    } catch (e) {
      console.error("Audio playback error:", e);
    }
  };

  // Simpan Token di LocalStorage agar memudahkan developer testing langsung di UI
  const handleSaveConfig = () => {
    try {
      localStorage.setItem("alin_bot_token", botToken);
      localStorage.setItem("alin_chat_id", chatId);
    } catch (e) {
      console.warn("Saving to localStorage failed inside sandboxed iframe:", e);
    }
    setShowConfig(false);
  };

  const handleResetConfig = () => {
    try {
      localStorage.removeItem("alin_bot_token");
      localStorage.removeItem("alin_chat_id");
    } catch (e) {
      console.warn("Clearing localStorage failed inside sandboxed iframe:", e);
    }
    setBotToken(TELEGRAM_BOT_TOKEN_DEFAULT);
    setChatId(TELEGRAM_CHAT_ID_DEFAULT);
    setShowConfig(false);
  };

  // ---KIRIM PESAN KE TELEGRAM ---
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !messageText.trim()) {
      setSubmitStatus("error");
      setErrorMessage("Nama dan isi jawaban wajib diisi yaa! 😤");
      return;
    }

    setIsSending(true);
    setSubmitStatus("idle");

    const messageTemplate = `🎂 <b>Pesan Baru dari Website Ulang Tahun Alin!</b>\n\n👤 <b>Dari:</b> ${senderName.trim()}\n💬 <b>Pesan:</b> <i>${messageText.trim()}</i>`;

    // Sesuai prompt: fetch langsung ke Telegram sendMessage
    const endpoint = `https://api.telegram.org/bot${botToken}/sendMessage`;

    try {
      if (botToken === "YOUR_TELEGRAM_BOT_TOKEN" || botToken.trim() === "") {
        throw new Error("API Key Telegram belum dikonfigurasi! Harap masukkan API key asli Anda di kotak pengaturan.");
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: chatId.trim(),
          text: messageTemplate,
          parse_mode: "HTML",
        }),
      });

      const data = await response.json();

      if (response.ok && data.ok) {
        setSubmitStatus("success");
        setSenderName("");
        setMessageText("");
      } else {
        throw new Error(data.description || "Gagal mengirim pesan.");
      }
    } catch (err: any) {
      console.error(err);
      setSubmitStatus("error");
      setErrorMessage(
        err.message || "Eh ada masalah ngirimnya 😅 Coba lagi ya"
      );
    } finally {
      setIsSending(false);
    }
  };

  // Variasi Pesan Ulang Tahun Hangat & Unik untuk di-slide/cycle
  const birthdayMessages = [
    {
      label: "🍰 Realistis & Santai",
      paragraph: "Selamat ulang tahun, Alin! 🎂 Semoga hari ini jadi hari yang paling worth it buat kamu — at least lebih baik dari hari-hari melelahkan yang bikin kamu pengen langsung balik narik selimut ke kasur lagi. Jalani hari ini sesuai kecepatan kamu sendiri aja ya, ga perlu buru-buru kok!"
    },
    {
      label: "🌿 Hangat & Personal",
      paragraph: "Alin, selamat bertambah umur! 🌱 Di sekeliling semua hiruk-pikuk dunia, aku harap kamu selalu menyisakan ruang buat bernapas tenang dan mensyukuri hal-hal kecil. Semoga senyum tulus kamu selalu dapet porsi yang paling banyak tiap harinya. Kamu keren udah bertahan sejauh ini!"
    },
    {
      label: "✨ Sedikit Sentimental",
      paragraph: "HBD Alin! 💫 Semoga di tahun ini, semua energi capek dan pikiran overthinking-mu dikurangin porsinya sama semesta. Diganti dengan kedamaian, hal-hal lucu yang bikin ketawa random, serta pencapaian-pencapaian kecil yang diam-diam bikin kamu bangga sama diri sendiri!"
    }
  ];

  return (
    <div id="alin_birthday_app" className="relative min-h-screen bg-[#111c16] selection:bg-sage-light/30 selection:text-cream flex flex-col justify-between overflow-hidden">
      
      {/* 3D Interactive Live Vanta Clouds Background Canvas */}
      <div id="vanta-clouds-bg" ref={vantaRef} className="fixed inset-0 w-full h-full z-0 opacity-85" />

      {/* Decorative Overlays sitting on top of the interactive Clouds */}
      <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
        {/* Soft atmospheric gradient filters */}
        <div className="absolute top-[10%] left-[25%] w-[45rem] h-[45rem] rounded-full bg-sage-light/5 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[20%] right-[10%] w-[50rem] h-[55rem] rounded-full bg-terracotta/5 blur-[150px] pointer-events-none" />

      </div>
        
        {/* Floating Custom SVG Leaves Particles */}
        {leaves.map((leaf) => (
          <div
            key={leaf.id}
            className="absolute animate-float-leaf opacity-0 pointer-events-none"
            style={{
              left: `${leaf.x}%`,
              bottom: "-10%",
              animationDelay: `${leaf.delay}s`,
              animationDuration: `${leaf.duration}s`,
              transform: `scale(${leaf.scale})`,
            }}
          >
            {leaf.type === 1 ? (
              // Bentuk Daun Sage Klasik
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-sage opacity-75">
                <path d="M12 2C12 2 17 6.5 17 12C17 17 12 22 12 22C12 22 7 17 7 12C7 6.5 12 2 12 2Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
                <path d="M12 2V22" stroke="currentColor" strokeWidth="0.8" strokeDasharray="1 1"/>
              </svg>
            ) : leaf.type === 2 ? (
              // Ranting Kecil dengan Daun Ganda
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-sage-dark opacity-60">
                <path d="M2.5 21.5C7.5 18 13.5 15.5 21.5 14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                <path d="M12 17.5C10 15 8.5 11 10.5 9" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="0.8"/>
                <path d="M17.5 15C18 12 19.5 8 16.5 7" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="0.8"/>
              </svg>
            ) : (
              // Serpihan Star Dust Halus
              <div className="w-2.5 h-2.5 rounded-full bg-terracotta opacity-50 blur-[0.5px]" />
            )}
          </div>
        ))}

      {/* FLOATING SOUNDTRACK CONTROL BAR */}
      <div className="fixed top-4 right-4 z-50 flex items-center gap-2">
        <button
          id="music_toggle_btn"
          onClick={toggleMusic}
          className="flex items-center gap-2 px-3.5 py-2 bg-cream-light/95 hover:bg-cream border border-sage-light/40 rounded-full shadow-sm text-charcoal font-sans text-xs transition-all duration-300 hover:scale-105 active:scale-95 group"
        >
          {isPlaying ? (
            <>
              <span className="flex gap-0.5 items-end h-3 w-4">
                <span className="bg-sage h-2 w-0.5 animate-[ping_1.2s_infinite]" style={{ animationDelay: "0.1s" }}></span>
                <span className="bg-sage h-3 w-0.5 animate-[ping_1.2s_infinite]" style={{ animationDelay: "0.4s" }}></span>
                <span className="bg-sage h-1.5 w-0.5 animate-[ping_1.2s_infinite]" style={{ animationDelay: "0.2s" }}></span>
              </span>
              <Volume2 className="w-3.5 h-3.5 text-sage-dark" />
              <span className="font-medium text-[11px] text-sage-dark group-hover:text-charcoal transition-colors">Melodi Aktif</span>
            </>
          ) : (
            <>
              <VolumeX className="w-3.5 h-3.5 text-charcoal/50" />
              <span className="font-normal text-[11px] text-charcoal/70">Putar Musik</span>
            </>
          )}
        </button>

        {/* Small Admin Settings Cog to quickly customize API keys right from UI */}
        <button
          id="settings_toggle_btn"
          onClick={() => setShowConfig(!showConfig)}
          className="p-2 bg-cream-light/95 border border-sage-light/40 rounded-full shadow-sm hover:bg-cream hover:text-sage text-charcoal/60 transition-all duration-200"
          title="Atur Telegram Bot API"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* FLOATING TELEGRAM LIVE CONFIGURATION MODAL */}
      {showConfig && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/30 backdrop-blur-sm p-4 font-sans">
          <div className="w-full max-w-md bg-cream-light border border-sage/40 rounded-3xl p-6 shadow-2xl relative">
            <h3 className="font-serif text-xl text-charcoal font-bold mb-1 flex items-center gap-2">
              <Settings className="text-sage w-5 h-5" /> Config Telegram API
            </h3>
            <p className="text-xs text-charcoal/70 mb-4 leading-relaxed">
              Konfigurasi ini disimpan di browser lokal Anda. Anda dapat langsung menguji pengiriman formulir ke ponsel Anda tanpa mengedit file kode.
            </p>
            
            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-charcoal/90 mb-1">Telegram Bot Token:</label>
                <input
                  type="text"
                  value={botToken}
                  onChange={(e) => setBotToken(e.target.value)}
                  placeholder="Isi Token Bot dari @BotFather"
                  className="w-full px-3 py-2 border border-sage-light/60 rounded-xl bg-cream focus:outline-none focus:border-sage focus:ring-1 focus:ring-sage font-mono text-xs text-charcoal"
                />
              </div>

              <div>
                <label className="block font-medium text-charcoal/90 mb-1">Chat ID Penerima:</label>
                <input
                  type="text"
                  value={chatId}
                  onChange={(e) => setChatId(e.target.value)}
                  placeholder="Contoh: 7262882987"
                  className="w-full px-3 py-2 border border-sage-light/60 rounded-xl bg-cream focus:outline-none focus:border-sage focus:ring-1 focus:ring-sage font-mono text-xs text-charcoal"
                />
              </div>

              <div className="p-2.5 bg-sage/10 rounded-xl flex items-start gap-2 text-sage-dark text-[11px] leading-relaxed">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sage" />
                <span>
                  Bot Token standarnya disetel ke demo. Ganti dengan bot pribadi Anda agar notifikasinya langsung masuk ke chat Telegram Anda!
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-6">
              <button
                onClick={handleSaveConfig}
                className="flex-1 py-2.5 bg-sage text-cream-light font-medium rounded-xl hover:bg-sage-dark transition-all text-xs"
              >
                Simpan & Tutup
              </button>
              <button
                onClick={handleResetConfig}
                className="px-3.5 py-2.5 bg-charcoal/5 hover:bg-charcoal/10 text-charcoal/70 rounded-xl transition-all text-xs"
              >
                Reset Default
              </button>
            </div>
            
            <button 
              onClick={() => setShowConfig(false)}
              className="absolute top-4 right-4 text-charcoal/40 hover:text-charcoal font-bold text-sm"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* SECTION WRAPPER & HEADER */}
      <header className="relative w-full max-w-7xl mx-auto px-6 py-4 flex items-center justify-between z-10">
        <div id="app_brand" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-sage-light/20 flex items-center justify-center text-sage-light">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="font-serif font-semibold tracking-wider text-cream/90 uppercase text-xs">For Alin</span>
        </div>
        <div id="nav_date" className="flex items-center gap-2 font-mono text-[11px] text-cream/60">
          <Calendar className="w-3.5 h-3.5 text-terracotta" />
          <span>June, 2026</span>
        </div>
      </header>

      <main className="flex-grow flex items-center justify-center px-4 py-8 z-15 relative">
        
        {/* VIEW 1: ENVELOPE RITUAL (Sebelum dibuka) */}
        {!isOpen ? (
          <div 
            id="envelope_card_ritual"
            className="w-full max-w-lg bg-cream-light border border-sage-light/30 rounded-3xl shadow-xl p-8 md:p-12 text-center relative overflow-hidden transition-all duration-700 hover:shadow-2xl"
          >
            {/* Elegant Background Grid Graphics */}
            <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-sage-light via-terracotta to-sage" />
            <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full border border-sage/10" />
            <div className="absolute -bottom-10 -left-10 w-24 h-24 rounded-full border border-sage/15" />

            {/* Custom SVG Botanical Frame */}
            <div className="mx-auto w-24 h-24 flex items-center justify-center bg-cream rounded-full border border-sage-light/40 mb-6 group-hover:scale-110 transition-transform duration-500">
              <svg className="w-12 h-12 text-sage animate-[pulse_3s_infinite]" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Minimalist branch lines */}
                <path d="M50 85C50 85 50 60 50 25" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M50 65C58 60 68 62 68 62" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="M50 50C42 45 32 47 32 47" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="M50 38C58 33 65 35 65 35" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                {/* Leaf blobs */}
                <circle cx="68" cy="62" r="4" fill="currentColor" />
                <circle cx="32" cy="47" r="4" fill="currentColor" />
                <circle cx="65" cy="35" r="4" fill="currentColor" />
                <circle cx="50" cy="22" r="5" fill="currentColor" />
              </svg>
            </div>

            <span className="inline-block font-mono text-[10px] uppercase tracking-[0.25em] text-terracotta bg-terracotta/10 px-3.5 py-1 rounded-full mb-4">
              Sebuah Surat Istimewa
            </span>

            <h1 className="font-serif text-3xl md:text-4xl text-charcoal font-medium leading-tight mb-4 tracking-tight">
              Halo, Alin. ✨
            </h1>

            <p className="font-sans text-sm md:text-base text-charcoal/70 max-w-sm mx-auto leading-relaxed mb-8">
              Ada kiriman paket ucapan hangat dan rahasia kecil yang menunggumu di dalam. Klik segel di bawah untuk membuka amplopnya ya!
            </p>

            <button
              id="open_envelope_btn"
              onClick={() => {
                setIsOpen(true);
                // Auto active music on open if possible
                try {
                  if (audioRef.current) {
                    const playPromise = audioRef.current.play();
                    if (playPromise !== undefined) {
                      playPromise.then(() => {
                        setIsPlaying(true);
                      }).catch((err) => {
                        console.warn("Autoplay block:", err);
                        setIsPlaying(false);
                      });
                    }
                  }
                } catch (e) {
                  console.warn("Audio play error on envelope click:", e);
                }
              }}
              className="relative inline-flex items-center gap-3 px-8 py-4 bg-sage text-cream-light font-sans font-medium text-sm rounded-full shadow-lg hover:bg-sage-dark hover:shadow-xl hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer group"
            >
              <Heart className="w-4 h-4 fill-cream-light group-hover:animate-ping absolute -top-1 -right-1 text-terracotta" />
              <span>Buka Amplop 🎂</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
            </button>
            
            <p className="text-[10px] font-mono text-charcoal/40 mt-6 italic">
              *Direkomendasikan sambil menghidupkan volume suara
            </p>
          </div>
        ) : (
          
          /* VIEW 2: FULL CONTENT (Setelah amplop dibuka) */
          <div id="birthday_main_content" className="w-full max-w-3xl space-y-12">
            
            {/* SECTION 1 — HERO / UCAPAN UTAMA */}
            <section 
              id="hero_greeting_section" 
              className="text-center relative py-12 px-6 md:px-12 bg-cream-light border border-sage-light/20 rounded-3xl shadow-sm overflow-hidden"
              style={{
                background: "radial-gradient(ellipse at center, #F5F0E8 0%, #EDE8DC 100%)"
              }}
            >
              {/* Elegant Geometric Arc Line Background */}
              <div className="absolute inset-0 z-0 pointer-events-none opacity-40">
                <svg className="w-full h-full text-sage/40" viewBox="0 0 800 400" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="400" cy="400" r="300" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
                  <circle cx="400" cy="400" r="220" stroke="currentColor" strokeWidth="1" />
                  <circle cx="400" cy="400" r="140" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="400" y1="100" x2="400" y2="400" stroke="currentColor" strokeWidth="1" />
                  <line x1="100" y1="400" x2="700" y2="400" stroke="currentColor" strokeWidth="1" />
                </svg>
              </div>

              {/* Glowing Aura Ring decoration */}
              <div className="relative z-10 mx-auto w-24 h-24 rounded-full bg-sage-light/20 flex items-center justify-center border border-sage-light/50 shadow-inner mb-6 animate-pulse">
                <Cake className="w-10 h-10 text-sage" />
              </div>

              <div className="relative z-10 space-y-4">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.3em] text-terracotta">
                  Hari Spesialmu
                </h2>
                
                {/* Big stylized typography for "ALIN" */}
                <h1 className="font-serif text-5xl md:text-7xl font-bold tracking-tight text-charcoal relative inline-block">
                  Alin
                  <span className="absolute -bottom-1 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-sage to-transparent" />
                  <Sparkles className="absolute -top-4 -right-8 w-6 h-6 text-terracotta animate-bounce" />
                </h1>

                {/* Staggered text animation block */}
                <div className="max-w-xl mx-auto space-y-6 pt-4 text-center">
                  <p className="font-serif text-lg md:text-xl font-medium leading-relaxed italic text-charcoal/90">
                    "Selamat ulang tahun, Alin! 🎂 Semoga hari ini jadi hari yang paling menyenangkan dan berkesan..."
                  </p>
                  
                  {/* Message Cycler Card */}
                  <div className="border border-sage/10 bg-cream/40 px-5 py-4 rounded-2xl relative">
                    <p className="font-sans text-sm md:text-base text-charcoal/80 leading-relaxed italic">
                      "{birthdayMessages[activeMessageIndex].paragraph}"
                    </p>
                    
                    {/* Tiny indicators so Alin knows she can choose other messages */}
                    <div className="mt-4 flex items-center justify-center gap-2">
                      {birthdayMessages.map((msg, index) => (
                        <button
                          key={index}
                          onClick={() => setActiveMessageIndex(index)}
                          className={`px-3 py-1.5 rounded-full text-[10px] font-sans font-medium transition-all ${
                            activeMessageIndex === index 
                              ? "bg-sage text-cream-light shadow-xs" 
                              : "bg-cream-light text-charcoal/60 hover:text-charcoal hover:bg-cream border border-sage-light/20"
                          }`}
                        >
                          {msg.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Decorative side plant branch SVGs */}
              <div className="absolute left-2 bottom-2 w-16 h-16 opacity-30 text-sage">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M2 22C4 16 9 12 13 12M13 12C15 10 18 6 18 6M13 12C11 10 7 10 7 10M18 6C19 4 21 2 21 2M18 6C16 8 13 8 13 8" />
                </svg>
              </div>
              <div className="absolute right-2 bottom-2 w-16 h-16 opacity-30 text-sage scale-x-[-1]">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M2 22C4 16 9 12 13 12M13 12C15 10 18 6 18 6M13 12C11 10 7 10 7 10M18 6C19 4 21 2 21 2M18 6C16 8 13 8 13 8" />
                </svg>
              </div>
            </section>

            {/* SECTION 2 — PESAN & PERTANYAAN INTERAKTIF ATAU SURAT PERMINTAAN MAAF */}
            {!showSecretApology ? (
              <section id="interactive_form_section" className="relative group">
                
                {/* Paper shadow aesthetic mockup */}
                <div className="absolute -inset-1 rounded-3xl bg-gradient-to-tr from-sage/10 to-terracotta/10 blur-xl opacity-75 group-hover:opacity-100 transition duration-1000" />
                
                <div className="relative bg-cream-light border border-sage-light/30 rounded-3xl shadow-lg p-6 md:p-10 z-10">
                  
                  {/* Cute Letter header */}
                  <div className="flex items-center justify-between border-b border-sage-light/20 pb-4 mb-6">
                    <div className="flex items-center gap-2 text-sage-dark">
                      <div className="w-2.5 h-2.5 rounded-full bg-terracotta" />
                      <span className="font-serif font-semibold text-sm tracking-wide text-charcoal/90">Curahan Hati</span>
                    </div>
                    <span className="font-mono text-[9px] text-charcoal/50 uppercase tracking-widest bg-sage/15 px-2.5 py-1 rounded-full">
                      Kirim Langsung Ke Aku
                    </span>
                  </div>

                  <div className="text-center md:text-left space-y-3 mb-8">
                    <h3 className="font-serif text-2xl text-charcoal leading-snug">
                      Oh iya, ada yang mau aku tanyain nih...
                    </h3>
                    <div className="p-4 bg-cream/75 border-l-4 border-terracotta rounded-r-2xl inline-block w-full text-center">
                      <p className="font-serif italic text-base md:text-lg text-charcoal/90 leading-relaxed font-semibold">
                        "btw, aku mau nanya — kamu akhir-akhir ini kenapa diem aja?? 😤😤"
                      </p>
                    </div>
                  </div>

                  {/* INTERACTIVE TEXTAREA FORM */}
                  <form id="telegram_feedback_form" onSubmit={handleFormSubmit} className="space-y-5">
                    <div className="grid grid-cols-1 gap-5">
                      
                      <div>
                        <label htmlFor="user_name" className="block text-xs font-semibold text-charcoal/80 uppercase tracking-wider mb-2">
                          Siapa ini? (Nama Kamu) <span className="text-terracotta">*</span>
                        </label>
                        <input
                          id="user_name"
                          type="text"
                          required
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          placeholder="Ketik nama kamu di sini ya..."
                          className="w-full px-4 py-3 bg-cream border border-sage-light/40 rounded-xl focus:outline-none focus:border-sage focus:ring-2 focus:ring-sage/20 text-sm text-charcoal placeholder:text-charcoal/40 transition-all font-sans font-medium"
                        />
                      </div>

                      <div>
                        <label htmlFor="user_response" className="block text-xs font-semibold text-charcoal/80 uppercase tracking-wider mb-2">
                          Jujur aja di sini, ga ada yang ngejudge 😤 <span className="text-terracotta">*</span>
                        </label>
                        <textarea
                          id="user_response"
                          required
                          rows={4}
                          value={messageText}
                          onChange={(e) => setMessageText(e.target.value)}
                          placeholder="Jawab jujur/sekalian tulis pesan rahasia kamu..."
                          className="w-full px-4 py-3 bg-cream border border-sage-light/40 rounded-xl focus:outline-none focus:border-sage focus:ring-2 focus:ring-sage/20 text-sm text-charcoal placeholder:text-charcoal/40 transition-all font-sans"
                        />
                      </div>

                    </div>

                    {/* SUBMISSION INDICATORS AND NOTIFICATIONS */}
                    {submitStatus === "success" && (
                      <div id="form_success_alert" className="p-5 bg-sage/15 border border-sage-dark/30 rounded-2xl flex flex-col gap-4 text-sage-dark text-sm animate-[fadeIn_0.5s_ease]">
                        <div className="flex items-start gap-3">
                          <CheckCircle className="w-5 h-5 text-sage shrink-0 mt-0.5" />
                          <div>
                            <p className="font-semibold text-sage-dark">Pesan Terkirim! 😌</p>
                            <p className="text-xs text-charcoal/85 mt-1 leading-relaxed">
                              Jawaban atau pesan jujurmu sudah terkirim dengan aman ke Telegramku!
                            </p>
                          </div>
                        </div>
                        <div className="border-t border-sage-light/20 pt-3 flex flex-col items-center text-center gap-2">
                          <p className="text-xs text-charcoal/70 italic">
                            Btw, ada satu kejutan rahasia tambahan yang baru saja terbuka khusus untukmu di sini... 🥺
                          </p>
                          <button
                            type="button"
                            onClick={() => setShowSecretApology(true)}
                            className="mt-1 inline-flex items-center gap-2 px-5 py-2.5 bg-terracotta text-cream-light hover:bg-terracotta/90 text-xs font-semibold rounded-xl shadow-md transition-all duration-300 hover:scale-105"
                          >
                            <span>Buka Surat Rahasia 💌</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    {submitStatus === "error" && (
                      <div id="form_error_alert" className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 text-red-700 text-sm animate-[fadeIn_0.5s_ease]">
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-red-800">Gagal mengirim jawaban 😅</p>
                          <p className="text-xs mt-0.5 leading-relaxed">
                            {errorMessage}
                          </p>
                          {botToken === TELEGRAM_BOT_TOKEN_DEFAULT && (
                            <button
                              type="button"
                              onClick={() => setShowConfig(true)}
                              className="mt-2 text-xs font-semibold underline text-terracotta block"
                            >
                              Klik di sini untuk mengisi Telegram API Key aslimu!
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* SUBMIT BUTTON WITH LOADING STATE */}
                    <div className="pt-2 flex justify-end">
                      <button
                        id="submit_feedback_btn"
                        type="submit"
                        disabled={isSending}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-sage text-cream-light hover:bg-sage-dark disabled:bg-sage-light/50 font-sans font-semibold text-sm rounded-xl shadow-md transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
                      >
                        {isSending ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Lagi ngirim...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4" />
                            <span>Kirim ah 📨</span>
                          </>
                        )}
                      </button>
                    </div>

                  </form>

                </div>
              </section>
            ) : (
              /* LANDING HALAMAN TAMBAHAN: SURAT PENJELASAN & PERMINTAAN MAAF DEKORATIF */
              <section id="secret_apology_section" className="relative group animate-[fadeIn_0.8s_ease-out]">
                
                {/* Glowing Border Background Accent */}
                <div className="absolute -inset-1.5 rounded-3xl bg-gradient-to-tr from-sage/20 via-terracotta/25 to-sage/25 blur-xl opacity-85" />
                
                <div className="relative bg-[#fbf9f4] border-2 border-sage-light/50 rounded-3xl shadow-2xl p-6 md:p-12 z-10 overflow-hidden">
                  
                  {/* Decorative Vintage Stamps/Seals */}
                  <div className="absolute top-4 right-4 md:top-8 md:right-8 opacity-25 pointer-events-none select-none">
                    <svg width="70" height="70" viewBox="0 0 100 100" fill="none" className="text-sage transform rotate-12">
                      <circle cx="50" cy="50" r="45" stroke="currentColor" strokeWidth="2.5" strokeDasharray="3 3"/>
                      <circle cx="50" cy="50" r="38" stroke="currentColor" strokeWidth="1.5"/>
                      <path d="M30 50 H70" stroke="currentColor" strokeWidth="2"/>
                      <path d="M40 40 L60 60" stroke="currentColor" strokeWidth="1"/>
                      <path d="M40 60 L60 40" stroke="currentColor" strokeWidth="1"/>
                      <text x="50" y="32" fill="currentColor" fontSize="8" textAnchor="middle" fontWeight="bold">SAGE POST</text>
                      <text x="50" y="74" fill="currentColor" fontSize="8" textAnchor="middle" fontWeight="bold">JUNE 2026</text>
                    </svg>
                  </div>

                  {/* Botanical Leaf Top Header */}
                  <div className="flex flex-col items-center text-center pb-6 mb-8 border-b-2 border-dotted border-sage-light/30">
                    <div className="w-16 h-16 rounded-full bg-sage-light/10 flex items-center justify-center text-sage-dark mb-4">
                      <Heart className="w-8 h-8 fill-sage/25 animate-pulse text-terracotta" />
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-terracotta">
                      Surat Rahasia Yang Akhirnya Terbuka
                    </span>
                    <h2 className="font-serif text-3xl font-bold text-charcoal mt-2 tracking-tight">
                      Penjelasan Di Balik Layar 💌
                    </h2>
                  </div>

                  {/* Heartfelt Re-worded Soft & Relaxed Content */}
                  <div className="font-serif text-charcoal/90 text-sm md:text-base leading-relaxed space-y-5 max-w-2xl mx-auto">

                    <p>
                      Aku mau minta maaf yang sebesar-besarnya ya kalau akhir-akhir ini aku kesannya agak diem, cuek, atau jarang muncul ngebuat kamu bingung... 🥺🙏
                    </p>

                    <p>
                      Sebenarnya aku sama sekali nggak bermaksud buat menjauh atau nyuekin kamu kok. Alasan aslinya adalah karena belakangan ini aku diam-diam lagi sibuk banget nyiapin halaman website khusus kado ulang tahunmu ini.
                    </p>

                    <p>
                      Saking pengennya memberikan hasil terbaik, bikin efek visual clouds-nya pas, daunnya melayang cantik, dan semua fiturnya bekerja lancar, aku sampai begadang ngoding seharian dan ngetes tampilannya berulang-ulang. Kadang saking fokusnya di layar monitor, aku jadi kelupaan buat rutin ngabarin, atau kelihatan pasif banget di obrolan chat kita.
                    </p>

                    <p>
                      Maaf ya kalau sikap misteriusku kemarin-kemarin sempat bikin kamu kepikiran yang macam-macam atau ngerasa kaku. Sekarang websitenya sudah selesai dan siap sepenuhnya buat menemani hari bahagiamu!
                    </p>

                    <p>
                      Terima kasih banyak yaas atas segala kesabaran, waktu tanggapan, dan pengertian kamu yang luar biasa selama ini. Aku beneran seneng banget bisa bikin website ini untukmu. Semoga kado sederhana ini cukup mewakili kehangatan dan bisa mengukir senyuman indah di wajahmu hari ini! 💚🌿✨
                    </p>

                    <div className="pt-6 border-t border-sage-light/25 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-sans">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-sage animate-ping" />
                        <span className="text-charcoal/60">Dibuat penuh ketenangan & kasih sayang 😅</span>
                      </div>
                      <div className="text-right sm:text-right">
                        <p className="font-serif italic font-semibold text-sage-dark text-sm">With warm regards,</p>
                        <p className="font-sans text-xs tracking-wider text-charcoal/50 mt-0.5">Pembuat Website Ini</p>
                      </div>
                    </div>

                  </div>

                  {/* Action/Return button so she can toggle back or continue */}
                  <div className="mt-8 pt-4 flex justify-center border-t border-sage-light/25">
                    <button
                      type="button"
                      onClick={() => setShowSecretApology(false)}
                      className="px-6 py-2.5 bg-cream hover:bg-sage/10 text-charcoal/70 hover:text-sage-dark font-sans text-xs font-semibold border border-sage-light/40 rounded-xl transition-all duration-300 shadow-xs flex items-center gap-2"
                    >
                      <span>← Kembali ke Pengiriman Pesan</span>
                    </button>
                  </div>

                </div>
              </section>
            )}

            {/* SECTION 3 — PENUTUP */}
            <section id="footer_penutup_section" className="text-center py-8 space-y-6">
              
              {/* Minimal geometric flower ornament */}
              <div className="flex items-center justify-center gap-1.5 opacity-60">
                <div className="w-1.5 h-1.5 rounded-full bg-sage" />
                <div className="w-1.5 h-1.5 rounded-full bg-terracotta" />
                <div className="w-2.5 h-2.5 rounded-full bg-sage-dark flex items-center justify-center">
                  <div className="w-1 h-1 rounded-full bg-cream" />
                </div>
                <div className="w-1.5 h-1.5 rounded-full bg-terracotta" />
                <div className="w-1.5 h-1.5 rounded-full bg-sage" />
              </div>

              <div className="max-w-md mx-auto space-y-2">
                <p className="font-serif italic text-base text-charcoal/80">
                  "Let your day be warm, peaceful, and fully offline whenever you want to."
                </p>
                <p className="font-sans text-xs text-charcoal/50 uppercase tracking-[0.2em]">
                  Stay happy and awesome, Alin.
                </p>
              </div>

              {/* Reset to see envelope option */}
              <button
                id="back_to_envelope_btn"
                onClick={() => {
                  setIsOpen(false);
                  setShowSecretApology(false);
                  setSubmitStatus("idle");
                }}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-terracotta hover:text-sage-dark transition-colors border-b border-dashed border-terracotta/40 hover:border-sage-dark/40"
              >
                <RefreshCw className="w-3 h-3" /> Tutup Surat & Mulai Ulang
              </button>
            </section>

          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="w-full text-center py-6 border-t border-sage-light/10 font-mono text-[10px] text-cream/40 z-10 bg-[#070b09]/60 backdrop-blur-xs">
        <p>© 2026 • Dirayakan Dengan Tenang & Sederhana</p>
      </footer>

    </div>
  );
}
