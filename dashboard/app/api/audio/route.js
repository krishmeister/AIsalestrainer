
import { NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

export async function GET(req) {
    const { searchParams } = new URL(req.url);
    const filename = searchParams.get('file');

    if (!filename) {
        return NextResponse.json({ error: "Filename is required" }, { status: 400 });
    }

    // Security: Prevent path traversal
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
        return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    // Resolve path to gold_standard_assets
    // We assume the same structure as ingestion: project_root/gold_standard_assets
    const dashboardRoot = process.cwd();
    const projectRoot = path.resolve(dashboardRoot, '..');
    const assetPath = path.join(projectRoot, 'gold_standard_assets', filename);

    if (!existsSync(assetPath)) {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    try {
        const fileBuffer = await readFile(assetPath);

        return new NextResponse(fileBuffer, {
            headers: {
                'Content-Type': 'audio/mpeg',
                'Content-Length': fileBuffer.length.toString(),
                'Content-Disposition': `inline; filename="${filename}"`
            }
        });

    } catch (error) {
        console.error("Audio API Error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
