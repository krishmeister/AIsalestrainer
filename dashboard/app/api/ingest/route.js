
import { NextResponse } from 'next/server';
import { writeFile, readFile } from 'fs/promises';
import { existsSync, mkdirSync } from 'fs';
import { exec } from 'child_process';
import util from 'util';
import path from 'path';

const execAsync = util.promisify(exec);

export async function POST(req) {
    // ============================================================
    // PHASE 1: PATH RESOLUTION (LOG EVERYTHING)
    // ============================================================
    const dashboardRoot = process.cwd(); // Usually .../solar_sales_trainer/dashboard
    const projectRoot = path.resolve(dashboardRoot, '..'); // .../solar_sales_trainer
    const scriptPath = path.resolve(projectRoot, 'trainer_brain.py');
    const uploadDir = path.resolve(projectRoot, 'gold_standard_assets');
    const reportsDir = path.resolve(projectRoot, 'call_reports');

    console.log("==============================================");
    console.log("[INGEST API] Path Resolution:");
    console.log(`  Dashboard Root: ${dashboardRoot}`);
    console.log(`  Project Root:   ${projectRoot}`);
    console.log(`  Script Path:    ${scriptPath}`);
    console.log(`  Upload Dir:     ${uploadDir}`);
    console.log(`  Reports Dir:    ${reportsDir}`);
    console.log("==============================================");

    // ============================================================
    // PHASE 2: ENVIRONMENT VARIABLE CHECK
    // ============================================================
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
        console.error("CRITICAL: GOOGLE_API_KEY is missing in Next.js environment.");
        // We will use a fallback key for now, but log this critical warning
        console.warn("Using hardcoded fallback API key for development purposes.");
    }
    const effectiveApiKey = apiKey || 'AIzaSyAF3K724I_l3n7sXAodtc3LPBko8J6SCzI';

    // ============================================================
    // PHASE 3: PARSE REQUEST DATA
    // ============================================================
    let file, agentName, agentRole;
    try {
        const data = await req.formData();
        file = data.get('file');
        agentName = data.get('agent_name');
        agentRole = data.get('agent_role') || "Unknown";

        if (!file || !agentName) {
            return NextResponse.json({ error: "Missing file or agent name" }, { status: 400 });
        }
    } catch (parseError) {
        console.error("[INGEST API] FormData Parse Error:", parseError);
        return NextResponse.json({ error: "Failed to parse request", details: parseError.message }, { status: 400 });
    }

    // ============================================================
    // PHASE 4: SAVE FILE TO DISK
    // ============================================================
    const timestamp = Date.now();
    const safeAgentName = agentName.replace(/[^a-zA-Z0-9]/g, '');
    const filename = `${safeAgentName}_${timestamp}.mp3`;
    const filePath = path.join(uploadDir, filename);
    const reportFilename = `Report_${filename}.json`;
    const reportPath = path.join(reportsDir, reportFilename);

    console.log(`[INGEST API] Saving file as: ${filename}`);
    console.log(`[INGEST API] Full file path: ${filePath}`);
    console.log(`[INGEST API] Expected report: ${reportPath}`);

    try {
        // Ensure directories exist
        if (!existsSync(uploadDir)) {
            console.log(`[INGEST API] Creating upload directory: ${uploadDir}`);
            mkdirSync(uploadDir, { recursive: true });
        }
        if (!existsSync(reportsDir)) {
            console.log(`[INGEST API] Creating reports directory: ${reportsDir}`);
            mkdirSync(reportsDir, { recursive: true });
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        await writeFile(filePath, buffer);
        console.log(`[INGEST API] File saved successfully.`);
    } catch (saveError) {
        console.error("[INGEST API] File Save Error:", saveError);
        return NextResponse.json({ error: "Failed to save file", details: saveError.message }, { status: 500 });
    }

    // ============================================================
    // PHASE 5: EXECUTE PYTHON SCRIPT (THE SAFE ZONE)
    // ============================================================
    const command = `python "${scriptPath}" grade "${filename}"`;
    console.log(`[INGEST API] Executing Command: ${command}`);
    console.log(`[INGEST API] Working Directory (cwd): ${projectRoot}`);

    try {
        const { stdout, stderr } = await execAsync(command, {
            cwd: projectRoot, // CRITICAL: Set CWD to project root so Python can find folders
            env: {
                ...process.env,
                GOOGLE_API_KEY: effectiveApiKey
            },
            timeout: 120000 // 2 minute timeout
        });

        console.log("[INGEST API] Python STDOUT:");
        console.log(stdout);

        if (stderr) {
            console.warn("[INGEST API] Python STDERR (may be informational):");
            console.warn(stderr);
        }

    } catch (execError) {
        console.error("[INGEST API] ==============================================");
        console.error("[INGEST API] PYTHON EXECUTION FAILED!");
        console.error("[INGEST API] Error Message:", execError.message);
        if (execError.stdout) console.error("[INGEST API] STDOUT:", execError.stdout);
        if (execError.stderr) console.error("[INGEST API] STDERR:", execError.stderr);
        console.error("[INGEST API] ==============================================");

        return NextResponse.json({
            error: "Grading Script Failed",
            details: execError.stderr || execError.message,
            command: command
        }, { status: 500 });
    }

    // ============================================================
    // PHASE 6: THE FILE HUNT (Verify Report Exists)
    // ============================================================
    console.log(`[INGEST API] Hunting for report at: ${reportPath}`);

    if (!existsSync(reportPath)) {
        console.error(`[INGEST API] CRITICAL: Report file NOT FOUND at ${reportPath}`);
        return NextResponse.json({
            error: "Report Not Generated",
            details: `Python script finished, but report file '${reportFilename}' was not generated at expected path.`,
            expectedPath: reportPath
        }, { status: 500 });
    }

    console.log(`[INGEST API] Report file FOUND!`);

    // ============================================================
    // PHASE 7: INJECT METADATA INTO REPORT
    // ============================================================
    try {
        const reportContent = await readFile(reportPath, 'utf8');
        let reportJson = JSON.parse(reportContent);

        // Inject User-Provided Data
        reportJson.agent_name = agentName;
        reportJson.agent_role = agentRole;
        reportJson.source_file = filename;
        reportJson.processed_at = new Date().toISOString();

        await writeFile(reportPath, JSON.stringify(reportJson, null, 2));
        console.log(`[INGEST API] Metadata injected successfully.`);

    } catch (metaError) {
        console.error("[INGEST API] Metadata Injection Error:", metaError);
        // Non-fatal: Report exists, just couldn't add extra metadata
        // Still return success but log the issue
    }

    // ============================================================
    // PHASE 8: RETURN SUCCESS
    // ============================================================
    console.log(`[INGEST API] SUCCESS! Returning reportFile: ${reportFilename}`);
    return NextResponse.json({ success: true, reportFile: reportFilename });
}
