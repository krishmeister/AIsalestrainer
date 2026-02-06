import { NextResponse } from "next/server";

export async function GET() {
    // Return the Deepgram API key for client-side SDK usage
    // In production, you'd generate a temporary scoped key here
    const apiKey = process.env.DEEPGRAM_API_KEY;

    if (!apiKey) {
        return NextResponse.json({ error: "Deepgram API key not configured" }, { status: 500 });
    }

    return NextResponse.json({ key: apiKey });
}
