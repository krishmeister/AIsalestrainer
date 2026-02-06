
import { NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';

export async function POST(req) {
    try {
        const body = await req.json();
        const { history } = body;

        if (!history) {
            return NextResponse.json({ error: "Missing history" }, { status: 400 });
        }

        // Path to the python script (Two levels up from dashboard/app/api/gym -> dashboard -> solar_sales_trainer -> gym_brain.py)
        // Actually: dashboard/app/api/gym -> app -> dashboard -> solar_sales_trainer
        // process.cwd() is usually dashboard/
        const scriptPath = path.join(process.cwd(), '../gym_brain.py');

        return new Promise((resolve) => {
            const pythonProcess = spawn('python', [scriptPath, 'chat'], {
                env: {
                    ...process.env,
                    GOOGLE_API_KEY: 'AIzaSyAF3K724I_l3n7sXAodtc3LPBko8J6SCzI' // Hardcoded for verify, usually env var
                }
            });

            let output = '';
            let errorOutput = '';

            // Write history to stdin
            pythonProcess.stdin.write(JSON.stringify(history));
            pythonProcess.stdin.end();

            pythonProcess.stdout.on('data', (data) => {
                output += data.toString();
            });

            pythonProcess.stderr.on('data', (data) => {
                errorOutput += data.toString();
                console.error(`Python Error: ${data}`);
            });

            pythonProcess.on('close', (code) => {
                if (code !== 0) {
                    resolve(NextResponse.json({ error: `Process exited with code ${code}`, details: errorOutput }, { status: 500 }));
                } else {
                    resolve(NextResponse.json({ response: output.trim() }));
                }
            });
        });

    } catch (error) {
        console.error("API Error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
