'use client';
import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * useLiveVoice Hook
 * Manages a real-time voice loop: Deepgram STT → Gemini AI → Deepgram TTS
 * 
 * NEW BEHAVIOR: Accumulates transcript while listening, only sends when user clicks stop.
 */
export function useLiveVoice({ scenarioId, onMessage, onTranscriptReady }) {
    const [status, setStatus] = useState('idle'); // idle, listening, processing, speaking
    const [transcript, setTranscript] = useState(''); // Live interim transcript
    const [error, setError] = useState(null);

    const socketRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const audioPlayerRef = useRef(null);
    const deepgramKeyRef = useRef(null);
    const accumulatedTranscriptRef = useRef(''); // Stores all finalized text
    const silenceTimeoutRef = useRef(null); // For auto-end-of-speech detection

    // Fetch Deepgram API key on mount
    useEffect(() => {
        const fetchKey = async () => {
            try {
                const res = await fetch('/api/deepgram-token');
                const data = await res.json();
                if (data.key) deepgramKeyRef.current = data.key;
            } catch (err) {
                console.error('Failed to fetch Deepgram key:', err);
            }
        };
        fetchKey();

        return () => {
            // Cleanup on unmount
            stopListeningInternal();
            if (audioPlayerRef.current) {
                audioPlayerRef.current.pause();
                audioPlayerRef.current = null;
            }
        };
    }, []);

    // Get voice model based on scenario
    const getVoiceModel = useCallback(() => {
        if (scenarioId === 'gatekeeper' || scenarioId === 'spouse_objection') {
            return 'aura-asteria-en'; // Female
        }
        return 'aura-helios-en'; // Male
    }, [scenarioId]);

    // STEP 3: Speak (Deepgram Aura TTS)
    const speak = useCallback(async (text) => {
        try {
            setStatus('speaking');
            const voiceModel = getVoiceModel();

            const res = await fetch('/api/speak', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, model: voiceModel }),
            });

            if (!res.ok) throw new Error('TTS Failed');

            const audioBlob = await res.blob();
            const audioUrl = URL.createObjectURL(audioBlob);
            const audio = new Audio();
            audioPlayerRef.current = audio;

            // Preload entire audio to prevent breaking/stuttering
            audio.preload = 'auto';

            audio.onended = () => {
                setStatus('idle');
                URL.revokeObjectURL(audioUrl);
            };

            audio.onerror = () => {
                setStatus('idle');
                setError('Audio playback failed');
            };

            // Wait for full buffer to prevent audio breaking mid-playback
            audio.oncanplaythrough = async () => {
                try {
                    await audio.play();
                } catch (e) {
                    console.error('Play error:', e);
                }
            };

            audio.src = audioUrl;
            audio.load();
        } catch (err) {
            console.error('TTS Error:', err);
            setStatus('idle');
            setError(err.message);
        }
    }, [getVoiceModel]);

    // STEP 2: Think (Gemini via /api/dojo) - Called EXTERNALLY after user confirms
    const think = useCallback(async (userText) => {
        try {
            setStatus('processing');
            setTranscript('');
            accumulatedTranscriptRef.current = '';

            // Notify parent of user message
            if (onMessage) {
                onMessage({ sender: 'user', text: userText });
            }

            const res = await fetch('/api/dojo', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    history: [{ sender: 'user', text: userText }],
                    scenario_id: scenarioId
                }),
            });

            const data = await res.json();

            if (data.customer_response) {
                // Notify parent of AI message immediately
                if (onMessage) {
                    onMessage({
                        sender: 'ai',
                        text: data.customer_response,
                        co_pilot_feedback: data.co_pilot_feedback,
                        sentiment_status: data.sentiment_status
                    });
                }
                // Start speaking (don't block - let it play while UI updates)
                speak(data.customer_response);
            } else {
                setStatus('idle');
            }
        } catch (err) {
            console.error('Think Error:', err);
            setStatus('idle');
            setError(err.message);
        }
    }, [scenarioId, speak, onMessage]);

    // Internal stop (doesn't trigger think)
    const stopListeningInternal = useCallback(() => {
        // Clear silence timeout
        if (silenceTimeoutRef.current) {
            clearTimeout(silenceTimeoutRef.current);
            silenceTimeoutRef.current = null;
        }

        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
        }
        if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
            socketRef.current.close();
        }
        socketRef.current = null;
        mediaRecorderRef.current = null;
    }, []);

    // STEP 1: Listen (Deepgram Live WebSocket)
    const startListening = useCallback(async () => {
        if (!deepgramKeyRef.current) {
            setError('Deepgram key not available');
            return;
        }

        try {
            setStatus('listening');
            setTranscript('');
            setError(null);
            accumulatedTranscriptRef.current = '';

            // Get microphone
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

            // Connect to Deepgram WebSocket with longer endpointing (1.5s silence before final)
            const socket = new WebSocket(
                `wss://api.deepgram.com/v1/listen?model=nova-2&smart_format=true&interim_results=true&punctuate=true&endpointing=1500`,
                ['token', deepgramKeyRef.current]
            );

            socketRef.current = socket;

            socket.onopen = () => {
                console.log('Deepgram connected');

                const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
                mediaRecorderRef.current = mediaRecorder;

                mediaRecorder.ondataavailable = (event) => {
                    if (event.data.size > 0 && socket.readyState === WebSocket.OPEN) {
                        socket.send(event.data);
                    }
                };

                mediaRecorder.start(250);
            };

            socket.onmessage = (event) => {
                const data = JSON.parse(event.data);

                if (data.channel?.alternatives?.[0]) {
                    const text = data.channel.alternatives[0].transcript;
                    const isFinal = data.is_final;

                    if (text) {
                        // Clear any existing silence timeout
                        if (silenceTimeoutRef.current) {
                            clearTimeout(silenceTimeoutRef.current);
                            silenceTimeoutRef.current = null;
                        }

                        if (isFinal) {
                            // Accumulate final transcripts
                            accumulatedTranscriptRef.current += (accumulatedTranscriptRef.current ? ' ' : '') + text;
                            setTranscript(accumulatedTranscriptRef.current);

                            // Start silence detection timer (2 seconds after final transcript)
                            silenceTimeoutRef.current = setTimeout(() => {
                                if (accumulatedTranscriptRef.current.trim()) {
                                    console.log('Silence detected - auto transition to ready-to-send');
                                    stopListeningInternal();
                                    const finalText = accumulatedTranscriptRef.current.trim();
                                    if (onTranscriptReady) {
                                        onTranscriptReady(finalText);
                                    }
                                    setStatus('idle');
                                }
                            }, 2000); // 2 second silence = ready to send
                        } else {
                            // Show interim + accumulated for live preview
                            setTranscript(accumulatedTranscriptRef.current + (accumulatedTranscriptRef.current ? ' ' : '') + text);
                        }
                    }
                }
            };

            socket.onerror = (err) => {
                console.error('Deepgram WebSocket error:', err);
                setError('Connection error');
                setStatus('idle');
            };

            socket.onclose = () => {
                console.log('Deepgram disconnected');
            };

        } catch (err) {
            console.error('Start Listening Error:', err);
            setStatus('idle');
            setError(err.message);
        }
    }, []);

    // User explicitly stops listening -> returns accumulated text for verification
    const stopListening = useCallback(() => {
        stopListeningInternal();

        const finalText = accumulatedTranscriptRef.current.trim();

        if (finalText && onTranscriptReady) {
            // Notify parent that transcript is ready for verification
            onTranscriptReady(finalText);
        }

        setStatus('idle');
        return finalText;
    }, [stopListeningInternal, onTranscriptReady]);

    const stopSpeaking = useCallback(() => {
        if (audioPlayerRef.current) {
            audioPlayerRef.current.pause();
            audioPlayerRef.current = null;
            setStatus('idle');
        }
    }, []);

    return {
        status,
        transcript,
        error,
        startListening,
        stopListening,
        stopSpeaking,
        think, // Exposed so Arena can call it after verification
    };
}
