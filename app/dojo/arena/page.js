'use client';
import React, { useState, useEffect, Suspense, useRef, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Send, Bot, MonitorPlay, Zap, Mic, Volume2, Keyboard, PhoneOff } from 'lucide-react';
import { clsx } from 'clsx';
import { useLiveVoice } from '../../hooks/useLiveVoice';

function Arena() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const scenarioId = searchParams.get('scenario') || 'open_practice';

    const [messages, setMessages] = useState([]);
    const [inputValue, setInputValue] = useState("");
    const [showKeyboard, setShowKeyboard] = useState(false);
    const [countdown, setCountdown] = useState(0); // Auto-send countdown (4 seconds)
    const messagesEndRef = useRef(null);
    const autoSendTimerRef = useRef(null);
    const countdownIntervalRef = useRef(null);

    // Co-Pilot State
    const [hint, setHint] = useState("Waiting for conversation...");
    const [sentimentStatus, setSentimentStatus] = useState("GREEN");
    const [tips, setTips] = useState([]);

    // Handle incoming messages from the hook
    const handleMessage = useCallback((msg) => {
        const newMsg = {
            id: Date.now(),
            sender: msg.sender,
            text: msg.text,
        };
        setMessages(prev => [...prev, newMsg]);

        // Update Co-Pilot data from AI responses
        if (msg.sender === 'ai') {
            if (msg.co_pilot_feedback) {
                setHint(msg.co_pilot_feedback);
                setTips(prev => [msg.co_pilot_feedback, ...prev].slice(0, 3));
            }
            if (msg.sentiment_status) {
                setSentimentStatus(msg.sentiment_status);
            }
        }
    }, []);

    // Handle transcript ready for verification (when user stops recording)
    const handleTranscriptReady = useCallback((text) => {
        setInputValue(text);
        setShowKeyboard(true); // Show verify overlay
    }, []);

    // Initialize the Live Voice Hook
    const { status, transcript, error, startListening, stopListening, stopSpeaking, think } = useLiveVoice({
        scenarioId,
        onMessage: handleMessage,
        onTranscriptReady: handleTranscriptReady,
    });

    // Initial System Message
    useEffect(() => {
        setMessages([{ id: 0, sender: 'system', text: `Simulation Started: ${scenarioId.replace('_', ' ').toUpperCase()}` }]);
    }, [scenarioId]);

    // Auto-scroll to bottom of chat
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, transcript]);

    // Manual text send (keyboard/verify mode) - Uses the hook's think() for both voice and typed
    const handleSendMessage = async () => {
        if (!inputValue.trim()) return;

        // Clear auto-send timer
        clearAutoSendTimer();

        const userText = inputValue.trim();
        setInputValue("");
        setShowKeyboard(false);

        // Use the hook's think() method which handles message callbacks and TTS
        await think(userText);
    };

    // Clear auto-send timer
    const clearAutoSendTimer = () => {
        if (autoSendTimerRef.current) {
            clearTimeout(autoSendTimerRef.current);
            autoSendTimerRef.current = null;
        }
        if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
        }
        setCountdown(0);
    };

    // Start auto-send timer when showKeyboard becomes true (Ready to Send state)
    useEffect(() => {
        if (showKeyboard && inputValue.trim() && status === 'idle') {
            // Start 4-second countdown
            setCountdown(4);

            countdownIntervalRef.current = setInterval(() => {
                setCountdown(prev => {
                    if (prev <= 1) {
                        clearInterval(countdownIntervalRef.current);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);

            autoSendTimerRef.current = setTimeout(() => {
                // Auto-send after 4 seconds
                if (inputValue.trim()) {
                    handleSendMessage();
                }
            }, 4000);
        }

        return () => clearAutoSendTimer();
    }, [showKeyboard]);

    // Cancel timer if user types (modifies inputValue)
    const handleInputChange = (e) => {
        setInputValue(e.target.value);
        // Cancel auto-send when user edits
        clearAutoSendTimer();
    };

    // --- VISUAL LAYOUT (COCKPIT MODE) ---

    return (
        <div className="h-screen bg-slate-50 flex flex-col lg:flex-row font-sans overflow-hidden bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-slate-50 to-slate-100">

            {/* MAIN STAGE (CENTER) */}
            <div className="flex-1 flex flex-col items-center justify-center relative bg-transparent">

                {/* Background Texture */}
                <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at center, #000 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

                {/* HEADER: Scenario Title */}
                <div className="absolute top-4 lg:top-6 flex flex-col items-center z-20 w-full pointer-events-none">
                    <span className="text-[10px] lg:text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Current Simulation</span>
                    <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-slate-800">{scenarioId.replace('_', ' ')}</span>
                        <span className={clsx(
                            "px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider",
                            (scenarioId === 'gatekeeper' || scenarioId === 'spouse_objection')
                                ? "bg-pink-100 text-pink-700"
                                : "bg-blue-100 text-blue-700"
                        )}>
                            {(scenarioId === 'gatekeeper' || scenarioId === 'spouse_objection') ? "Female" : "Male"}
                        </span>
                    </div>
                </div>

                {/* CHAT HISTORY (MESSENGER MODE) */}
                <div className="flex-1 w-full max-w-4xl px-4 lg:px-6 pt-24 lg:pt-36 pb-32 lg:pb-40 overflow-y-auto scroll-smooth space-y-4 lg:space-y-6 z-10" id="chat-feed">
                    {messages.filter(m => m.sender !== 'system').map((msg) => (
                        <div key={msg.id} className={clsx("flex w-full", msg.sender === 'user' ? "justify-end" : "justify-start")}>
                            <div className={clsx("flex flex-col max-w-[80%]", msg.sender === 'user' ? "items-end" : "items-start")}>
                                <div
                                    className={clsx(
                                        "p-4 rounded-xl text-sm font-medium leading-relaxed shadow-sm transition-all",
                                        msg.sender === 'user'
                                            ? "bg-slate-900 text-white rounded-br-none border border-slate-800"
                                            : "bg-white text-slate-800 border border-slate-200 rounded-bl-none shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
                                    )}
                                >
                                    <div className="flex items-center gap-2 mb-1 opacity-50">
                                        {msg.sender === 'user' ? <span className="text-[10px] uppercase font-bold text-slate-400">You</span> : <Bot size={12} />}
                                        {msg.sender === 'user' ? null : <span className="text-[10px] uppercase font-bold text-slate-400">Customer</span>}
                                    </div>
                                    {msg.text}
                                </div>
                                <span className={clsx(
                                    "text-[10px] text-slate-400 mt-2 font-medium opacity-60",
                                    msg.sender === 'ai' ? "ml-1" : "mr-1"
                                )}>
                                    {new Date(msg.id).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                        </div>
                    ))}

                    {/* LIVE TRANSCRIPT (While Listening) */}
                    {status === 'listening' && transcript && (
                        <div className="flex w-full justify-end animate-in fade-in slide-in-from-bottom-2">
                            <div className="bg-indigo-100 text-indigo-600 px-6 py-4 rounded-2xl rounded-br-none shadow-sm text-sm italic opacity-80">
                                {transcript}...
                            </div>
                        </div>
                    )}

                    {/* TYPING INDICATOR (When Processing) */}
                    {status === 'processing' && (
                        <div className="flex w-full justify-start animate-in fade-in slide-in-from-bottom-2">
                            <div className="bg-white border border-slate-200 px-6 py-4 rounded-2xl rounded-bl-none shadow-sm flex items-center gap-2">
                                <Bot className="w-4 h-4 text-indigo-600" />
                                <div className="flex gap-1">
                                    <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce"></div>
                                    <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                    <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* VERIFY INPUT OVERLAY (FLOATING) */}
                <div className={clsx(
                    "absolute bottom-32 w-full max-w-xl left-1/2 -translate-x-1/2 z-40 transition-all duration-500 ease-out",
                    (showKeyboard) ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0 pointer-events-none"
                )}>
                    {/* Editable Textarea */}
                    {showKeyboard && (
                        <div className="bg-white p-2 rounded-2xl shadow-2xl border border-indigo-100 flex gap-2 items-end animate-in zoom-in-95 duration-200">
                            <textarea
                                className="flex-1 px-4 py-3 bg-slate-50 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100 text-slate-700 font-medium resize-none text-sm"
                                placeholder="Type your message..."
                                rows={2}
                                value={inputValue}
                                onChange={handleInputChange}
                                autoFocus
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSendMessage();
                                    }
                                }}
                            />
                            <button
                                onClick={() => handleSendMessage()}
                                className="p-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition shadow-lg hover:scale-105 active:scale-95 mb-1"
                            >
                                <Send className="w-5 h-5" />
                            </button>
                        </div>
                    )}
                </div>

                {/* CONTROL DECK (DOCKED) */}
                <div className="absolute bottom-0 w-full bg-white/90 backdrop-blur-xl border-t border-slate-200 p-6 flex items-center justify-center gap-10 z-30 pb-8">

                    {/* Manual Keyboard Toggle */}
                    <button
                        onClick={() => {
                            setShowKeyboard(!showKeyboard);
                            if (!showKeyboard) setInputValue("");
                        }}
                        className="p-4 bg-slate-100 text-slate-500 rounded-2xl hover:bg-slate-200 transition-all hover:scale-105"
                    >
                        <Keyboard className="w-6 h-6" />
                    </button>

                    {/* HERO MIC BUTTON */}
                    <div className="relative group">
                        {/* Pulse Ring */}
                        {status === 'listening' && <div className="absolute inset-0 bg-emerald-500/30 rounded-full animate-ping"></div>}
                        {status === 'processing' && <div className="absolute inset-0 bg-blue-500/30 rounded-full animate-ping"></div>}
                        {status === 'speaking' && <div className="absolute inset-0 bg-purple-500/30 rounded-full animate-ping"></div>}
                        {showKeyboard && status === 'idle' && countdown === 0 && <div className="absolute inset-0 bg-amber-500/30 rounded-full animate-ping"></div>}

                        {/* Countdown Ring */}
                        {countdown > 0 && (
                            <div className="absolute -inset-2 flex items-center justify-center">
                                <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                                    <circle
                                        cx="50" cy="50" r="45"
                                        fill="none"
                                        stroke="rgba(245, 158, 11, 0.2)"
                                        strokeWidth="6"
                                    />
                                    <circle
                                        cx="50" cy="50" r="45"
                                        fill="none"
                                        stroke="#f59e0b"
                                        strokeWidth="6"
                                        strokeLinecap="round"
                                        strokeDasharray={`${(countdown / 4) * 283} 283`}
                                        className="transition-all duration-1000 ease-linear"
                                    />
                                </svg>
                                <span className="absolute text-amber-600 font-black text-lg">{countdown}</span>
                            </div>
                        )}

                        <button
                            onClick={() => {
                                if (showKeyboard && status === 'idle') {
                                    // Ready to send - click sends the message
                                    handleSendMessage();
                                } else if (status === 'idle') {
                                    startListening();
                                } else if (status === 'listening') {
                                    stopListening();
                                } else if (status === 'speaking') {
                                    stopSpeaking();
                                }
                            }}
                            disabled={status === 'processing'}
                            className={clsx(
                                "w-20 h-20 rounded-full flex items-center justify-center shadow-2xl transition-all duration-200 active:scale-95 border-4 select-none relative z-10",
                                showKeyboard && status === 'idle'
                                    ? "bg-amber-500 border-amber-200 shadow-amber-500/40 hover:bg-amber-600" // READY TO SEND
                                    : status === 'listening'
                                        ? "bg-emerald-500 border-emerald-200 shadow-emerald-500/40"
                                        : status === 'processing'
                                            ? "bg-blue-500 border-blue-200 shadow-blue-500/40"
                                            : status === 'speaking'
                                                ? "bg-purple-600 border-purple-200 shadow-purple-500/40"
                                                : "bg-indigo-600 border-indigo-200 hover:bg-indigo-700 shadow-indigo-500/20 hover:shadow-indigo-500/40"
                            )}
                        >
                            {showKeyboard && status === 'idle' ? (
                                <Send className="w-8 h-8 text-white" />
                            ) : status === 'speaking' ? (
                                <Volume2 className="w-8 h-8 text-white animate-pulse" />
                            ) : (
                                <Mic className={clsx("w-8 h-8 text-white", status === 'listening' && "animate-pulse")} />
                            )}
                        </button>
                    </div>

                    {/* Exit */}
                    <button
                        onClick={() => router.push('/dojo')}
                        className="p-4 bg-red-50 text-red-500 rounded-2xl hover:bg-red-100 transition-all hover:scale-105"
                    >
                        <PhoneOff className="w-6 h-6" />
                    </button>

                    <p className="absolute bottom-2 text-[10px] text-slate-400 font-medium tracking-widest uppercase opacity-70">
                        {showKeyboard && status === 'idle' && countdown > 0 && `Auto-sending in ${countdown}s...`}
                        {showKeyboard && status === 'idle' && countdown === 0 && "Tap to Send! (Timer paused)"}
                        {!showKeyboard && status === 'idle' && "Click Mic to Start"}
                        {status === 'listening' && "Listening..."}
                        {status === 'processing' && "Thinking..."}
                        {status === 'speaking' && "Speaking... (Click to Stop)"}
                    </p>
                </div>

            </div>

            {/* RIGHT PANEL: TACTICAL HUD - Desktop Only for now */}
            <div className="hidden lg:flex w-[300px] bg-white border-l border-slate-200 flex-col p-6 z-20 shadow-xl relative h-full">
                <div className="flex items-center gap-2 mb-8 text-indigo-600">
                    <MonitorPlay className="w-5 h-5" />
                    <span className="font-bold tracking-widest text-xs uppercase">Tactical HUD</span>
                </div>

                {/* Sentiment Card */}
                <div className="mb-8">
                    <h3 className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-3">Customer Sentiment</h3>
                    <div className={clsx("p-6 rounded-2xl border flex items-center justify-between transition-colors duration-500",
                        sentimentStatus === 'GREEN' ? "bg-emerald-50 border-emerald-100" :
                            sentimentStatus === 'AMBER' ? "bg-amber-50 border-amber-100" : "bg-red-50 border-red-100"
                    )}>
                        <div className="flex flex-col">
                            <span className={clsx("text-2xl font-black",
                                sentimentStatus === 'GREEN' ? "text-emerald-600" :
                                    sentimentStatus === 'AMBER' ? "text-amber-600" : "text-red-600"
                            )}>{sentimentStatus}</span>
                            <span className="text-xs text-slate-500 font-medium mt-1">
                                {sentimentStatus === 'GREEN' ? "Receptive" : sentimentStatus === 'AMBER' ? "Hesitant" : "Resistant"}
                            </span>
                        </div>
                        <div className={clsx("w-3 h-3 rounded-full animate-pulse",
                            sentimentStatus === 'GREEN' ? "bg-emerald-500" :
                                sentimentStatus === 'AMBER' ? "bg-amber-500" : "bg-red-500"
                        )}></div>
                    </div>
                </div>

                {/* Live Tips Feed */}
                <div className="flex-1 overflow-hidden flex flex-col">
                    <h3 className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Zap className="w-3 h-3 text-amber-500" /> Live Coaching
                    </h3>
                    <div className="space-y-3 overflow-y-auto pr-1">
                        {tips.map((tip, idx) => (
                            <div key={idx} className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs text-slate-600 leading-relaxed animate-in fade-in slide-in-from-left-2">
                                {tip}
                            </div>
                        ))}
                        {tips.length === 0 && (
                            <div className="text-xs text-slate-300 italic p-2">Waiting for data...</div>
                        )}
                    </div>
                </div>

                {/* Error Display */}
                {error && (
                    <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-600">
                        Error: {error}
                    </div>
                )}
            </div>

        </div >
    );
}

export default function ArenaPage() {
    return (
        <Suspense fallback={<div className="h-screen flex items-center justify-center bg-slate-50 text-slate-400">Initializing Live Voice...</div>}>
            <Arena />
        </Suspense>
    )
}
