
import { NextResponse } from 'next/server';
import { unlink } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

export async function POST(req) {
    try {
        const { filename } = await req.json();

        if (!filename) {
            return NextResponse.json({ error: "Filename is required" }, { status: 400 });
        }

        // Security: Prevent path traversal
        if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
            return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
        }

        // Resolve paths
        const dashboardRoot = process.cwd();
        const projectRoot = path.resolve(dashboardRoot, '..');
        const reportsDir = path.join(projectRoot, 'call_reports');
        const assetsDir = path.join(projectRoot, 'gold_standard_assets');

        // The filename should be a report filename like "Report_Agent_123.mp3.json"
        const reportPath = path.join(reportsDir, filename);

        // Derive the MP3 filename from the report name
        // Report_Agent_123.mp3.json -> Agent_123.mp3
        const mp3Filename = filename.replace('Report_', '').replace('.json', '');
        const audioPath = path.join(assetsDir, mp3Filename);

        console.log(`[DELETE API] Deleting report: ${reportPath}`);
        console.log(`[DELETE API] Deleting audio: ${audioPath}`);

        let deletedReport = false;
        let deletedAudio = false;

        // Delete Report JSON
        if (existsSync(reportPath)) {
            await unlink(reportPath);
            deletedReport = true;
            console.log(`[DELETE API] Report deleted.`);
        } else {
            console.warn(`[DELETE API] Report not found: ${reportPath}`);
        }

        // Delete Audio MP3
        if (existsSync(audioPath)) {
            await unlink(audioPath);
            deletedAudio = true;
            console.log(`[DELETE API] Audio deleted.`);
        } else {
            console.warn(`[DELETE API] Audio not found: ${audioPath}`);
        }

        return NextResponse.json({
            success: true,
            deletedReport,
            deletedAudio
        });

    } catch (error) {
        console.error("[DELETE API] Error:", error);
        return NextResponse.json({ error: "Internal Server Error", details: error.message }, { status: 500 });
    }
}
