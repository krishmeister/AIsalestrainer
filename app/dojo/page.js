
'use client';
import React from 'react';
import Link from 'next/link';
import { Swords, Lock, TrendingUp, Ghost, ShieldAlert, Zap, Hourglass, Scale } from 'lucide-react';

export default function DojoPage() {
    const drills = [
        {
            id: "gatekeeper",
            title: "The Gatekeeper",
            desc: "Get past the spouse/secretary to the decision maker.",
            difficulty: 3,
            icon: <Lock className="w-8 h-8 text-amber-600" />,
            color: "amber"
        },
        {
            id: "price_trap",
            title: "The Price Trap",
            desc: "Overcome 'It's too expensive' without discounting.",
            difficulty: 4,
            icon: <TrendingUp className="w-8 h-8 text-red-600" />,
            color: "red"
        },
        {
            id: "ghost",
            title: "The Ghost",
            desc: "Re-engage a customer who is trying to hang up.",
            difficulty: 2,
            icon: <Ghost className="w-8 h-8 text-slate-600" />,
            color: "slate"
        },
        {
            id: "competitor_battle",
            title: "The Competitor",
            desc: "Beat a cheaper quote from 'BudgetSolar'.",
            difficulty: 4,
            icon: <Scale className="w-8 h-8 text-blue-600" />,
            color: "blue"
        },
        {
            id: "the_stall",
            title: "The Stall",
            desc: "Overcome 'I need to think about it'.",
            difficulty: 3,
            icon: <Hourglass className="w-8 h-8 text-purple-600" />,
            color: "purple"
        },
        {
            id: "trust_gap",
            title: "The Trust Gap",
            desc: "Overcome bad reviews and skepticism.",
            difficulty: 5,
            icon: <ShieldAlert className="w-8 h-8 text-emerald-600" />,
            color: "emerald"
        }
    ];

    return (
        <div className="p-4 sm:p-8 lg:p-12 min-h-screen space-y-8 lg:space-y-16 pb-24 pt-16 lg:pt-12">

            {/* HEADER */}
            <div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">The Dojo</h1>
                <p className="text-slate-500 text-sm sm:text-base lg:text-lg">Select a combat scenario to train your objection handling skills.</p>
            </div>

            {/* SECTION 1: TACTICAL DRILLS */}
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-6 lg:mb-8">
                    <div className="flex items-center gap-2">
                        <ShieldAlert className="w-5 h-5 lg:w-6 lg:h-6 text-indigo-600" />
                        <h2 className="text-xl lg:text-2xl font-bold text-slate-900 tracking-tight">Combat Scenarios</h2>
                    </div>
                    <span className="text-xs sm:text-sm font-medium text-slate-500 sm:ml-2 sm:border-l sm:border-slate-200 sm:pl-4">Master specific objection handlers</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-8">
                    {drills.map((scenario) => (
                        <Link key={scenario.id} href={`/dojo/arena?scenario=${scenario.id}`}>
                            <div className="bg-white rounded-xl p-8 border border-slate-200/60 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer h-full relative overflow-hidden backdrop-blur-sm">
                                <div className="absolute top-0 right-0 w-24 h-24 bg-slate-50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-150 duration-500 opacity-50"></div>

                                <div className={`w-14 h-14 rounded-full bg-${scenario.color}-50 border border-${scenario.color}-100/50 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform relative z-10`}>
                                    {React.cloneElement(scenario.icon, { className: `w-6 h-6 text-${scenario.color}-600` })}
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 mb-2 relative z-10 tracking-tight">{scenario.title}</h3>
                                <p className="text-sm text-slate-500 mb-6 leading-relaxed relative z-10 font-medium">{scenario.desc}</p>

                                <div className="flex items-center gap-1 relative z-10">
                                    <span className="text-[10px] font-bold text-slate-400 mr-2 uppercase tracking-widest">Difficulty</span>
                                    {[...Array(5)].map((_, i) => (
                                        <div key={i} className={`h-1.5 w-6 rounded-full ${i < scenario.difficulty ? `bg-${scenario.color}-500 shadow-sm` : 'bg-slate-100'}`} />
                                    ))}
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>

            {/* SECTION 2: THE SANDBOX */}
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 delay-100">
                <div className="flex items-center gap-3 mb-8">
                    <Swords className="w-6 h-6 text-slate-900" />
                    <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Open Practice</h2>
                </div>

                <Link href="/dojo/arena?scenario=open_practice">
                    <div className="w-full rounded-xl bg-gradient-to-r from-slate-900 to-slate-800 p-10 shadow-xl shadow-slate-900/10 hover:shadow-indigo-500/20 hover:scale-[1.005] transition-all duration-300 group cursor-pointer relative overflow-hidden border border-slate-700/50">
                        {/* Background Pattern */}
                        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -ml-20 -mb-20"></div>

                        <div className="flex flex-col md:flex-row items-center justify-between relative z-10 gap-8">
                            <div className="flex items-start gap-8">
                                <div className="w-20 h-20 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 flex items-center justify-center shrink-0">
                                    <Zap className="w-10 h-10 text-yellow-400 fill-yellow-400 drop-shadow-[0_0_10px_rgba(250,204,21,0.5)]" />
                                </div>
                                <div>
                                    <h3 className="text-3xl font-extrabold text-white mb-2">Infinite Sparring Mode</h3>
                                    <p className="text-slate-300 text-lg max-w-xl leading-relaxed">
                                        Face a randomized mix of all objections in an endless stream.
                                        The ultimate test of endurance and adaptability.
                                    </p>
                                </div>
                            </div>

                            <button className="bg-white text-slate-900 px-8 py-4 rounded-xl font-bold text-lg hover:bg-slate-50 transition-colors shadow-lg shadow-white/10 flex items-center gap-2 whitespace-nowrap active:scale-95 duration-150">
                                Enter Dojo <Swords className="w-5 h-5 ml-1" />
                            </button>
                        </div>
                    </div>
                </Link>
            </div>

        </div>
    );
}
