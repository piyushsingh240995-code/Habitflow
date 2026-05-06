import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, Timestamp, setDoc, getDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Habit, Task, TaskStatus, TaskPriority, FitnessLevel, UserProfile } from '../types';
import { handleFirestoreError, OperationType, cn } from '../lib/utils';
import { CheckCircle2, Circle, Clock, Flame, ShieldAlert, Zap, Sword } from 'lucide-react';
import { motion } from 'motion/react';
import { format, isToday, parseISO } from 'date-fns';
import { useLanguage } from '../hooks/useLanguage';

import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;

    // Fetch Profile
    const unsubProfile = onSnapshot(doc(db, 'users', uid), (docSnap) => {
      if (docSnap.exists()) {
        setProfile({ id: docSnap.id, ...docSnap.data() } as UserProfile);
      } else {
        // Create default profile if not exists
        const defaultProfile: Omit<UserProfile, 'id'> = {
          displayName: auth.currentUser?.displayName || 'User',
          fitnessLevel: FitnessLevel.Beginner,
          goals: ['Consistency', 'Strength'],
          theme: 'dark',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          language: 'Hinglish'
        };
        setDoc(doc(db, 'users', uid), defaultProfile);
      }
    });

    // Fetch Habits
    const habitsQuery = query(collection(db, 'users', uid, 'habits'));
    const unsubHabits = onSnapshot(habitsQuery, (snapshot) => {
      const hList = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Habit));
      setHabits(hList);
      setLoading(false);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'habits'));

    // Fetch Pending Tasks
    const tasksQuery = query(
      collection(db, 'users', uid, 'tasks'), 
      where('status', '==', TaskStatus.Pending)
    );
    const unsubTasks = onSnapshot(tasksQuery, (snapshot) => {
      const tList = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Task));
      setTasks(tList);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'tasks'));

    return () => {
      unsubProfile();
      unsubHabits();
      unsubTasks();
    };
  }, []);

  const toggleHabit = async (habit: Habit) => {
    if (!auth.currentUser) return;
    const now = new Date().toISOString().split('T')[0];
    const isCompletedToday = habit.lastCompletedDate === now;
    
    try {
      if (isCompletedToday) {
        // Un-complete (reset to previous or just clear for today)
        await updateDoc(doc(db, 'users', auth.currentUser.uid, 'habits', habit.id), {
          lastCompletedDate: null,
          currentStreak: Math.max(0, habit.currentStreak - 1)
        });
      } else {
        const newStreak = habit.currentStreak + 1;
        await updateDoc(doc(db, 'users', auth.currentUser.uid, 'habits', habit.id), {
          lastCompletedDate: now,
          currentStreak: newStreak,
          longestStreak: Math.max(habit.longestStreak, newStreak)
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `habits/${habit.id}`);
    }
  };

  const completeTask = async (taskId: string) => {
    if (!auth.currentUser) return;
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid, 'tasks', taskId), {
        status: TaskStatus.Completed
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `tasks/${taskId}`);
    }
  };

  if (loading) return null;

  const todayHabits = habits.filter(h => h.frequency === 'daily');
  const completedHabitsCount = todayHabits.filter(h => h.lastCompletedDate === new Date().toISOString().split('T')[0]).length;
  const habitProgress = todayHabits.length > 0 ? (completedHabitsCount / todayHabits.length) * 100 : 0;

  return (
    <div className="space-y-10 max-w-4xl mx-auto py-4">
      {/* Header */}
      <header className="flex justify-between items-end">
        <div className="space-y-1">
          <p className="text-sm font-bold uppercase tracking-widest text-orange-600">
            {format(new Date(), 'EEEE, dd MMMM')}
          </p>
          <h1 className="text-4xl font-black italic tracking-tighter uppercase">
            Kya haal hai, {profile?.displayName?.split(' ')[0]}?
          </h1>
        </div>
        <div className="bg-[#141414] p-3 rounded-2xl border border-gray-800 flex items-center gap-4">
          <div className="text-right">
            <p className="text-[10px] font-bold text-gray-500 uppercase">{t.dashboard_productivity}</p>
            <p className="text-xl font-black text-white italic">82%</p>
          </div>
          <div className="w-12 h-12 bg-orange-600 rounded-xl flex items-center justify-center">
            <Zap className="text-white fill-white" size={24} />
          </div>
        </div>
      </header>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Habits Today */}
        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold italic tracking-tighter uppercase flex items-center gap-2">
              <CheckCircle2 size={20} className="text-orange-600" />
              {t.habits_today}
            </h2>
            <p className="text-xs font-mono text-gray-500">{completedHabitsCount}/{todayHabits.length}</p>
          </div>
          
          <div className="space-y-3">
            {todayHabits.length === 0 ? (
              <div className="p-10 border border-dashed border-gray-800 rounded-3xl text-center text-gray-600 italic">
                Bhai, koi habit hi nahi hai? <br/>Habits screen pe jaao aur start karo!
              </div>
            ) : (
              todayHabits.map((habit) => {
                const isDone = habit.lastCompletedDate === new Date().toISOString().split('T')[0];
                return (
                  <motion.div 
                    key={habit.id}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => toggleHabit(habit)}
                    className={cn(
                      "group p-5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between",
                      isDone 
                        ? "bg-orange-600/10 border-orange-600/30 text-orange-600" 
                        : "bg-[#141414] border-gray-800 hover:border-gray-700"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      {isDone ? <CheckCircle2 size={24} /> : <Circle size={24} className="text-gray-700" />}
                      <div>
                        <p className={cn("font-bold text-lg leading-none", isDone && "line-through opacity-70")}>
                          {habit.name}
                        </p>
                        <p className="text-[10px] uppercase tracking-wider font-bold opacity-50">
                          Streak: {habit.currentStreak} 🔥
                        </p>
                      </div>
                    </div>
                    <Flame size={20} className={cn("transition-opacity", isDone ? "opacity-100" : "opacity-0")} />
                  </motion.div>
                );
              })
            )}
          </div>
        </section>

        {/* Tasks Pending */}
        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold italic tracking-tighter uppercase flex items-center gap-2">
              <Clock size={20} className="text-blue-500" />
              {t.tasks_pending}
            </h2>
            <p className="text-xs font-mono text-gray-500">{tasks.length} pending</p>
          </div>

          <div className="space-y-3">
            {tasks.length === 0 ? (
              <div className="p-10 border border-dashed border-gray-800 rounded-3xl text-center text-gray-600 italic">
                Mauj karo! Saare kaam khatam. <br/>Ya naye add karo screen pe!
              </div>
            ) : (
              tasks.sort((a, b) => b.priority.localeCompare(a.priority)).map((task) => (
                <div 
                  key={task.id}
                  className="bg-[#141414] border border-gray-800 p-5 rounded-2xl flex items-center justify-between hover:border-gray-700 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-2 h-2 rounded-full",
                      task.priority === 'high' ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" : 
                      task.priority === 'medium' ? "bg-orange-500" : "bg-blue-500"
                    )} />
                    <div>
                      <p className="font-bold text-lg leading-none">{task.title}</p>
                      <p className="text-[10px] uppercase font-bold text-gray-500 mt-1">
                        Priority: {task.priority}
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => completeTask(task.id)}
                    className="p-2 bg-gray-800 rounded-xl hover:bg-white hover:text-black transition-colors"
                  >
                    Done
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Fitness Card Placeholder */}
      <section className="bg-gradient-to-br from-indigo-900/40 to-black p-8 rounded-[40px] border border-indigo-500/20 relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform">
          <Sword size={120} />
        </div>
        <div className="relative z-10 space-y-4">
          <div className="flex items-center gap-2 text-indigo-400 font-bold uppercase tracking-widest text-xs">
            <Zap size={14} /> {t.training_suggestion}
          </div>
          <h3 className="text-4xl font-black italic tracking-tighter uppercase leading-none">
            Aaj Kung Fu Practice <br/>Zaroori Hai Bhai!
          </h3>
          <p className="text-gray-400 max-w-sm">
            Tension mat lo, bas 20 mins ki sessions bhi streaks badhayengi. 
            Level: {profile?.fitnessLevel}
          </p>
          <button 
            onClick={() => navigate('/workout')}
            className="px-6 py-3 bg-indigo-600 text-white rounded-full font-bold hover:bg-indigo-500 transition-colors"
          >
            {t.start_training}
          </button>
        </div>
      </section>
    </div>
  );
}
