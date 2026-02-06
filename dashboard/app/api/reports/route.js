
import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';

export async function GET() {
    const reportsDir = path.join(process.cwd(), '../call_reports');

    let reports = [];
    try {
        if (fs.existsSync(reportsDir)) {
            const files = fs.readdirSync(reportsDir).filter(f => f.endsWith('.json'));
            reports = files.map(file => {
                const content = fs.readFileSync(path.join(reportsDir, file), 'utf-8');
                try {
                    const data = JSON.parse(content);
                    return { ...data, filename: file };
                } catch (e) {
                    return null;
                }
            }).filter(r => r !== null);
        }
    } catch (error) {
        console.error("Error reading reports:", error);
    }

    return NextResponse.json(reports);
}
