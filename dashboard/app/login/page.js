'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Sun, User, Lock, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';

export default function LoginPage() {
    const router = useRouter();
    const [formData, setFormData] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

    // Generate particles only on client to avoid hydration mismatch
    const [particles, setParticles] = useState([]);

    useEffect(() => {
        setMounted(true);
        setParticles([...Array(50)].map(() => ({
            x: Math.random() * 100,
            y: Math.random() * 100,
            size: Math.random() * 2 + 1,
            duration: Math.random() * 3 + 2,
            delay: Math.random() * 2
        })));
    }, []);

    const handleMouseMove = (e) => {
        const { clientX, clientY } = e;
        const x = (clientX / window.innerWidth - 0.5) * 20; // -10 to 10
        const y = (clientY / window.innerHeight - 0.5) * 20;
        setMousePosition({ x, y });
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        // Simulate network delay for "processing" feel
        await new Promise(resolve => setTimeout(resolve, 800));

        const user = formData.username.toLowerCase();
        const pass = formData.password;

        if ((user === 'kunal' || user === 'krish' || user === 'user') && pass === '123456') {
            localStorage.setItem('solar_session', 'active');
            localStorage.setItem('solar_username', user.charAt(0).toUpperCase() + user.slice(1));
            router.push('/');
        } else {
            setError('Access Denied: Invalid Credentials');
            setLoading(false);
        }
    };

    if (!mounted) return null;

    return (
        <div
            className="min-h-screen w-full bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden font-sans selection:bg-indigo-500/30 selection:text-indigo-200"
            onMouseMove={handleMouseMove}
        >

            {/* BACKGROUND EFFECTS */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-950 via-slate-950 to-slate-950 z-0"></div>

            {/* ORBITAL GLOW (THE SUN) */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[100px] animate-[spin_60s_linear_infinite] opacity-60 z-0 pointer-events-none"></div>

            {/* Particle Field with Parallax */}
            <motion.div
                className="absolute inset-0 z-0"
                animate={{ x: -mousePosition.x, y: -mousePosition.y }}
                transition={{ type: "spring", stiffness: 50, damping: 20 }}
            >
                {particles.map((p, i) => (
                    <motion.div
                        key={i}
                        className="absolute bg-white rounded-full opacity-20"
                        style={{
                            left: `${p.x}%`,
                            top: `${p.y}%`,
                            width: `${p.size}px`,
                            height: `${p.size}px`,
                        }}
                        animate={{
                            y: [0, -20, 0],
                            opacity: [0.1, 0.5, 0.1]
                        }}
                        transition={{
                            duration: p.duration,
                            repeat: Infinity,
                            delay: p.delay,
                            ease: "easeInOut"
                        }}
                    />
                ))}
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 30, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="w-full max-w-md relative z-10"
            >
                {/* Border Glow/Shine Container */}
                <div className="relative group rounded-2xl p-[1px] overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent animate-[spin_4s_linear_infinite] opacity-0 group-hover:opacity-100 transition-opacity duration-500" style={{ backgroundSize: '200% 200%' }}></div>
                    <div className="absolute inset-0 bg-white/5 rounded-2xl border border-white/10"></div>

                    <div className="backdrop-blur-xl bg-slate-950/40 relative rounded-2xl p-8 md:p-10 shadow-2xl overflow-hidden">

                        {/* Header */}
                        <div className="flex flex-col items-center mb-8 space-y-3 relative">
                            <motion.div
                                initial={{ rotate: -180, opacity: 0 }}
                                animate={{ rotate: 0, opacity: 1 }}
                                transition={{ duration: 0.8, delay: 0.2 }}
                                className="p-4 bg-indigo-500/10 rounded-full border border-indigo-500/30 shadow-[0_0_40px_-5px_rgba(99,102,241,0.5)] backdrop-blur-md relative group"
                            >
                                <Sun className="w-10 h-10 text-indigo-400" />
                                <div className="absolute inset-0 bg-indigo-400/20 rounded-full blur-md animate-pulse"></div>
                            </motion.div>
                            <div className="text-center">
                                <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-indigo-300 tracking-tight drop-shadow-[0_0_15px_rgba(99,102,241,0.5)]">
                                    SolarFlow
                                </h1>
                                <p className="text-[10px] text-indigo-200/50 font-semibold tracking-[0.3em] uppercase mt-2">
                                    Authorized Personnel Only
                                </p>
                            </div>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleLogin} className="space-y-5">

                            <div className="space-y-1">
                                <label className="text-[10px] uppercase font-bold text-indigo-200/40 ml-1 tracking-wider">Identity</label>
                                <div className="relative group">
                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-indigo-400 transition-colors z-10" />
                                    <input
                                        type="text"
                                        placeholder="Username"
                                        value={formData.username}
                                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                        className="w-full bg-slate-900/60 border border-white/5 rounded-xl px-10 py-3.5 text-slate-200 placeholder:text-slate-600 outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/40 transition-all font-medium backdrop-blur-sm"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] uppercase font-bold text-indigo-200/40 ml-1 tracking-wider">Passkey</label>
                                <div className="relative group">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-indigo-400 transition-colors z-10" />
                                    <input
                                        type="password"
                                        placeholder="Password"
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        className="w-full bg-slate-900/60 border border-white/5 rounded-xl px-10 py-3.5 text-slate-200 placeholder:text-slate-600 outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/40 transition-all font-medium backdrop-blur-sm"
                                    />
                                </div>
                            </div>

                            {/* Error Message */}
                            {error && (
                                <motion.div
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: [0, -5, 5, -5, 5, 0] }}
                                    className="flex items-center gap-2 text-red-300 text-xs font-medium bg-red-950/40 p-3 rounded-lg border border-red-500/20 backdrop-blur-sm shadow-[0_0_15px_-5px_rgba(239,68,68,0.3)]"
                                >
                                    <AlertCircle className="w-4 h-4 text-red-400" />
                                    <span>{error}</span>
                                </motion.div>
                            )}

                            <motion.button
                                whileHover={{ scale: 1.02, boxShadow: "0 0 20px rgba(79, 70, 229, 0.4)" }}
                                whileTap={{ scale: 0.98 }}
                                type="submit"
                                disabled={loading}
                                className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-900/20 flex items-center justify-center gap-2 transition-all disabled:opacity-70 disabled:cursor-not-allowed group relative overflow-hidden"
                            >
                                <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out"></div>

                                {loading ? (
                                    <Loader2 className="w-5 h-5 animate-spin text-white/90" />
                                ) : (
                                    <>
                                        <span>ENTER SYSTEM</span>
                                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                    </>
                                )}
                            </motion.button>

                        </form>

                        {/* Footer */}
                        <div className="mt-8 text-center">
                            <p className="text-slate-600 text-[10px]">
                                Protected by <span className="text-indigo-400/60">Quantum Encryption Layer 4</span>
                            </p>
                        </div>

                    </div>
                </div>
            </motion.div>
        </div>
    );
}
