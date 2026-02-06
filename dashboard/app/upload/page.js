
'use client';
import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, CheckCircle, Loader2, AlertCircle, X, Bot, Brain, ScanLine } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { clsx } from 'clsx';

export default function UploadPage() {
    const router = useRouter();
    const [isDragging, setIsDragging] = useState(false);
    const [status, setStatus] = useState('idle'); // idle, modal, uploading, processing, error, success
    const [errorMessage, setErrorMessage] = useState("");
    const [selectedFile, setSelectedFile] = useState(null);
    const [agentName, setAgentName] = useState("");
    const [agentRole, setAgentRole] = useState("Closer");
    const fileInputRef = useRef(null);

    // Premium Loading State
    const [statusStep, setStatusStep] = useState(0);
    const [progress, setProgress] = useState(0);

    const statusMessages = [
        "🎧 Transcribing audio stream...",
        "🧠 Analyzing objection handling logic...",
        "🛡️ Scanning for compliance risks...",
        "🚀 Generating final score..."
    ];

    useEffect(() => {
        if (status === 'uploading') {
            // Reset state
            setStatusStep(0);
            setProgress(0);

            // Cycle messages every 2.5s
            const messageInterval = setInterval(() => {
                setStatusStep((prev) => (prev < statusMessages.length - 1 ? prev + 1 : prev));
            }, 2500);

            // Progress bar (0-100% over 12s)
            const progressInterval = setInterval(() => {
                setProgress((prev) => {
                    if (prev >= 100) return 100;
                    return prev + (100 / (12000 / 100)); // increment for ~12s total
                });
            }, 100);

            return () => {
                clearInterval(messageInterval);
                clearInterval(progressInterval);
            };
        }
    }, [status]);


    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            validateAndCaptureFile(e.dataTransfer.files[0]);
        }
    };

    const handleFileSelect = (e) => {
        if (e.target.files?.[0]) {
            validateAndCaptureFile(e.target.files[0]);
        }
    };

    const validateAndCaptureFile = (file) => {
        if (!file.name.endsWith('.mp3')) {
            setErrorMessage("Only MP3 files are supported.");
            setStatus('error');
            return;
        }
        setErrorMessage("");
        setSelectedFile(file);
        setStatus('modal'); // Open the modal
    };

    const handleAnalyze = async () => {
        if (!agentName.trim()) {
            alert("Please enter an agent name.");
            return;
        }

        setStatus('uploading');

        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('agent_name', agentName);
        formData.append('agent_role', agentRole);

        try {
            const res = await fetch('/api/ingest', {
                method: 'POST',
                body: formData,
            });

            const data = await res.json();

            if (!res.ok) {
                // Extract the actual error message from the server response
                const serverError = data.details || data.error || 'Unknown server error';
                console.error("Server Error Details:", data);
                throw new Error(serverError);
            }

            if (data.reportFile) {
                setStatus('success');
                setTimeout(() => {
                    router.push(`/report/${data.reportFile}`);
                }, 1000);
            } else {
                throw new Error('No report filename returned from server');
            }

        } catch (err) {
            console.error("Upload Error:", err);
            setErrorMessage(err.message || "Processing failed. Please try again.");
            setStatus('error');
        }
    };

    return (
        <div className="p-4 sm:p-8 lg:p-12 h-screen max-h-screen flex flex-col relative pt-20 lg:pt-12">
            <div className="mb-6 lg:mb-8 text-center lg:text-left">
                <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">Upload Portal</h1>
                <p className="text-slate-500 mt-2 text-sm lg:text-base">Ingest a new call recording to generate a Coach Report.</p>
            </div>

            <div className="flex-1 flex items-center justify-center">
                <div
                    className={clsx(
                        "w-full max-w-3xl aspect-video rounded-3xl border-4 border-dashed flex flex-col items-center justify-center transition-all duration-300 cursor-pointer overflow-hidden relative",
                        isDragging ? "border-indigo-500 bg-indigo-50 scale-105" : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50",
                        (status === 'uploading' || status === 'processing') && "border-indigo-200 bg-slate-50 cursor-default"
                    )}
                    onDragOver={status === 'idle' ? handleDragOver : undefined}
                    onDragLeave={status === 'idle' ? handleDragLeave : undefined}
                    onDrop={status === 'idle' ? handleDrop : undefined}
                    onClick={() => (status === 'idle' || status === 'error') ? fileInputRef.current?.click() : null}
                >
                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept=".mp3"
                        onChange={handleFileSelect}
                    />

                    {status === 'idle' || status === 'modal' || status === 'error' ? (
                        <>
                            <div className="w-24 h-24 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mb-6 shadow-sm">
                                <UploadCloud className="w-10 h-10" />
                            </div>
                            <h3 className="text-2xl font-bold text-slate-900 mb-2">Drop Call Recording Here</h3>
                            <p className="text-slate-500 mb-8">or click to browse (MP3 only)</p>
                            {status === 'error' && (
                                <div className="flex items-center gap-2 text-red-600 bg-red-50 px-4 py-2 rounded-lg">
                                    <AlertCircle className="w-5 h-5" />
                                    <span>{errorMessage}</span>
                                </div>
                            )}
                        </>
                    ) : status === 'success' ? (
                        <div className="text-center animate-in fade-in zoom-in duration-300">
                            <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-6 shadow-sm mx-auto">
                                <CheckCircle className="w-12 h-12" />
                            </div>
                            <h3 className="text-2xl font-bold text-slate-900">Analysis Complete!</h3>
                            <p className="text-slate-500">Redirecting to report...</p>
                        </div>
                    ) : (
                        <div className="text-center w-full max-w-md">
                            {/* PULSING AI CORE */}
                            <div className="relative w-32 h-32 mx-auto mb-8">
                                <div className="absolute inset-0 bg-indigo-500 rounded-full opacity-20 animate-ping"></div>
                                <div className="relative w-full h-full bg-white rounded-full flex items-center justify-center shadow-2xl shadow-indigo-500/30 border border-indigo-100">
                                    <Bot className="w-16 h-16 text-indigo-600 animate-pulse" />
                                </div>
                                {/* Scanning Ring */}
                                <div className="absolute -inset-4 border-2 border-indigo-500/20 rounded-full border-t-indigo-500 animate-spin transition-all duration-1000"></div>
                            </div>

                            <h3 className="text-2xl font-medium text-slate-700 mb-2 h-8 transition-all duration-300">
                                {statusMessages[statusStep]}
                            </h3>
                            <p className="text-slate-400 text-sm mb-8 font-medium uppercase tracking-widest">
                                Gemini 2.5 Flash is thinking...
                            </p>

                            {/* PROGRESS BAR */}
                            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 transition-all duration-100 ease-linear"
                                    style={{ width: `${progress}%` }}
                                ></div>
                            </div>
                            <div className="flex justify-between text-xs text-slate-400 mt-2 font-mono">
                                <span>{Math.round(progress)}%</span>
                                <span>ETA: {Math.max(0, 12 - Math.round(progress * 0.12))}s</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* AGENT NAME MODAL */}
            {status === 'modal' && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md scale-100 animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold text-slate-900">Who took this call?</h2>
                            <button onClick={() => setStatus('idle')} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Agent Name</label>
                                <input
                                    type="text"
                                    value={agentName}
                                    onChange={(e) => setAgentName(e.target.value)}
                                    placeholder="e.g. Skywalker"
                                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                                    autoFocus
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Agent Role</label>
                                <select
                                    value={agentRole}
                                    onChange={(e) => setAgentRole(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                                >
                                    <option value="Closer">Closer</option>
                                    <option value="Setter">Setter</option>
                                    <option value="Customer Support">Customer Support</option>
                                </select>
                            </div>

                            <div className="bg-slate-50 rounded-lg p-3 flex items-center gap-3">
                                <div className="w-8 h-8 bg-indigo-100 rounded text-indigo-600 flex items-center justify-center font-bold text-xs">
                                    MP3
                                </div>
                                <span className="text-sm text-slate-600 truncate flex-1">{selectedFile?.name}</span>
                            </div>

                            <button
                                onClick={handleAnalyze}
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-indigo-600/20 transition-all active:scale-95"
                            >
                                Analyze Call
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
