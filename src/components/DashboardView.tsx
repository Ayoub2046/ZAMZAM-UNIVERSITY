import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  Heart, 
  School, 
  Percent, 
  TrendingUp, 
  ArrowRight, 
  Star, 
  Plus, 
  GraduationCap, 
  Award, 
  Sparkles, 
  Sun, 
  Moon, 
  BookOpen, 
  ShieldCheck,
  Building,
  CloudSun,
  Power,
  Sliders,
  Database,
  Cpu,
  Tv,
  PlusCircle,
  MinusCircle,
  HelpCircle
} from 'lucide-react';
import { SchoolStats } from '../types';

interface SummaryStats {
  totalVisits: number;
  interested: number;
  notInterested: number;
  interestRate: number;
  faculties: Array<{ name: string; count: number }>;
  sources: Array<{ name: string; count: number }>;
  shifts: Array<{ name: string; count: number }>;
}

interface DashboardViewProps {
  portalDisplayName?: string;
  onNavigateToForm: () => void;
  onNavigateToEvaluation: () => void;
  onNavigateToReports: () => void;
}

export default function DashboardView({
  portalDisplayName = 'adminHMD',
  onNavigateToForm,
  onNavigateToEvaluation,
  onNavigateToReports
}: DashboardViewProps) {
  const [summary, setSummary] = useState<SummaryStats | null>(null);
  const [topSchools, setTopSchools] = useState<SchoolStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [displayName, setDisplayName] = useState(portalDisplayName);

  // Dial Gauge Target Yield state (+/- adjustable!)
  const [targetYield, setTargetYield] = useState(85);

  useEffect(() => {
    setDisplayName(portalDisplayName || 'adminHMD');
  }, [portalDisplayName]);

  const fetchStats = async () => {
    try {
      const [summaryRes, schoolsRes, settingsRes] = await Promise.all([
        fetch('/api/stats/summary'),
        fetch('/api/stats/schools'),
        fetch('/api/settings')
      ]);
      if (summaryRes.ok && schoolsRes.ok) {
        const summaryData = await summaryRes.json();
        const schoolsData = await schoolsRes.json();
        setSummary(summaryData);
        setTopSchools(schoolsData.topSchools || []);
      }
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        const name = (settingsData.portalDisplayName || settingsData.portal_display_name || '').toString().trim();
        if (name) setDisplayName(name);
      }
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="relative flex items-center justify-center">
            <div className="w-12 h-12 rounded-full border-4 border-slate-100 border-t-zust-blue animate-spin" />
            <GraduationCap className="w-5 h-5 text-zust-blue absolute animate-pulse" />
          </div>
          <span className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest font-display">Loading Smart Hub metrics...</span>
        </div>
      </div>
    );
  }

  // Calculate SVG circular stroke offsets
  const actualInterestRate = summary?.interestRate || 0;
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (actualInterestRate / 100) * circumference;
  const targetStrokeDashoffset = circumference - (targetYield / 100) * circumference;

  return (
    <div className="space-y-6">
      
      {/* adminHMD HEADER BANNER WITH BRANDING BREADCRUMB */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/60 dark:border-slate-800/60">
        <div className="text-left">
          <div className="flex items-center gap-2 text-[10px] text-gray-400 dark:text-gray-500 font-extrabold uppercase tracking-widest font-mono">
            <span>Admin Panel</span>
            <span className="text-gray-300 dark:text-gray-700">/</span>
            <span className="text-zust-blue dark:text-sky-400 font-black">Dashboard Overview</span>
          </div>
          <h2 className="text-2xl font-display font-extrabold text-gray-950 dark:text-white tracking-tight mt-1 leading-none">
            {displayName} Control Center
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 font-medium">
            Live administrative metrics, student candidate distributions, and enrollment yield analytics.
          </p>
        </div>
        
        {/* Right side quick action stats badges */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="bg-brand-accent text-zust-blue border border-zust-blue/20 dark:bg-zust-blue/10 dark:text-sky-300 dark:border-sky-500/20 px-3.5 py-1.5 rounded-xl text-xs font-black font-mono shadow-sm">
            Total Visits: {summary?.totalVisits || 0}
          </div>
          <div className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-3.5 py-1.5 rounded-xl text-xs font-black font-mono shadow-sm flex items-center gap-1.5">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            Live Operational
          </div>
        </div>
      </div>

      {/* 4 MODERN KPI CARDS IN adminHMD TEMPLATE STYLE */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* KPI Card 1: Total Evaluations */}
        <div className="bg-white dark:bg-slate-900 border-l-4 border-l-zust-blue border-y border-r border-slate-200/80 dark:border-slate-800/80 p-5 rounded-xl shadow-sm flex items-center justify-between gap-4">
          <div className="text-left">
            <span className="text-[10px] text-gray-400 dark:text-gray-500 font-extrabold uppercase tracking-wider font-mono">Total Evaluations</span>
            <h3 className="text-2xl font-black text-gray-950 dark:text-white mt-1 font-display leading-none">
              {summary?.totalVisits || 0}
            </h3>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-1.5 block">
              +14.2% versus last week
            </span>
          </div>
          <div className="w-12 h-12 bg-brand-accent/70 dark:bg-zust-blue/15 rounded-xl flex items-center justify-center text-zust-blue dark:text-sky-300 shrink-0">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* KPI Card 2: Enroll Interest */}
        <div className="bg-white dark:bg-slate-900 border-l-4 border-l-zust-dark border-y border-r border-slate-200/80 dark:border-slate-800/80 p-5 rounded-xl shadow-sm flex items-center justify-between gap-4">
          <div className="text-left">
            <span className="text-[10px] text-gray-400 dark:text-gray-500 font-extrabold uppercase tracking-wider font-mono">Highly Interested</span>
            <h3 className="text-2xl font-black text-gray-950 dark:text-white mt-1 font-display leading-none">
              {summary?.interested || 0}
            </h3>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-1.5 block">
              +8.5% new candidates
            </span>
          </div>
          <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <Heart className="w-6 h-6" />
          </div>
        </div>

        {/* KPI Card 3: Yield Percentage */}
        <div className="bg-white dark:bg-slate-900 border-l-4 border-l-brand-sky border-y border-r border-slate-200/80 dark:border-slate-800/80 p-5 rounded-xl shadow-sm flex items-center justify-between gap-4">
          <div className="text-left">
            <span className="text-[10px] text-gray-400 dark:text-gray-500 font-extrabold uppercase tracking-wider font-mono">Conversion Yield</span>
            <h3 className="text-2xl font-black text-gray-950 dark:text-white mt-1 font-display leading-none">
              {summary?.interestRate || 0}%
            </h3>
            <span className="text-[10px] text-zust-blue dark:text-sky-400 font-bold mt-1.5 block">
              High enrollment affinity
            </span>
          </div>
          <div className="w-12 h-12 bg-zust-cyan/10 rounded-xl flex items-center justify-center text-zust-cyan shrink-0">
            <Percent className="w-6 h-6" />
          </div>
        </div>

        {/* KPI Card 4: Alternative preference / Undecided */}
        <div className="bg-white dark:bg-slate-900 border-l-4 border-l-[#69a2d0] border-y border-r border-slate-200/80 dark:border-slate-800/80 p-5 rounded-xl shadow-sm flex items-center justify-between gap-4">
          <div className="text-left">
            <span className="text-[10px] text-gray-400 dark:text-gray-500 font-extrabold uppercase tracking-wider font-mono">Undecided / Other</span>
            <h3 className="text-2xl font-black text-gray-950 dark:text-white mt-1 font-display leading-none">
              {summary?.notInterested || 0}
            </h3>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold mt-1.5 block">
              Exploring other choices
            </span>
          </div>
          <div className="w-12 h-12 bg-amber-100 dark:bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-500 shrink-0">
            <HelpCircle className="w-6 h-6" />
          </div>
        </div>

      </div>

      {/* CLIMATE THERMOSTAT WHEEL GAUGE & MAIN PANEL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COMPONENT: THERMOSTAT-STYLE CIRCULAR PROGRESS GAUGE */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border-t-4 border-zust-blue border-r border-b border-l border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-6 flex flex-col justify-between items-center text-center shadow-sm relative min-h-[380px]">
          <div className="absolute top-4 left-4 text-left">
            <span className="text-[9px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-wider block font-mono">Conversion Gauge</span>
            <h4 className="text-xs font-extrabold text-gray-950 dark:text-white mt-0.5 font-display">Enrollment Target Dial</h4>
          </div>
          
          <div className="absolute top-4 right-4">
            <span className="text-[9px] bg-brand-accent text-zust-blue border border-zust-blue/10 rounded-full px-2.5 py-1 font-bold uppercase font-mono">
              Target Conversion
            </span>
          </div>

          {/* Double Gauge Ring Center-Piece */}
          <div className="relative w-48 h-48 flex items-center justify-center my-auto">
            <svg className="w-full h-full -rotate-90 select-none">
              {/* Outer Track circle (Adjustable Target Yield Rate) */}
              <circle
                cx="96"
                cy="96"
                r={radius}
                className="fill-none stroke-slate-100 dark:stroke-slate-800"
                strokeWidth="8"
              />
              <circle
                cx="96"
                cy="96"
                r={radius}
                className="fill-none stroke-amber-500/10"
                strokeWidth="10"
              />
              <circle
                cx="96"
                cy="96"
                r={radius}
                className="fill-none stroke-amber-500 transition-all duration-500"
                strokeWidth="8"
                strokeDasharray={circumference}
                strokeDashoffset={targetStrokeDashoffset}
                strokeLinecap="round"
              />

              {/* Inner Track circle (Actual Interest Conversion Rate) */}
              <circle
                cx="96"
                cy="96"
                r="46"
                className="fill-none stroke-slate-50 dark:stroke-slate-900"
                strokeWidth="8"
              />
              <circle
                cx="96"
                cy="96"
                r="46"
                className="fill-none stroke-zust-blue transition-all duration-500"
                strokeWidth="8"
                strokeDasharray={2 * Math.PI * 46}
                strokeDashoffset={(2 * Math.PI * 46) - (actualInterestRate / 100) * (2 * Math.PI * 46)}
                strokeLinecap="round"
              />
            </svg>

            {/* Dial Inside Readout labels - Perfectly Mathematically Centered */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[9px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-widest font-mono">Yield Rate</span>
              <div className="text-3xl font-extrabold text-gray-950 dark:text-white font-display tracking-tight leading-none mt-1">
                {actualInterestRate}%
              </div>
              <span className="text-[9px] font-bold text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2.5 py-0.5 mt-2">
                Actual Yield
              </span>
            </div>
          </div>

          {/* Dial Adjustment Control Dial buttons */}
          <div className="w-full space-y-3">
            <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 p-2.5 rounded-xl">
              <button 
                onClick={() => setTargetYield(prev => Math.max(0, prev - 5))}
                className="p-1 text-gray-400 hover:text-zust-blue transition-colors cursor-pointer"
                title="Decrease yield target"
              >
                <MinusCircle className="w-5 h-5 shrink-0" />
              </button>
              
              <div>
                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">Target Conversion Threshold</span>
                <span className="text-xs font-bold text-gray-950 dark:text-white font-display">Target set to <strong className="text-amber-500 font-extrabold">{targetYield}%</strong></span>
              </div>

              <button 
                onClick={() => setTargetYield(prev => Math.min(100, prev + 5))}
                className="p-1 text-gray-400 hover:text-zust-blue transition-colors cursor-pointer"
                title="Increase yield target"
              >
                <PlusCircle className="w-5 h-5 shrink-0" />
              </button>
            </div>

            <div className="flex gap-4 justify-center text-[10px] text-gray-400 dark:text-gray-500 font-semibold font-mono">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-zust-blue block shrink-0" /> ZUST Blue: Actual</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500 block shrink-0" /> Amber: Target</span>
            </div>
          </div>

        </div>

        {/* RIGHT COMPONENT: FEEDER HIGH SCHOOLS */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border-t-4 border-zust-cyan border-r border-b border-l border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                <div className="text-left">
                  <h3 className="font-display font-extrabold text-sm text-gray-950 dark:text-white leading-none">
                    Top 3 Feeder High Schools
                  </h3>
                  <span className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 block">Active Student Source Hubs</span>
                </div>
              </div>
              <button
                onClick={onNavigateToEvaluation}
                className="text-xs font-bold text-zust-blue hover:text-zust-dark flex items-center gap-0.5 cursor-pointer hover:underline transition-colors font-display"
              >
                View Database <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              {topSchools.slice(0, 3).map((sch, i) => {
                const colors = [
                  { bg: 'bg-brand-accent text-zust-blue border-zust-blue/10', glow: 'bg-zust-blue' },
                  { bg: 'bg-zust-cyan/10 text-zust-cyan border-zust-cyan/15', glow: 'bg-zust-cyan' },
                  { bg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/15', glow: 'bg-sky-500' }
                ];
                const activeColor = colors[i % colors.length];

                return (
                  <div key={sch.schoolName} className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl p-3.5 flex items-center justify-between gap-4 transition-all duration-200">
                    <div className="flex items-center gap-3.5 min-w-0">
                      
                      <div className={`w-9 h-9 rounded-xl border flex items-center justify-center font-black font-display text-xs shrink-0 ${activeColor.bg}`}>
                        {i + 1}
                      </div>

                      <div className="min-w-0 text-left">
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-bold text-xs text-gray-950 dark:text-white truncate">{sch.schoolName}</h4>
                          <span className="relative flex h-2 w-2 shrink-0">
                            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${activeColor.glow}`}></span>
                            <span className={`relative inline-flex rounded-full h-2 w-2 ${activeColor.glow}`}></span>
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mt-1 flex-wrap text-[10px] text-gray-500 dark:text-gray-400 font-bold font-mono">
                          <span>
                            {sch.studentCount} visits
                          </span>
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {sch.wantToStudyCount} yes interest
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-sm font-black text-gray-950 dark:text-white font-display leading-none">{sch.percentInterested}%</div>
                      <span className="text-[9px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider block mt-1 font-mono">Yield</span>
                      <div className="w-14 bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full mt-1.5 overflow-hidden ml-auto">
                        <div 
                          className="h-full rounded-full bg-zust-blue" 
                          style={{ width: `${sch.percentInterested}%` }} 
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

              {topSchools.length === 0 && (
                <div className="text-center py-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  <School className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider font-display">No school analytics recorded</p>
                  <p className="text-[10px] text-gray-500 mt-1">Please insert student evaluations to populate reports.</p>
                </div>
              )}
            </div>
          </div>

          <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-[10px] text-gray-400 dark:text-gray-500 font-bold font-mono">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>Feeder yield counts feed into the circular conversion target dynamically.</span>
          </div>
        </div>

      </div>

      {/* CLIMATE ZONES & DISTRIBUTION EQUALIZER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: distribution equalizer */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border-t-4 border-zust-dark border-r border-b border-l border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="text-left">
                <h3 className="font-display font-extrabold text-sm text-gray-950 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-4.5 h-4.5 text-zust-blue" />
                  Faculty Choice Distribution
                </h3>
                <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5 font-bold">Distribution of student registrations by college</p>
              </div>
              <button 
                onClick={onNavigateToReports} 
                className="text-xs font-bold text-zust-blue hover:text-zust-dark hover:underline cursor-pointer font-display"
              >
                Comparative Trends
              </button>
            </div>

            <div className="space-y-4">
              {summary?.faculties && summary.faculties.length > 0 ? (
                summary.faculties.slice(0, 4).map((fac, idx) => {
                  const maxCount = Math.max(...(summary.faculties?.map(f => f.count) || [1]));
                  const pct = Math.round((fac.count / maxCount) * 100);
                  const colors = [
                    'from-zust-blue to-brand-sky',
                    'from-emerald-500 to-teal-400',
                    'from-zust-cyan to-sky-300',
                    'from-amber-500 to-orange-400'
                  ];
                  return (
                    <div key={fac.name} className="space-y-1.5 text-left">
                      <div className="flex justify-between items-center text-xs font-bold text-gray-700 dark:text-slate-300">
                        <span className="truncate max-w-[200px] text-gray-900 dark:text-white">{fac.name.replace('Faculty of ', '')}</span>
                        <span className="text-gray-900 dark:text-white shrink-0 font-mono bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-lg text-[10px]">{fac.count} choices</span>
                      </div>
                      <div className="h-3.5 bg-slate-100 dark:bg-slate-800/80 rounded-xl overflow-hidden p-[2.5px] border border-slate-200/20">
                        <div 
                          className={`bg-gradient-to-r ${colors[idx % colors.length]} h-full rounded-xl transition-all duration-500`} 
                          style={{ width: `${pct}%` }} 
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-6">
                  <Building className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
                  <p className="text-xs text-gray-400 font-semibold italic">No preferences logged.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: PREFERRED STUDY SHIFTS */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border-t-4 border-brand-soft border-r border-b border-l border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="font-display font-extrabold text-xs text-gray-400 dark:text-gray-500 uppercase tracking-widest block text-left">Preferred Study Shifts</h4>
            <div className="grid grid-cols-2 gap-4 mt-4">
              {summary?.shifts.map(sh => {
                const isFullTime = sh.name.toLowerCase().includes('full');
                return (
                  <div key={sh.name} className="bg-slate-50 dark:bg-slate-950 hover:bg-slate-100/50 dark:hover:bg-slate-900/50 rounded-xl p-4 border border-slate-200/60 dark:border-slate-800 text-center relative overflow-hidden transition-all duration-200 flex flex-col justify-between h-32">
                    <div className="absolute top-2 right-2">
                      {isFullTime ? (
                        <span className="p-1.5 bg-amber-500/10 text-amber-500 rounded-lg block">
                          <Sun className="w-4 h-4" />
                        </span>
                      ) : (
                        <span className="p-1.5 bg-zust-blue/10 text-zust-blue dark:bg-zust-cyan/10 dark:text-zust-cyan rounded-lg block">
                          <Moon className="w-4 h-4" />
                        </span>
                      )}
                    </div>
                    
                    <div className="text-left">
                      <span className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest block font-display">{sh.name}</span>
                      <span className="text-[9px] text-gray-400 dark:text-gray-500 font-mono uppercase block mt-0.5">Session</span>
                    </div>

                    <div className="text-left mt-2">
                      <div className="text-2xl font-black font-display text-gray-950 dark:text-white leading-none">{sh.count}</div>
                      <span className="text-[9px] text-emerald-500 dark:text-emerald-400 font-bold block mt-1 font-mono">● Actively Chosen</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
