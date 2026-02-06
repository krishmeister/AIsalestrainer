
'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { Send, User, Bot, AlertCircle, ArrowLeft, Mic, Activity } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs) {
    return twMerge(clsx(inputs));
}

export default function GymPage() {
    const [messages, setMessages] = useState([
        {
            id: 1,
            sender: 'ai',
            text: "Look mate, I've heard this all before. It's too expensive. I'm not interested in spending 10 grand on panels."
        }
    ]);
    const [inputValue, setInputValue] = useState("");

    const handleSendMessage = async () => {
        if (!inputValue.trim()) return;

        // Add user message
        const newUserMsg = { id: messages.length + 1, sender: 'user', text: inputValue };
        const updatedMessages = [...messages, newUserMsg];
        setMessages(updatedMessages);
        setInputValue("");

        // Call Real AI API
        try {
            const response = await fetch('/api/gym', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ history: updatedMessages })
            });

            const data = await response.json();

            if (data.response) {
                const aiMsg = {
                    id: updatedMessages.length + 1,
                    sender: 'ai',
                    text: data.response
                };
                setMessages(prev => [...prev, aiMsg]);
            }
        } catch (error) {
            console.error("Failed to get AI response", error);
        }
    };

    return (
        <div className="min-h-screen bg-[#f8fafc] font-sans text-slate-900 pb-8">

            {/* Header */}
            <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/70 border-b border-white/20 shadow-sm mb-8">
                <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href="/" className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500 hover:text-slate-700">
                            <ArrowLeft className="w-5 h-5" />
                        </Link>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
                                <Activity className="text-white w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-none">PV Gym</h1>
                                <p className="text-xs text-slate-500 font-medium">Roleplay Arena</p>
                            </div>
                        </div>
                    </div>
                    <div className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        LIVE SESSION
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 h-[calc(100vh-140px)]">

                {/* Main Column (Challenge + Arena) */}
                <div className="lg:col-span-8 flex flex-col gap-6 h-full">

                    {/* 1. Challenge Card */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-start gap-4">
                        <div className="p-3 bg-amber-50 rounded-lg text-amber-600 shrink-0">
                            <AlertCircle className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900 mb-1">Active Drill: Price Defense</h2>
                            <p className="text-slate-600 text-sm">Your last call failed because you didn't use the 'Feel, Felt, Found' technique. Practice it now against <strong>Steve</strong> (Grumpy Homeowner).</p>
                        </div>
                    </div>

                    {/* 2. Battle Arena */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden relative">
                        {/* Chat Area */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
                            {messages.map((msg) => (
                                <div key={msg.id} className={cn("flex w-full", msg.sender === 'user' ? "justify-end" : "justify-start")}>
                                    <div className={cn("max-w-[80%] rounded-2xl p-4 shadow-sm",
                                        msg.sender === 'user'
                                            ? "bg-indigo-600 text-white rounded-br-none"
                                            : "bg-white border border-slate-200 text-slate-800 rounded-bl-none"
                                    )}>
                                        <p className="text-sm leading-relaxed">{msg.text}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Input Area */}
                        <div className="p-4 bg-white border-t border-slate-100">
                            <div className="flex gap-4">
                                <textarea
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    placeholder="Type your response..."
                                    className="flex-1 resize-none bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all h-14"
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            handleSendMessage();
                                        }
                                    }}
                                />
                                <button
                                    onClick={handleSendMessage}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl w-14 h-14 flex items-center justify-center shadow-lg shadow-indigo-600/20 transition-all hover:scale-105 active:scale-95"
                                >
                                    <Send className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    </div>

                </div>

                {/* 3. Real-Time Coach (Sidebar) */}
                <div className="lg:col-span-4 h-full">
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 h-full p-6 flex flex-col">
                        <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
                            <Bot className="w-5 h-5 text-indigo-600" />
                            <h3 className="font-bold text-slate-900">Live Feedback</h3>
                        </div>

                        <div className="flex-1 flex items-center justify-center text-center opacity-50">
                            <div className="animate-pulse">
                                <Activity className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                                <p className="text-sm text-slate-400 font-medium">Listening to conversation...</p>
                            </div>
                        </div>

                        <div className="mt-auto bg-slate-50 rounded-lg p-4 border border-slate-100">
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Coach's Tip</h4>
                            <p className="text-sm text-slate-700">Remember to acknowledge his frustration first before pivoting to the solution.</p>
                        </div>
                    </div>
                </div>

            </main>
        </div>
    );
}
