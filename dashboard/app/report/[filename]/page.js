
import fs from 'fs';
import path from 'path';
import Link from 'next/link';
import { Download, PlayCircle } from 'lucide-react';

export default async function ReportDetail({ params }) {
    const { filename } = await params;
    const decodedFilename = decodeURIComponent(filename);

    const reportsDir = path.join(process.cwd(), '../call_reports');
    const filePath = path.join(reportsDir, decodedFilename);

    let report = null;
    let error = null;
    let fileDate = null;

    try {
        if (fs.existsSync(filePath)) {
            const content = fs.readFileSync(filePath, 'utf-8');
            report = JSON.parse(content);

            // Get file date
            const stats = fs.statSync(filePath);
            const dateObj = stats.mtime || stats.birthtime;
            fileDate = dateObj.toLocaleDateString('en-US', {
                month: 'short',
                day: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } else {
            error = "Report not found.";
        }
    } catch (e) {
        error = "Error reading report file.";
    }

    if (error || !report) {
        return (
            <div className="min-h-screen bg-gray-100 p-8 flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-800 mb-4">Error</h1>
                    <p className="text-red-500">{error || "Unknown error"}</p>
                    <Link href="/" className="text-blue-600 mt-4 inline-block hover:underline">Return to Dashboard</Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100 p-8">
            <div className="max-w-4xl mx-auto">
                <Link href="/" className="text-gray-600 mb-6 inline-flex items-center hover:text-gray-900 transition-colors">
                    &larr; <span className="ml-2">Back to Dashboard</span>
                </Link>

                <div className="bg-white shadow-lg rounded-xl overflow-hidden border border-gray-100">
                    <div className="bg-gray-50 px-4 py-3 lg:px-6 lg:py-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-lg">
                                {report.agent_name ? report.agent_name.charAt(0) : 'A'}
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-gray-800">{report.agent_name || "Unknown Agent"}</h1>
                                <p className="text-sm text-gray-500">{fileDate || "Sales Call Report"}</p>
                            </div>
                        </div>

                        <div className={`px-4 py-1.5 lg:px-5 lg:py-2 rounded-full font-bold text-base lg:text-lg shadow-sm border self-start sm:self-auto ${report.overall_score >= 90 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : report.overall_score < 70 ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                            {report.overall_score} / 100
                        </div>
                    </div>

                    <div className="p-4 lg:p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6 mb-6 lg:mb-8">
                            <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                                <p className="text-blue-600 font-medium text-sm uppercase tracking-wide">Outcome</p>
                                <p className="text-2xl font-bold text-gray-800 mt-1">{report.outcome}</p>
                            </div>

                            <div className="bg-purple-50 p-4 rounded-lg border border-purple-100 flex flex-col justify-between">
                                <div>
                                    <p className="text-purple-600 font-medium text-sm uppercase tracking-wide mb-2">Audio Playback</p>
                                    <div className="flex items-center gap-2 mb-3">
                                        <audio
                                            controls
                                            className="w-full h-10"
                                            src={`/api/audio?file=${report.source_file || decodedFilename.replace('Report_', '').replace('.json', '')}`}
                                        />
                                    </div>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500 truncate max-w-[150px]" title={report.source_file}>
                                        {report.source_file || "Audio File"}
                                    </span>
                                    <a
                                        href={`/api/audio?file=${report.source_file || decodedFilename.replace('Report_', '').replace('.json', '')}`}
                                        download
                                        className="flex items-center gap-1 text-purple-700 hover:text-purple-900 font-bold"
                                    >
                                        <Download className="w-4 h-4" /> Download
                                    </a>
                                </div>
                            </div>
                        </div>

                        <h2 className="text-xl font-bold mb-4 text-gray-800 flex items-center gap-2">
                            <span className="w-1 h-6 bg-indigo-500 rounded-full block"></span>
                            Critical Feedback
                        </h2>

                        <div className="space-y-4">
                            {report.critical_feedback && report.critical_feedback.map((item, index) => (
                                <div key={index} className={`p-6 rounded-xl transition-all hover:shadow-md bg-white border border-slate-200/60 shadow-[0_2px_8px_rgba(0,0,0,0.02)] ${item.type === 'Strength' ? 'border-l-4 border-l-emerald-500' : 'border-l-4 border-l-rose-500'}`}>
                                    <div className="flex justify-between items-start mb-3">
                                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border ${item.type === 'Strength' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'}`}>
                                            {item.type}
                                        </span>
                                        <span className="text-gray-400 text-xs font-mono bg-white px-2 py-1 rounded border border-gray-100">{item.timestamp}</span>
                                    </div>
                                    <p className="text-gray-800 leading-relaxed">{item.observation}</p>
                                    {item.rewrite && (
                                        <div className="mt-4 pt-3 border-t border-gray-200/50">
                                            <p className="text-xs font-bold text-gray-500 uppercase mb-1">Coach's Suggestion:</p>
                                            <p className="text-gray-700 italic bg-white p-3 rounded-md border border-gray-200 text-sm">"{item.rewrite}"</p>
                                        </div>
                                    )}
                                </div>
                            ))}
                            {(!report.critical_feedback || report.critical_feedback.length === 0) && (
                                <p className="text-gray-500 italic">No critical feedback provided.</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div >
    );
}
