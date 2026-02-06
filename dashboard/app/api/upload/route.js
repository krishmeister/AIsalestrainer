
import { NextResponse } from 'next/server';
import { writeFile } from 'fs/promises';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

export async function POST(req) {
    try {
        const data = await req.formData();
        const file = data.get('file');

        if (!file) {
            return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        const filename = file.name.replace(/\s+/g, '_'); // Sanitize filename

        // Save to gold_standard_assets
        // Path: solar_sales_trainer/gold_standard_assets
        // Relative from dashboard/app/api/upload: ../../../gold_standard_assets
        const uploadDir = path.join(process.cwd(), '../gold_standard_assets');
        const filePath = path.join(uploadDir, filename);

        await writeFile(filePath, buffer);

        // Execute Trainer Brain
        const scriptPath = path.join(process.cwd(), '../trainer_brain.py');

        return new Promise((resolve, reject) => {
            const pythonProcess = spawn('python', [scriptPath, 'grade', filename], {
                env: {
                    ...process.env,
                    GOOGLE_API_KEY: 'AIzaSyAF3K724I_l3n7sXAodtc3LPBko8J6SCzI'
                }
            });

            let output = '';
            let errorOutput = '';

            pythonProcess.stdout.on('data', (data) => {
                output += data.toString();
            });

            pythonProcess.stderr.on('data', (data) => {
                errorOutput += data.toString();
                console.error(`Python Stderr: ${data}`);
            });

            pythonProcess.on('close', (code) => {
                if (code !== 0) {
                    console.error(`Process exited with code ${code}`);
                    resolve(NextResponse.json({ error: "Grading failed", details: errorOutput }, { status: 500 }));
                } else {
                    // Parse output or assume success
                    // The trainer script saves to call_reports/Report_{filename}.json
                    // We need to return this filename so the frontend can redirect
                    const reportFilename = `Report_${filename}.json`;
                    resolve(NextResponse.json({ success: true, reportFile: reportFilename }));
                }
            });
        });

    } catch (error) {
        console.error("Upload Error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
