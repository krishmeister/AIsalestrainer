import { createClient } from "@deepgram/sdk";
import { NextResponse } from "next/server";

export async function POST(req) {
    try {
        const { text, model } = await req.json();

        if (!text) {
            return NextResponse.json({ error: "No text provided" }, { status: 400 });
        }

        const deepgram = createClient(process.env.DEEPGRAM_API_KEY);

        const response = await deepgram.speak.request(
            { text },
            {
                model: model || "aura-asteria-en",
                encoding: "mp3",
            }
        );

        const stream = await response.getStream();

        // Convert ReadableStream to Buffer for Next.js response
        const headers = new Headers();
        headers.set("Content-Type", "audio/mpeg");

        return new NextResponse(stream, { headers });

    } catch (error) {
        console.error("Deepgram API Error:", error);
        return NextResponse.json({ error: "TTS Failed" }, { status: 500 });
    }
}
