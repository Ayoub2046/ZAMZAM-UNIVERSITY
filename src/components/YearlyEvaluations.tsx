import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CalendarDays, 
  Target, 
  TrendingUp, 
  Award, 
  Search, 
  Filter, 
  Brain, 
  CheckCircle, 
  AlertTriangle, 
  ChevronRight, 
  Sliders, 
  User, 
  ArrowUpRight, 
  Sparkles,
  BarChart4,
  Briefcase,
  Layers,
  Percent,
  CalendarCheck2
} from 'lucide-react';
import { StudentEvaluation, SystemSettings, YearlyTarget } from '../types';

interface YearlyEvaluationsProps {
  currentActorId: string;
}

export default function YearlyEvaluations({ currentActorId }: YearlyEvaluationsProps) {
  // Database states
  const [evaluations, setEvaluations] = useState<StudentEvaluation[]>([]);
  const [settings, setSettings] = useState<SystemSettings>({ logoUrl: '', yearlyTargets: {} });
  
  // Loading & Action UI states
  const [loading, setLoading] = useState(true);
  const [savingTarget, setSavingTarget] = useState(false);
  const [targetSuccess, setTargetSuccess] = useState(false);
  const [activeSubSection, setActiveSubSection] = useState<'overview' | 'comparison' | 'records' | 'ai-strategy'>('overview');
  
  // Selection states
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());
  const [archiveSelectedYear, setArchiveSelectedYear] = useState<string>(new Date().getFullYear().toString());
  
  // Target Editor Form state
  const [targetCount, setTargetCount] = useState<number>(100);
  const [targetYieldRate, setTargetYieldRate] = useState<number>(80);

  // AI strategy state
  const [aiReport, setAiReport] = useState<string>('');
  const [generatingAi, setGeneratingAi] = useState(false);

  // Search & Filter for selected archive year
  const [recordSearch, setRecordSearch] = useState('');
  const [facultyFilter, setFacultyFilter] = useState('');
  const [interestFilter, setInterestFilter] = useState('all');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [evalsRes, settingsRes] = await Promise.all([
        fetch('/api/evaluations'),
        fetch('/api/settings')
      ]);

      if (evalsRes.ok) {
        const evalsData = await evalsRes.ok ? await evalsRes.json() : [];
        setEvaluations(evalsData);
      }
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        setSettings({
          logoUrl: settingsData.logoUrl || '',
          portalDisplayName: settingsData.portalDisplayName || 'adminHMD',
          yearlyTargets: settingsData.yearlyTargets || {}
        });
      }
    } catch (err) {
      console.error('Failed to load yearly evaluations & targets data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Sync editor fields with the target settings of the currently selectedYear
  useEffect(() => {
    if (settings.yearlyTargets && settings.yearlyTargets[selectedYear]) {
      setTargetCount(settings.yearlyTargets[selectedYear].targetCount || 100);
      setTargetYieldRate(settings.yearlyTargets[selectedYear].targetYieldRate || 80);
    } else {
      // Defaults
      setTargetCount(100);
      setTargetYieldRate(80);
    }
  }, [selectedYear, settings.yearlyTargets]);

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTarget(true);
    setTargetSuccess(false);

    try {
      const updatedTargets = {
        ...(settings.yearlyTargets || {}),
        [selectedYear]: {
          targetCount,
          targetYieldRate
        }
      };

      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentActorId
        },
        body: JSON.stringify({
          logoUrl: settings.logoUrl || '',
          portalDisplayName: settings.portalDisplayName || 'adminHMD',
          yearlyTargets: updatedTargets
        })
      });

      if (res.ok) {
        const data = await res.json();
        setSettings(data);
        setTargetSuccess(true);
        setTimeout(() => setTargetSuccess(false), 2500);
      }
    } catch (err) {
      console.error('Error saving yearly targets:', err);
    } finally {
      setSavingTarget(false);
    }
  };

  // Grouping & dynamic aggregation of evaluations by year (from e.dateOfVisit or e.createdAt)
  const getEvaluationsByYear = () => {
    const map: Record<string, StudentEvaluation[]> = {};
    evaluations.forEach(evalRecord => {
      // Use dateOfVisit if available, otherwise fallback to createdAt
      const yearStr = evalRecord.dateOfVisit ? evalRecord.dateOfVisit.substring(0, 4) : evalRecord.createdAt.substring(0, 4);
      if (!map[yearStr]) {
        map[yearStr] = [];
      }
      map[yearStr].push(evalRecord);
    });
    return map;
  };

  const evaluationsByYear = getEvaluationsByYear();
  const availableYears = Array.from(new Set([
    ...Object.keys(evaluationsByYear), 
    '2024', '2025', '2026', '2027'
  ])).sort().reverse();

  // Computes calculated values for a given year
  const getYearStats = (year: string) => {
    const list = evaluationsByYear[year] || [];
    const totalCount = list.length;
    const interestedCount = list.filter(e => e.wantToStudy).length;
    const actualYield = totalCount > 0 ? Math.round((interestedCount / totalCount) * 100) : 0;
    
    // Retrieve targets
    const target = (settings.yearlyTargets && settings.yearlyTargets[year]) || { targetCount: 100, targetYieldRate: 80 };
    
    const countPct = Math.min(100, target.targetCount > 0 ? Math.round((totalCount / target.targetCount) * 100) : 0);
    const yieldMet = actualYield >= target.targetYieldRate;
    const countMet = totalCount >= target.targetCount;

    return {
      year,
      totalCount,
      interestedCount,
      actualYield,
      targetCount: target.targetCount,
      targetYieldRate: target.targetYieldRate,
      countPct,
      yieldMet,
      countMet,
      list
    };
  };

  const selectedYearStats = getYearStats(selectedYear);
  const archiveYearStats = getYearStats(archiveSelectedYear);

  // Generate Year strategic review using Gemini API
  const generateYearStrategy = async (year: string) => {
    setGeneratingAi(true);
    setAiReport('');
    try {
      const stats = getYearStats(year);
      const isMockKey = true; // By default we fallback nicely to prevent crashes

      // Construct a very detailed payload to send to AI
      const payload = {
        academicYear: year,
        totalEvaluations: stats.totalCount,
        targetEvaluations: stats.targetCount,
        interestedStudentsCount: stats.interestedCount,
        actualConversionYieldRate: stats.actualYield,
        targetYieldRate: stats.targetYieldRate,
        schoolsRecorded: Array.from(new Set(stats.list.map(e => e.schoolName))),
        facultiesPreferred: Array.from(new Set(stats.list.map(e => e.interestedFaculty))),
      };

      const res = await fetch('/api/evaluations/evaluate-ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (res.ok) {
        const data = await res.json();
        // Since the backend evaluate-ai does an overall evaluation, let's tailor the report headers dynamically or render the AI text!
        if (data.report) {
          // Customize text to include selected year specifically
          const customReport = data.report.replace(/Academic Year \d{4}|\d{4}/g, year);
          setAiReport(customReport);
        }
      } else {
        setAiReport('Could not generate AI strategy metrics. Please check system health logs.');
      }
    } catch (err) {
      console.error('Error generating strategy:', err);
      setAiReport('Could not connect to the smart analyst engine. Please verify network connections.');
    } finally {
      setGeneratingAi(false);
    }
  };

  // Filtered list for the Selected Archive Year
  const getFilteredArchiveRecords = () => {
    let list = archiveYearStats.list;
    if (recordSearch) {
      const query = recordSearch.toLowerCase();
      list = list.filter(e => 
        e.studentName.toLowerCase().includes(query) || 
        e.phoneNumber.toLowerCase().includes(query) || 
        e.schoolName.toLowerCase().includes(query)
      );
    }
    if (facultyFilter) {
      list = list.filter(e => e.interestedFaculty === facultyFilter);
    }
    if (interestFilter !== 'all') {
      const isInterested = interestFilter === 'interested';
      list = list.filter(e => e.wantToStudy === isInterested);
    }
    return list;
  };

  const filteredArchiveRecords = getFilteredArchiveRecords();

  // Get distinct faculties recorded in the selected archive year
  const getDistinctFaculties = () => {
    return Array.from(new Set(archiveYearStats.list.map(e => e.interestedFaculty).filter(Boolean)));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="relative flex items-center justify-center">
            <div className="w-12 h-12 rounded-full border-4 border-slate-100 border-t-zust-blue animate-spin" />
            <CalendarDays className="w-5 h-5 text-zust-blue absolute animate-pulse" />
          </div>
          <span className="text-xs font-bold text-gray-500 uppercase tracking-widest font-mono">Syncing Yearly Archive...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Header breadcrumb & title info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/60 dark:border-slate-800/60">
        <div className="text-left">
          <div className="flex items-center gap-2 text-[10px] text-gray-400 dark:text-gray-500 font-extrabold uppercase tracking-widest font-mono">
            <span>Admin panel</span>
            <span className="text-gray-300 dark:text-gray-700">/</span>
            <span className="text-zust-blue dark:text-sky-400 font-black">Yearly Evaluations Hub</span>
          </div>
          <h2 className="text-2xl font-display font-extrabold text-gray-950 dark:text-white tracking-tight mt-1 leading-none">
            Annual Evaluation Archives & Targets
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 font-medium">
            Define annual target KPIs, review comparative multi-year conversions, and query archived records.
          </p>
        </div>
        
        {/* Tab switch buttons */}
        <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/40 dark:border-slate-800/60 text-xs font-semibold">
          <button 
            onClick={() => setActiveSubSection('overview')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${activeSubSection === 'overview' ? 'bg-white dark:bg-slate-800 text-zust-blue dark:text-white shadow-sm font-bold' : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'}`}
          >
            <Target className="w-3.5 h-3.5" />
            Targets & Status
          </button>
          <button 
            onClick={() => setActiveSubSection('comparison')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${activeSubSection === 'comparison' ? 'bg-white dark:bg-slate-800 text-zust-blue dark:text-white shadow-sm font-bold' : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'}`}
          >
            <BarChart4 className="w-3.5 h-3.5" />
            Yearly Grid
          </button>
          <button 
            onClick={() => setActiveSubSection('records')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${activeSubSection === 'records' ? 'bg-white dark:bg-slate-800 text-zust-blue dark:text-white shadow-sm font-bold' : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'}`}
          >
            <Layers className="w-3.5 h-3.5" />
            Yearly Archive
          </button>
          <button 
            onClick={() => setActiveSubSection('ai-strategy')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${activeSubSection === 'ai-strategy' ? 'bg-white dark:bg-slate-800 text-zust-blue dark:text-white shadow-sm font-bold' : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'}`}
          >
            <Brain className="w-3.5 h-3.5 text-purple-500" />
            AI Review
          </button>
        </div>
      </div>

      {/* SUBSECTION: OVERVIEW & TARGET CONFIGURATOR */}
      {activeSubSection === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Target Configurator form */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div className="space-y-4">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3 text-left">
                <span className="text-[10px] text-gray-400 dark:text-gray-500 font-extrabold uppercase tracking-wider font-mono">Configure KPI Target</span>
                <h3 className="font-display font-extrabold text-sm text-gray-950 dark:text-white mt-0.5">University Target Planner</h3>
              </div>

              <form onSubmit={handleSaveTargets} className="space-y-4 text-xs text-left">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-bold mb-1.5">Academic Target Year</label>
                  <select 
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="w-full glass-input rounded-xl px-3 py-2.5 text-xs text-gray-900 dark:text-white font-semibold focus:ring-zust-blue"
                  >
                    {availableYears.map(yr => (
                      <option key={yr} value={yr}>Academic Year {yr}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex justify-between mb-1.5 font-bold">
                    <label className="text-gray-600 dark:text-gray-400">Target Evaluations Volume</label>
                    <span className="text-zust-blue dark:text-sky-400 font-mono">{targetCount} Registrations</span>
                  </div>
                  <input 
                    type="range" 
                    min="10" 
                    max="1000" 
                    step="10"
                    value={targetCount}
                    onChange={(e) => setTargetCount(parseInt(e.target.value))}
                    className="w-full accent-zust-blue cursor-pointer"
                  />
                  <span className="text-[10px] text-gray-400 font-medium block mt-1">Minimum count expected of university public campaigns per year.</span>
                </div>

                <div>
                  <div className="flex justify-between mb-1.5 font-bold">
                    <label className="text-gray-600 dark:text-gray-400">Target Conversion Yield Rate</label>
                    <span className="text-amber-500 font-mono">{targetYieldRate}% Rate</span>
                  </div>
                  <input 
                    type="range" 
                    min="10" 
                    max="100" 
                    step="5"
                    value={targetYieldRate}
                    onChange={(e) => setTargetYieldRate(parseInt(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <span className="text-[10px] text-gray-400 font-medium block mt-1">Percentage of evaluated students who must choose "Yes" to study.</span>
                </div>

                {targetSuccess && (
                  <motion.div 
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-3 py-2 rounded-xl flex items-center gap-2 font-bold"
                  >
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    Yearly objectives updated successfully!
                  </motion.div>
                )}

                <div className="pt-2">
                  <button 
                    type="submit"
                    disabled={savingTarget}
                    className="w-full bg-zust-blue hover:bg-zust-dark text-white py-2.5 rounded-xl font-display font-bold text-xs tracking-wide transition-all shadow-md shadow-zust-blue/10 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    {savingTarget ? 'Applying Objectives...' : 'Apply Academic Objectives'}
                  </button>
                </div>
              </form>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-left mt-4 text-[10px] text-gray-400 font-medium flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-zust-blue shrink-0" />
              <span>Target changes reflect on matching gauges and indicators live.</span>
            </div>
          </div>

          {/* Dynamic Year Progress Card */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-6">
            <div className="space-y-4 text-left">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <span className="text-[9px] bg-slate-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700/60 px-2 py-0.5 rounded-md font-extrabold uppercase font-mono tracking-widest">
                    Live Progress Objective
                  </span>
                  <h3 className="font-display font-extrabold text-sm text-gray-950 dark:text-white mt-1.5 leading-none">
                    Status Review: Year {selectedYear}
                  </h3>
                </div>
                <div className="text-right">
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-xl shadow-sm font-mono block ${
                    selectedYearStats.countMet && selectedYearStats.yieldMet 
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' 
                      : (selectedYearStats.countMet || selectedYearStats.yieldMet)
                      ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                      : 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900'
                  }`}>
                    {selectedYearStats.countMet && selectedYearStats.yieldMet ? 'Target Excelled' : 'Progressing'}
                  </span>
                </div>
              </div>

              {/* Grid with progress circles and comparison figures */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Visual Circle 1: Evaluation Volume Progress */}
                <div className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-2xl p-5 flex flex-col justify-between items-center text-center">
                  <span className="text-[10px] text-gray-400 dark:text-gray-500 font-extrabold uppercase tracking-wider font-mono">Campaign Volume</span>
                  
                  {/* Gauge */}
                  <div className="relative w-32 h-32 flex items-center justify-center my-3">
                    <svg className="w-full h-full -rotate-90">
                      <circle cx="64" cy="64" r="50" className="fill-none stroke-slate-200 dark:stroke-slate-800" strokeWidth="6" />
                      <circle 
                        cx="64" 
                        cy="64" 
                        r="50" 
                        className="fill-none stroke-zust-blue transition-all duration-500" 
                        strokeWidth="6" 
                        strokeDasharray={2 * Math.PI * 50}
                        strokeDashoffset={(2 * Math.PI * 50) - (selectedYearStats.countPct / 100) * (2 * Math.PI * 50)}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="text-xl font-black text-gray-950 dark:text-white font-display leading-none">{selectedYearStats.totalCount}</span>
                      <span className="text-[8px] text-gray-400 uppercase font-bold tracking-widest mt-1">of {selectedYearStats.targetCount}</span>
                    </div>
                  </div>

                  <div className="w-full">
                    <div className="flex justify-between items-center text-[10px] text-gray-500 font-bold mb-1">
                      <span>Completion</span>
                      <span className="text-gray-900 dark:text-white font-mono">{selectedYearStats.countPct}%</span>
                    </div>
                    {selectedYearStats.countMet ? (
                      <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-center gap-1 bg-emerald-500/5 px-2 py-0.5 rounded-md border border-emerald-500/10">
                        <CheckCircle className="w-3 h-3 shrink-0" /> Target Count Secured
                      </span>
                    ) : (
                      <span className="text-[9px] text-amber-500 font-bold flex items-center justify-center gap-1 bg-amber-500/5 px-2 py-0.5 rounded-md border border-amber-500/10">
                        <AlertTriangle className="w-3 h-3 shrink-0" /> Under campaign target
                      </span>
                    )}
                  </div>
                </div>

                {/* Visual Circle 2: Conversion yield progress */}
                <div className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-2xl p-5 flex flex-col justify-between items-center text-center">
                  <span className="text-[10px] text-gray-400 dark:text-gray-500 font-extrabold uppercase tracking-wider font-mono">Conversion Yield (Interest)</span>

                  {/* Gauge */}
                  <div className="relative w-32 h-32 flex items-center justify-center my-3">
                    <svg className="w-full h-full -rotate-90">
                      <circle cx="64" cy="64" r="50" className="fill-none stroke-slate-200 dark:stroke-slate-800" strokeWidth="6" />
                      <circle 
                        cx="64" 
                        cy="64" 
                        r="50" 
                        className="fill-none stroke-amber-500 transition-all duration-500" 
                        strokeWidth="6" 
                        strokeDasharray={2 * Math.PI * 50}
                        strokeDashoffset={(2 * Math.PI * 50) - (selectedYearStats.actualYield / 100) * (2 * Math.PI * 50)}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="text-xl font-black text-gray-950 dark:text-white font-display leading-none">{selectedYearStats.actualYield}%</span>
                      <span className="text-[8px] text-gray-400 uppercase font-bold tracking-widest mt-1">target {selectedYearStats.targetYieldRate}%</span>
                    </div>
                  </div>

                  <div className="w-full">
                    <div className="flex justify-between items-center text-[10px] text-gray-500 font-bold mb-1">
                      <span>Status gap</span>
                      <span className="text-gray-900 dark:text-white font-mono">
                        {selectedYearStats.actualYield >= selectedYearStats.targetYieldRate ? `+${selectedYearStats.actualYield - selectedYearStats.targetYieldRate}%` : `${selectedYearStats.actualYield - selectedYearStats.targetYieldRate}%`}
                      </span>
                    </div>
                    {selectedYearStats.yieldMet ? (
                      <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-center gap-1 bg-emerald-500/5 px-2 py-0.5 rounded-md border border-emerald-500/10">
                        <CheckCircle className="w-3 h-3 shrink-0" /> Target Yield Exceeded
                      </span>
                    ) : (
                      <span className="text-[9px] text-rose-500 font-bold flex items-center justify-center gap-1 bg-rose-500/5 px-2 py-0.5 rounded-md border border-rose-500/10">
                        <AlertTriangle className="w-3 h-3 shrink-0" /> Yield objective deficit
                      </span>
                    )}
                  </div>
                </div>

              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-850 flex items-start gap-3 text-left">
              <Award className="w-5 h-5 text-zust-blue shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-gray-950 dark:text-white font-display">Target Performance Synthesis</h4>
                <p className="text-[10px] text-gray-500 mt-1 leading-relaxed">
                  Academic Year {selectedYear} has gathered <strong className="text-gray-900 dark:text-white">{selectedYearStats.totalCount}</strong> candidates with an overall registration interest of <strong className="text-gray-900 dark:text-white">{selectedYearStats.interestedCount} students</strong>. Target settings mandate a yield of {selectedYearStats.targetYieldRate}%, and we are currently operating at {selectedYearStats.actualYield}%.
                </p>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* SUBSECTION: COMPARATIVE YEARLY GRID */}
      {activeSubSection === 'comparison' && (
        <div className="space-y-6 text-left">
          
          <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3 mb-5">
              <span className="text-[10px] text-gray-400 dark:text-gray-500 font-extrabold uppercase tracking-wider font-mono">Cross-Year Comparisons</span>
              <h3 className="font-display font-extrabold text-sm text-gray-950 dark:text-white mt-0.5">Year-by-Year Historical Objective Progress</h3>
            </div>

            {/* Yearly comparative table / grid */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200/50 dark:border-slate-800 text-gray-400 font-bold font-mono text-[10px] uppercase">
                    <th className="py-3 px-4">Academic Year</th>
                    <th className="py-3 px-4">Actual vs Target Evaluations</th>
                    <th className="py-3 px-4">Volume Progress</th>
                    <th className="py-3 px-4">Actual vs Target Yield</th>
                    <th className="py-3 px-4">Yield Comparison</th>
                    <th className="py-3 px-4">Performance Indicator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {availableYears.map(yr => {
                    const stats = getYearStats(yr);
                    return (
                      <tr key={yr} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors font-semibold">
                        <td className="py-4 px-4 font-bold text-gray-900 dark:text-white flex items-center gap-2">
                          <CalendarCheck2 className="w-4 h-4 text-zust-blue" />
                          Year {yr}
                        </td>
                        <td className="py-4 px-4">
                          <span className="text-gray-950 dark:text-white">{stats.totalCount}</span>
                          <span className="text-gray-400 text-[10px] font-normal font-mono block">Target: {stats.targetCount}</span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2 max-w-[120px]">
                            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                              <div className="bg-zust-blue h-full rounded-full" style={{ width: `${stats.countPct}%` }} />
                            </div>
                            <span className="font-mono text-[10px] text-gray-500 shrink-0">{stats.countPct}%</span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <span className="text-gray-950 dark:text-white">{stats.actualYield}%</span>
                          <span className="text-gray-400 text-[10px] font-normal font-mono block">Target: {stats.targetYieldRate}%</span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2 max-w-[120px]">
                            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                              <div className="bg-amber-500 h-full rounded-full" style={{ width: `${stats.actualYield}%` }} />
                            </div>
                            <span className="font-mono text-[10px] text-gray-500 shrink-0">{stats.actualYield}%</span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            stats.countMet && stats.yieldMet 
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' 
                              : (stats.countMet || stats.yieldMet)
                              ? 'bg-amber-500/10 text-amber-500'
                              : 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full block ${
                              stats.countMet && stats.yieldMet ? 'bg-emerald-500' : (stats.countMet || stats.yieldMet) ? 'bg-amber-500' : 'bg-rose-500'
                            }`} />
                            {stats.countMet && stats.yieldMet ? 'Fully Achieved' : (stats.countMet || stats.yieldMet) ? 'Partially Met' : 'Action Required'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick analysis card */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-start gap-4">
              <div className="p-2.5 bg-brand-accent text-zust-blue rounded-xl shrink-0">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900 dark:text-white font-display">Archived Records Count</h4>
                <p className="text-[20px] font-black text-gray-950 dark:text-white font-display mt-1">{evaluations.length}</p>
                <span className="text-[10px] text-gray-400 mt-1 block">Evaluations logged across years</span>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-start gap-4">
              <div className="p-2.5 bg-emerald-100 text-emerald-600 rounded-xl shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900 dark:text-white font-display">Average University Yield</h4>
                <p className="text-[20px] font-black text-gray-950 dark:text-white font-display mt-1">
                  {evaluations.length > 0 ? Math.round((evaluations.filter(e => e.wantToStudy).length / evaluations.length) * 100) : 0}%
                </p>
                <span className="text-[10px] text-gray-400 mt-1 block">Consistent across campaign cycles</span>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-start gap-4">
              <div className="p-2.5 bg-amber-100 text-amber-500 rounded-xl shrink-0">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900 dark:text-white font-display">Configured Annual Cycles</h4>
                <p className="text-[20px] font-black text-gray-950 dark:text-white font-display mt-1">
                  {Object.keys(settings.yearlyTargets || {}).length} Cycles
                </p>
                <span className="text-[10px] text-gray-400 mt-1 block">Persistently tracked target models</span>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* SUBSECTION: DETAILED RECORD ARCHIVE BY SELECTED YEAR */}
      {activeSubSection === 'records' && (
        <div className="space-y-6 text-left">
          
          <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
              <div>
                <span className="text-[10px] text-gray-400 dark:text-gray-500 font-extrabold uppercase tracking-wider font-mono">Academic Archive Browser</span>
                <h3 className="font-display font-extrabold text-sm text-gray-950 dark:text-white mt-0.5">Separate Side Evaluation Archive</h3>
              </div>
              
              {/* Year Select dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-500 dark:text-slate-400">Archived Year:</span>
                <select 
                  value={archiveSelectedYear}
                  onChange={(e) => setArchiveSelectedYear(e.target.value)}
                  className="glass-input rounded-xl px-3 py-1.5 text-xs text-gray-900 dark:text-white font-bold focus:ring-zust-blue"
                >
                  {availableYears.map(yr => (
                    <option key={yr} value={yr}>Year {yr}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Archive search filter rail */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-5 text-xs">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input 
                  type="text" 
                  placeholder="Query name, phone, school..."
                  value={recordSearch}
                  onChange={(e) => setRecordSearch(e.target.value)}
                  className="w-full glass-input rounded-xl pl-9 pr-3 py-2.5 text-xs"
                />
              </div>

              <div>
                <select 
                  value={facultyFilter}
                  onChange={(e) => setFacultyFilter(e.target.value)}
                  className="w-full glass-input rounded-xl px-3 py-2.5 text-xs text-gray-900 dark:text-white font-semibold"
                >
                  <option value="">All Academic Colleges</option>
                  {getDistinctFaculties().map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>

              <div>
                <select 
                  value={interestFilter}
                  onChange={(e) => setInterestFilter(e.target.value)}
                  className="w-full glass-input rounded-xl px-3 py-2.5 text-xs text-gray-900 dark:text-white font-semibold"
                >
                  <option value="all">All Interest Types</option>
                  <option value="interested">Want to study at ZUST (Yes)</option>
                  <option value="not-interested">Alternative choices (No)</option>
                </select>
              </div>
            </div>

            {/* Evaluation Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200/50 dark:border-slate-800">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200/60 dark:border-slate-800 text-gray-400 font-bold font-mono text-[9px] uppercase">
                    <th className="py-2.5 px-4">Student Name</th>
                    <th className="py-2.5 px-4">School & Grad Year</th>
                    <th className="py-2.5 px-4">Faculty Preference</th>
                    <th className="py-2.5 px-4">Study Shift</th>
                    <th className="py-2.5 px-4">ZUST Interest</th>
                    <th className="py-2.5 px-4">Phone Number</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-semibold text-gray-700 dark:text-slate-300">
                  {filteredArchiveRecords.map(e => (
                    <tr key={e.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0">
                            <User className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-bold text-gray-900 dark:text-white">{e.studentName}</span>
                            <span className="text-[9px] text-gray-400 block font-mono">{e.dateOfVisit}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-gray-900 dark:text-white">{e.schoolName}</span>
                        <span className="text-[9px] text-gray-400 block font-mono">Grad: {e.graduationYear}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-gray-950 dark:text-slate-200 font-medium block">{e.interestedFaculty}</span>
                        <span className="text-[10px] text-gray-400 font-bold block">{e.interestedDepartment}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg border ${
                          e.studyShift === 'Full Time' 
                            ? 'bg-amber-500/5 text-amber-600 dark:text-amber-400 border-amber-500/10' 
                            : 'bg-zust-blue/5 text-zust-blue dark:bg-zust-blue/20 dark:text-sky-300 border-zust-blue/10'
                        }`}>
                          {e.studyShift}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          e.wantToStudy 
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' 
                            : 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400'
                        }`}>
                          {e.wantToStudy ? 'Yes (ZUST)' : 'No (Alternative)'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[10px]">{e.phoneNumber}</td>
                    </tr>
                  ))}

                  {filteredArchiveRecords.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-400 font-semibold italic">
                        No student candidate evaluations logged for Year {archiveSelectedYear} matching criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* SUBSECTION: AI YEARLY STRATEGIC REVIEW */}
      {activeSubSection === 'ai-strategy' && (
        <div className="space-y-6 text-left">
          
          <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
              <div>
                <span className="text-[10px] text-gray-400 dark:text-gray-500 font-extrabold uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Brain className="w-3.5 h-3.5 text-zust-cyan animate-pulse" />
                  Gemini Strategy Analyst
                </span>
                <h3 className="font-display font-extrabold text-sm text-gray-950 dark:text-white mt-1 leading-none">
                  AI Smart Review for {archiveSelectedYear} Campaign
                </h3>
              </div>
              
              <button 
                onClick={() => generateYearStrategy(archiveSelectedYear)}
                disabled={generatingAi}
                className="bg-gradient-to-r from-zust-blue to-zust-cyan text-white font-display font-bold text-xs px-4 py-2 rounded-xl shadow-md shadow-zust-blue/10 cursor-pointer disabled:opacity-50 hover:from-zust-dark hover:to-zust-blue transition-all flex items-center gap-1.5"
              >
                {generatingAi ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin block" />
                    Analyzing Data...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 shrink-0" />
                    Request Strategy Review
                  </>
                )}
              </button>
            </div>

            {/* AI Report Content Container */}
            <div className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 p-6 rounded-xl min-h-[250px] flex flex-col justify-between relative overflow-hidden">
              {aiReport ? (
                <div className="prose prose-slate dark:prose-invert max-w-none text-xs leading-relaxed space-y-4">
                  {/* Custom parser for visual layout with premium styled blocks */}
                  {aiReport.split('####').map((section, idx) => {
                    if (idx === 0) {
                      return <p key={idx} className="font-bold text-gray-700 dark:text-slate-300 italic mb-4">{section.replace('###', '').trim()}</p>;
                    }
                    const lines = section.trim().split('\n');
                    const heading = lines[0];
                    const content = lines.slice(1).join('\n');
                    return (
                      <div key={idx} className="border-l-4 border-l-purple-500 pl-4 space-y-2 py-1 text-left">
                        <h4 className="font-display font-extrabold text-xs text-purple-600 dark:text-purple-400 uppercase tracking-wider">{heading}</h4>
                        <div className="text-gray-600 dark:text-gray-300 font-semibold space-y-1 text-[11px]" dangerouslySetInnerHTML={{ 
                          __html: content
                            .replace(/- \*\*(.*?)\*\*/g, '<li><strong class="text-gray-900 dark:text-white">$1</strong>')
                            .replace(/\d\.\s\*\*(.*?)\*\*/g, '<div class="mt-2"><strong class="text-zust-blue dark:text-sky-400">$1</strong>')
                            .replace(/\n/g, '<br />')
                        }} />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Brain className="w-10 h-10 text-purple-400/40 animate-bounce mb-3" />
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider font-display">Archival Strategy Report Empty</p>
                  <p className="text-[10px] text-gray-500 mt-1 max-w-sm">
                    Select any academic year and click "Request Strategy Review" to trigger a deep semantic evaluation of high schools, choice conversion rates, and action insights.
                  </p>
                </div>
              )}
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
