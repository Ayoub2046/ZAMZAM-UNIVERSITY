import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BarChart, Calendar, TrendingUp, Sparkles, Printer, FileDown, Clock, HelpCircle, Check, X } from 'lucide-react';

interface ChartNode {
  label: string;
  visits: number;
  interested: number;
}

interface ReportData {
  daily: ChartNode[];
  monthly: ChartNode[];
  yearly: ChartNode[];
}

export default function ReportCharts() {
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [activeTab, setActiveTab] = useState<'daily' | 'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(true);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [generatingAi, setGeneratingAi] = useState(false);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/stats/reports');
      if (res.ok) {
        const data = await res.json();
        setReportData(data);
      }
    } catch (err) {
      console.error('Error fetching report tracking data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAIReport = async () => {
    try {
      setGeneratingAi(true);
      const res = await fetch('/api/evaluations/evaluate-ai', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setAiReport(data.report);
      }
    } catch (err) {
      console.error('Error generating AI evaluation report:', err);
    } finally {
      setGeneratingAi(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  useEffect(() => {
    fetchReports();
  }, []);

  if (loading || !reportData) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-2">
          <svg className="animate-spin h-10 w-10 text-zust-blue" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span className="text-sm font-semibold text-gray-500">Loading tracking reports...</span>
        </div>
      </div>
    );
  }

  const activeNodes = reportData[activeTab];

  // Helper values to draw high-quality SVG charts
  const maxVal = activeNodes && activeNodes.length > 0
    ? Math.max(...activeNodes.map(n => Math.max(n.visits, n.interested, 5)))
    : 10;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 30;
  const paddingBottom = 40;
  const chartHeight = 220;
  const chartWidth = 550;

  const getCoordinates = (index: number, val: number) => {
    const totalNodes = activeNodes.length;
    const x = paddingLeft + (index / Math.max(totalNodes - 1, 1)) * (chartWidth - paddingLeft - paddingRight);
    const y = paddingTop + (1 - val / maxVal) * (chartHeight - paddingTop - paddingBottom);
    return { x, y };
  };

  return (
    <div className="space-y-4">
      {/* Tab bar / Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="bg-slate-100/80 p-1 rounded-lg border border-slate-200/50 flex gap-0.5 self-start">
          {(['daily', 'monthly', 'yearly'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-display font-bold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === tab
                  ? 'bg-white text-zust-dark shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              {tab} Tracking
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleGenerateAIReport}
            disabled={generatingAi}
            className="bg-gradient-to-r from-zust-blue to-zust-cyan hover:from-zust-dark hover:to-zust-blue text-white rounded-lg px-3 py-1.5 text-xs font-display font-bold flex items-center gap-1 shadow-md shadow-zust-blue/10 transition-all cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {generatingAi ? 'Analyzing with AI...' : 'Request AI Evaluation'}
          </button>
          <button
            onClick={handlePrint}
            className="bg-white hover:bg-slate-50 text-gray-700 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-display font-bold flex items-center gap-1 shadow-sm transition-all cursor-pointer dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Printer className="w-3.5 h-3.5" /> Print / PDF Analysis
          </button>
        </div>
      </div>

      {/* Main Analysis Paper Card */}
      <div className="glass-panel rounded-lg p-4 shadow-sm border border-white/50 space-y-4">
        
        {/* Paper Header */}
        <div className="border-b border-slate-200/60 pb-2">
          <div className="flex items-center gap-2">
            <BarChart className="w-4.5 h-4.5 text-zust-blue" />
            <h2 className="text-sm font-display font-bold text-gray-900 tracking-tight">
              {activeTab === 'daily' ? 'Daily Visit Activity Feed' : activeTab === 'monthly' ? 'Monthly Interest Volume Analytics' : 'Yearly Academic Trend Analysis'}
            </h2>
          </div>
          <p className="text-[10px] text-gray-400 mt-0.5 font-medium">
            Comparative analysis of student registrations (Visits vs Confirmed University Study Interest)
          </p>
        </div>

        {/* The Custom Responsive SVG Chart */}
        <div className="bg-slate-50/50 rounded-lg p-2.5 border border-slate-100 flex flex-col items-center justify-center">
          {!activeNodes || activeNodes.length === 0 ? (
            <div className="h-[220px] flex flex-col items-center justify-center text-center p-6 text-gray-400">
              <BarChart className="w-8 h-8 text-slate-300 mb-2" />
              <p className="font-semibold text-xs text-gray-600">No Comparative Trend Data Found</p>
              <p className="text-[10px] max-w-sm mt-1">Please add or bulk-import student evaluations to generate interactive comparative timeline reports.</p>
            </div>
          ) : (
            <>
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="w-full max-w-[650px] mx-auto select-none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Background horizontal grid lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((p, idx) => {
                    const y = paddingTop + p * (chartHeight - paddingTop - paddingBottom);
                    const gridVal = Math.round((1 - p) * maxVal);
                    return (
                      <g key={idx}>
                        <line
                          x1={paddingLeft}
                          y1={y}
                          x2={chartWidth - paddingRight}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeWidth="1"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={paddingLeft - 8}
                          y={y + 4}
                          fill="#94a3b8"
                          fontSize="9"
                          fontFamily="sans-serif"
                          fontWeight="bold"
                          textAnchor="end"
                        >
                          {gridVal}
                        </text>
                      </g>
                    );
                  })}

                  {/* Draw Bars / Lines based on selection */}
                  {activeTab === 'monthly' || activeTab === 'yearly' ? (
                    // Draw Comparative Bars
                    activeNodes.map((node, index) => {
                      const nodeCount = activeNodes.length;
                      const xGroupWidth = (chartWidth - paddingLeft - paddingRight) / nodeCount;
                      const xCenter = paddingLeft + index * xGroupWidth + xGroupWidth / 2;
                      
                      const barWidth = Math.max(12, xGroupWidth * 0.25);
                      
                      // Total Visits Bar (Blue)
                      const visitsHeight = (node.visits / maxVal) * (chartHeight - paddingTop - paddingBottom);
                      const visitsY = chartHeight - paddingBottom - visitsHeight;

                      // Interested Bar (Emerald)
                      const interestedHeight = (node.interested / maxVal) * (chartHeight - paddingTop - paddingBottom);
                      const interestedY = chartHeight - paddingBottom - interestedHeight;

                      return (
                        <g key={index} className="transition-all duration-300">
                          {/* Visits Bar */}
                          <rect
                            x={xCenter - barWidth - 2}
                            y={visitsY}
                            width={barWidth}
                            height={visitsHeight}
                            fill="#13529a"
                            rx="3"
                            className="opacity-90 hover:opacity-100 cursor-pointer"
                          />
                          {/* Interested Bar */}
                          <rect
                            x={xCenter + 2}
                            y={interestedY}
                            width={barWidth}
                            height={interestedHeight}
                            fill="#00aeef"
                            rx="3"
                            className="opacity-90 hover:opacity-100 cursor-pointer"
                          />
                          {/* Labels */}
                          <text
                            x={xCenter}
                            y={chartHeight - paddingBottom + 16}
                            fill="#64748b"
                            fontSize="9"
                            fontFamily="sans-serif"
                            fontWeight="semibold"
                            textAnchor="middle"
                          >
                            {node.label}
                          </text>
                        </g>
                      );
                    })
                  ) : (
                    // Draw Interactive Area/Line chart for Daily view
                    <>
                      {/* Fill Areas */}
                      <path
                        d={`
                          M ${getCoordinates(0, 0).x} ${chartHeight - paddingBottom}
                          ${activeNodes.map((n, i) => `L ${getCoordinates(i, n.visits).x} ${getCoordinates(i, n.visits).y}`).join(' ')}
                          L ${getCoordinates(activeNodes.length - 1, 0).x} ${chartHeight - paddingBottom} Z
                        `}
                        fill="url(#visits-gradient)"
                        opacity="0.15"
                      />
                      <path
                        d={`
                          M ${getCoordinates(0, 0).x} ${chartHeight - paddingBottom}
                          ${activeNodes.map((n, i) => `L ${getCoordinates(i, n.interested).x} ${getCoordinates(i, n.interested).y}`).join(' ')}
                          L ${getCoordinates(activeNodes.length - 1, 0).x} ${chartHeight - paddingBottom} Z
                        `}
                        fill="url(#interested-gradient)"
                        opacity="0.15"
                      />

                      {/* Lines */}
                      <path
                        d={activeNodes.map((n, i) => `${i === 0 ? 'M' : 'L'} ${getCoordinates(i, n.visits).x} ${getCoordinates(i, n.visits).y}`).join(' ')}
                        fill="none"
                        stroke="#13529a"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                      <path
                        d={activeNodes.map((n, i) => `${i === 0 ? 'M' : 'L'} ${getCoordinates(i, n.interested).x} ${getCoordinates(i, n.interested).y}`).join(' ')}
                        fill="none"
                        stroke="#00aeef"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />

                      {/* Draw Nodes and labels */}
                      {activeNodes.map((node, index) => {
                        const coordVisits = getCoordinates(index, node.visits);
                        const coordInterested = getCoordinates(index, node.interested);
                        return (
                          <g key={index}>
                            {/* Visits circles */}
                            <circle cx={coordVisits.x} cy={coordVisits.y} r="4.5" fill="white" stroke="#13529a" strokeWidth="2.5" />
                            {/* Interested circles */}
                            <circle cx={coordInterested.x} cy={coordInterested.y} r="4.5" fill="white" stroke="#00aeef" strokeWidth="2.5" />
                            {/* Axis Label */}
                            <text
                              x={coordVisits.x}
                              y={chartHeight - paddingBottom + 16}
                              fill="#64748b"
                              fontSize="8"
                              fontFamily="sans-serif"
                              fontWeight="semibold"
                              textAnchor="middle"
                            >
                              {node.label.substring(5)} {/* MM-DD */}
                            </text>
                          </g>
                        );
                      })}
                    </>
                  )}

                  {/* Define gradients */}
                  <defs>
                    <linearGradient id="visits-gradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#13529a" />
                      <stop offset="100%" stopColor="#13529a" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="interested-gradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00aeef" />
                      <stop offset="100%" stopColor="#00aeef" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>

              {/* Chart Legend */}
              <div className="flex gap-6 mt-4 pt-4 border-t border-slate-100 text-xs font-semibold">
                <div className="flex items-center gap-1.5 text-gray-700">
                  <span className="w-3.5 h-3.5 bg-zust-blue rounded-md border border-zust-blue/20" />
                  Total Student Visits Tracked
                </div>
                <div className="flex items-center gap-1.5 text-gray-700 dark:text-slate-350">
                  <span className="w-3.5 h-3.5 bg-zust-cyan rounded-md border border-zust-cyan/20" />
                  Confirmed Study Interest Yes
                </div>
              </div>
            </>
          )}
        </div>

        {/* Detailed Metrics Table */}
        <div className="space-y-2">
          <h3 className="font-display font-semibold text-gray-900 text-xs flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-zust-blue" /> Detailed Activity Tracking Ledger
          </h3>
          <div className="overflow-hidden border border-slate-100 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-gray-500 font-semibold">
                  <th className="px-2.5 py-1.5">Timeline Interval</th>
                  <th className="px-2.5 py-1.5">Logged Visit Forms</th>
                  <th className="px-2.5 py-1.5">Interested Students</th>
                  <th className="px-2.5 py-1.5 text-right">Conversion Ratio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-gray-700">
                {activeNodes.map(node => {
                  const percent = node.visits > 0 ? Math.round((node.interested / node.visits) * 100) : 0;
                  return (
                    <tr key={node.label} className="hover:bg-slate-50/50">
                      <td className="px-2.5 py-1.5 font-mono font-bold text-zust-dark">{node.label}</td>
                      <td className="px-2.5 py-1.5">{node.visits} forms</td>
                      <td className="px-2.5 py-1.5">
                        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">
                          {node.interested} yes
                        </span>
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-bold text-gray-900">{percent}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Gemini AI Powered Analytical Report */}
      {(aiReport || generatingAi) && (
         <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-lg p-4 shadow-md border-l-2 border-l-zust-cyan space-y-2.5 no-print"
        >
          <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800 pb-2">
            <h3 className="font-display font-bold text-xs text-zust-blue dark:text-sky-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-zust-cyan animate-pulse" />
              ZUST AI Strategic Evaluation Report
            </h3>
            <span className="text-[9px] bg-brand-accent text-zust-blue font-bold px-1.5 py-0.5 rounded border border-zust-blue/20 dark:bg-zust-blue/25 dark:text-sky-300 dark:border-zust-blue/30">
              Gemini 3.5 Flash Active
            </span>
          </div>

          {generatingAi ? (
            <div className="py-8 flex flex-col items-center justify-center gap-2 text-zust-blue dark:text-sky-300">
              <svg className="animate-spin h-6 w-6 text-zust-cyan" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <div className="text-center">
                <p className="font-display font-bold text-xs">Generating Strategic Analysis...</p>
                <p className="text-[10px] text-zust-blue/70 dark:text-sky-400 mt-0.5">Gemini is synthesizing high school feeder rates and department yields...</p>
              </div>
            </div>
          ) : (
            <div className="text-gray-800 dark:text-slate-200 text-xs leading-relaxed prose max-w-none space-y-3 whitespace-pre-line font-medium p-3 bg-brand-accent/30 dark:bg-zust-blue/5 rounded-lg border border-zust-blue/10 dark:border-zust-blue/20">
              {aiReport}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
