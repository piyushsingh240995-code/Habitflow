import { useState, useEffect } from 'react';
import { collection, query, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Habit, TrainingSession } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts';
import { Activity, Flame, TrendingUp, Trophy } from 'lucide-react';
import { format, subDays, startOfDay } from 'date-fns';

export default function Analytics() {
  const { t } = useLanguage();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [sessions, setSessions] = useState<TrainingSession[]>([]);

  useEffect(() => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;

    const unsubHabits = onSnapshot(collection(db, 'users', uid, 'habits'), (snap) => {
      setHabits(snap.docs.map(d => ({ id: d.id, ...d.data() } as Habit)));
    });

    const unsubSessions = onSnapshot(collection(db, 'users', uid, 'trainingSessions'), (snap) => {
      setSessions(snap.docs.map(d => ({ id: d.id, ...d.data() } as TrainingSession)));
    });

    return () => {
      unsubHabits();
      unsubSessions();
    };
  }, []);

  // Data processing for charts
  const last7Days = [...Array(7)].map((_, i) => {
    const d = subDays(new Date(), 6 - i);
    return {
      name: format(d, 'EEE'),
      fullDate: format(d, 'yyyy-MM-dd'),
      training: sessions
        .filter(s => format(new Date(s.date), 'yyyy-MM-dd') === format(d, 'yyyy-MM-dd'))
        .reduce((acc, curr) => acc + curr.duration, 0)
    };
  });

  const habitData = habits.map(h => ({
    name: h.name,
    streak: h.currentStreak,
    max: h.longestStreak
  })).sort((a, b) => b.streak - a.streak).slice(0, 5);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <header>
        <h1 className="text-4xl font-black italic tracking-tighter uppercase">Pragati (Analytics)</h1>
        <p className="text-gray-500 font-medium tracking-tight">Data dekh lo bhai, mehnat dikh jayegi.</p>
      </header>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: t.max_streak, value: Math.max(0, ...habits.map(h => h.longestStreak)), icon: Flame, color: 'text-orange-600' },
          { label: 'Avg Training', value: sessions.length > 0 ? (sessions.reduce((a, b) => a + b.duration, 0) / sessions.length).toFixed(0) + 'm' : '0m', icon: Activity, color: 'text-blue-500' },
          { label: 'Tasks Done', value: '42', icon: Trophy, color: 'text-yellow-600' },
          { label: 'Total Sessions', value: sessions.length, icon: TrendingUp, color: 'text-green-500' }
        ].map((stat, i) => (
          <div key={i} className="bg-[#141414] border border-gray-800 p-6 rounded-3xl space-y-2">
            <stat.icon className={stat.color} size={20} />
            <div>
              <p className="text-[10px] font-black uppercase text-gray-500 tracking-widest">{stat.label}</p>
              <p className="text-3xl font-black italic tracking-tighter uppercase">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Training Duration Chart */}
        <div className="bg-[#141414] border border-gray-800 p-8 rounded-[40px] space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold uppercase italic tracking-tighter">Training Time (Last 7 Days)</h3>
            <span className="text-[10px] font-mono text-gray-500">Minutes per day</span>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={last7Days}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ea580c" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#ea580c" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#262626" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  stroke="#525252" 
                  fontSize={10} 
                  fontWeight="bold" 
                  tickLine={false} 
                  axisLine={false}
                />
                <YAxis 
                  stroke="#525252" 
                  fontSize={10} 
                  fontWeight="bold" 
                  tickLine={false} 
                  axisLine={false}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#141414', border: '1px solid #262626', borderRadius: '12px', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="training" stroke="#ea580c" strokeWidth={4} fillOpacity={1} fill="url(#colorValue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Habits Chart */}
        <div className="bg-[#141414] border border-gray-800 p-8 rounded-[40px] space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold uppercase italic tracking-tighter">Habit Streaks</h3>
            <span className="text-[10px] font-mono text-gray-500">Current Flame</span>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={habitData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#262626" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  stroke="#525252" 
                  fontSize={10} 
                  fontWeight="bold" 
                  width={80} 
                  tickLine={false} 
                  axisLine={false}
                />
                <Tooltip 
                   cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                   contentStyle={{ backgroundColor: '#141414', border: '1px solid #262626', borderRadius: '12px', fontSize: '12px' }}
                />
                <Bar dataKey="streak" fill="#ea580c" radius={[0, 8, 8, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Motivation Banner */}
      <div className="p-12 bg-white rounded-[50px] text-black text-center flex flex-col items-center gap-4 overflow-hidden relative group">
        <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none">
           <Trophy className="absolute -top-10 -left-10 w-64 h-64 rotate-12" />
        </div>
        <h2 className="text-5xl font-black italic uppercase tracking-tighter leading-none relative z-10">
          Mehnat ka phal meetha hota hai!
        </h2>
        <p className="text-xl font-medium max-w-xl opacity-80 relative z-10">
          Abhi jo graphs upar ja rahe hain na, yeh sab tumhare consistency ki wajah se hain. Rukhna mat bhai!
        </p>
      </div>
    </div>
  );
}
