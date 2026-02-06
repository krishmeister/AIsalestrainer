
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
    try {
        const reportsDir = path.join(process.cwd(), '../call_reports');

        if (!fs.existsSync(reportsDir)) {
            return NextResponse.json({
                reports: [],
                team_score: 0,
                total_calls: 0,
                compliance_rate: 100,
                revenue_protected: 0,
                chart_data: []
            });
        }

        const files = fs.readdirSync(reportsDir).filter(file => file.endsWith('.json'));

        const reports = files.map(file => {
            const filePath = path.join(reportsDir, file);
            const content = fs.readFileSync(filePath, 'utf8');
            const stats = fs.statSync(filePath);

            // Get date from processed_at field or file stats
            const dateObj = stats.mtime || stats.birthtime;
            const dateFormatted = dateObj.toLocaleDateString('en-US', {
                month: 'short',
                day: '2-digit',
                year: 'numeric'
            });
            const timeFormatted = dateObj.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit'
            });

            try {
                const json = JSON.parse(content);
                return {
                    filename: file,
                    date: dateFormatted,
                    time: timeFormatted,
                    dateObj: dateObj, // Keep raw date for sorting/charting
                    ...json
                };
            } catch (e) {
                console.error(`Failed to parse ${file}`, e);
                return null;
            }
        }).filter(item => item !== null);

        // ===== CALCULATE REAL METRICS =====

        // 1. Team AI Score (average of all overall_score values)
        let team_score = 0;
        if (reports.length > 0) {
            const totalScore = reports.reduce((acc, r) => acc + (r.overall_score || 0), 0);
            team_score = Math.round(totalScore / reports.length);
        }

        // 2. Compliance Rate
        // Calculate based on critical feedback - % of calls with no "Violation" type feedback
        // OR based on having a score >= 70 (considered "compliant")
        let compliance_rate = 100;
        if (reports.length > 0) {
            const compliantCalls = reports.filter(r => {
                // A call is compliant if score >= 70 OR no "Violation" feedback
                const hasViolation = (r.critical_feedback || []).some(f =>
                    f.type === 'Violation' || f.type === 'Critical Issue'
                );
                return !hasViolation && (r.overall_score || 0) >= 70;
            }).length;
            compliance_rate = Math.round((compliantCalls / reports.length) * 100 * 10) / 10;
        }

        // 3. Revenue Protected
        // Calculate based on "Booked" outcomes
        // Assume each booked call = $31k average solar deal (industry average)
        const DEAL_VALUE = 31000; // $31k average residential solar deal
        const bookedCalls = reports.filter(r =>
            r.outcome === 'Booked' || r.outcome === 'Closed' || r.outcome === 'Won'
        ).length;
        const revenue_protected = bookedCalls * DEAL_VALUE;

        // 4. Chart Data - Group scores by day
        const chartMap = {};
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        reports.forEach(r => {
            const date = new Date(r.dateObj);
            const dayName = dayNames[date.getDay()];
            const dateKey = date.toISOString().split('T')[0]; // YYYY-MM-DD

            if (!chartMap[dateKey]) {
                chartMap[dateKey] = {
                    name: dayName,
                    date: dateKey,
                    scores: [],
                    count: 0
                };
            }
            chartMap[dateKey].scores.push(r.overall_score || 0);
            chartMap[dateKey].count++;
        });

        // Convert to array and calculate averages
        let chart_data = Object.values(chartMap)
            .map(day => ({
                name: day.name,
                date: day.date,
                score: Math.round(day.scores.reduce((a, b) => a + b, 0) / day.scores.length),
                calls: day.count
            }))
            .sort((a, b) => new Date(a.date) - new Date(b.date));

        // If we have less than 7 days of data, pad with the last 7 days
        if (chart_data.length < 7) {
            const today = new Date();
            const last7Days = [];

            for (let i = 6; i >= 0; i--) {
                const date = new Date(today);
                date.setDate(date.getDate() - i);
                const dateKey = date.toISOString().split('T')[0];
                const dayName = dayNames[date.getDay()];

                const existing = chart_data.find(d => d.date === dateKey);
                if (existing) {
                    last7Days.push(existing);
                } else {
                    // Add placeholder with 0 or interpolated value
                    last7Days.push({
                        name: dayName,
                        date: dateKey,
                        score: team_score || 0, // Use team average as baseline
                        calls: 0
                    });
                }
            }
            chart_data = last7Days;
        }

        // 5. Calculate week-over-week trend
        let trend_percent = 0;
        if (chart_data.length >= 2) {
            const recentScores = chart_data.slice(-3).map(d => d.score).filter(s => s > 0);
            const olderScores = chart_data.slice(0, 3).map(d => d.score).filter(s => s > 0);

            if (recentScores.length > 0 && olderScores.length > 0) {
                const recentAvg = recentScores.reduce((a, b) => a + b, 0) / recentScores.length;
                const olderAvg = olderScores.reduce((a, b) => a + b, 0) / olderScores.length;

                if (olderAvg > 0) {
                    trend_percent = Math.round(((recentAvg - olderAvg) / olderAvg) * 100);
                }
            }
        }

        // Sort reports by newest first
        const sortedReports = reports
            .sort((a, b) => new Date(b.dateObj) - new Date(a.dateObj))
            .map(r => {
                const { dateObj, ...rest } = r; // Remove dateObj from response
                return rest;
            });

        return NextResponse.json({
            reports: sortedReports,
            team_score,
            total_calls: reports.length,
            compliance_rate,
            revenue_protected,
            chart_data,
            trend_percent
        });

    } catch (error) {
        console.error("Stats API Error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
