import { createClient } from "@deepgram/sdk";
import { NextResponse } from "next/server";

export async function POST(req) {
    try {
        const formData = await req.formData();
        const file = formData.get("file");

        if (!file) {
            return NextResponse.json({ error: "No file provided" }, { status: 400 });
        }

        const deepgram = createClient(process.env.DEEPGRAM_API_KEY);

        // Convert file to buffer
        const buffer = Buffer.from(await file.arrayBuffer());

        const { result, error } = await deepgram.listen.prerecorded.transcribeFile(
            buffer,
            {
                model: "nova-2",
                smart_format: true,
                mimetype: file.type || "audio/webm",
            }
        );

        if (error) throw error;

        const transcript = result.results.channels[0].alternatives[0].transcript;

        return NextResponse.json({ text: transcript });
    } catch (error) {
        console.error("Deepgram Error:", error);
        return NextResponse.json({ error: "Transcription failed" }, { status: 500 });
    }
}
