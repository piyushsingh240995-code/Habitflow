import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, doc, updateDoc, orderBy, deleteDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Workout, TrainingSession, FitnessLevel } from '../types';
import { handleFirestoreError, OperationType, cn } from '../lib/utils';
import { Dumbbell, Sword, Plus, Timer, History, Play, Trash2, X, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { useLanguage } from '../hooks/useLanguage';

export default function WorkoutScreen() {
  const { t } = useLanguage();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [activeTab, setActiveTab] = useState<'plans' | 'logs'>('plans');
  const [isAddingPlan, setIsAddingPlan] = useState(false);
  const [isAddingLog, setIsAddingLog] = useState(false);

  // Form states for plan
  const [planName, setPlanName] = useState('');
  const [planType, setPlanType] = useState<'Home' | 'Gym'>('Home');
  const [exercises, setExercises] = useState<{name: string, sets: number, reps: number}[]>([]);
  const [currentExName, setCurrentExName] = useState('');

  // Form states for log
  const [logTechnique, setLogTechnique] = useState('');
  const [logLevel, setLogLevel] = useState<FitnessLevel>(FitnessLevel.Beginner);
  const [logDuration, setLogDuration] = useState(15);

  useEffect(() => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;

    const unsubWorkouts = onSnapshot(query(collection(db, 'users', uid, 'workouts')), (snap) => {
      setWorkouts(snap.docs.map(d => ({ id: d.id, ...d.data() } as Workout)));
    });

    const unsubSessions = onSnapshot(query(collection(db, 'users', uid, 'trainingSessions'), orderBy('date', 'desc')), (snap) => {
      setSessions(snap.docs.map(d => ({ id: d.id, ...d.data() } as TrainingSession)));
    });

    return () => {
      unsubWorkouts();
      unsubSessions();
    };
  }, []);

  const addExercise = () => {
    if (!currentExName.trim()) return;
    setExercises([...exercises, { name: currentExName, sets: 3, reps: 10 }]);
    setCurrentExName('');
  };

  const createWorkoutPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planName.trim() || exercises.length === 0 || !auth.currentUser) return;
    try {
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'workouts'), {
        name: planName,
        type: planType,
        exercises: exercises.map(ex => ({ ...ex, difficulty: FitnessLevel.Intermediate })),
        createdAt: new Date().toISOString()
      });
      setIsAddingPlan(false);
      setPlanName('');
      setExercises([]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'workouts');
    }
  };

  const deletePlan = async (id: string) => {
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'workouts', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `workouts/${id}`);
    }
  };

  const addLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logTechnique.trim() || !auth.currentUser) return;
    try {
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'trainingSessions'), {
        technique: logTechnique,
        level: logLevel,
        duration: Number(logDuration),
        date: new Date().toISOString()
      });
      setIsAddingLog(false);
      setLogTechnique('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'trainingSessions');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black italic tracking-tighter uppercase">Akhada (Workout)</h1>
          <p className="text-gray-500 font-medium tracking-tight">Sharir hi mandir hai, isse bana lo.</p>
        </div>
        <div className="bg-[#141414] border border-gray-800 p-1.5 rounded-[24px] flex">
          {[
            { id: 'plans', label: 'Workout Plans', icon: Dumbbell },
            { id: 'logs', label: 'Training Logs', icon: Sword }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex items-center gap-3 px-6 py-3 rounded-[18px] text-xs font-black uppercase transition-all",
                activeTab === tab.id ? "bg-orange-600 text-white shadow-lg shadow-orange-600/20" : "text-gray-500 hover:text-gray-300"
              )}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <div className="min-h-[400px]">
        {activeTab === 'plans' ? (
          <div className="space-y-6">
             <div className="bg-gradient-to-r from-orange-600 to-orange-800 p-8 rounded-[40px] text-white flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden relative">
               <Dumbbell className="absolute -bottom-10 -right-10 opacity-20 w-64 h-64 -rotate-12" />
               <div className="space-y-2 relative z-10 text-center md:text-left">
                 <h2 className="text-3xl font-black uppercase italic tracking-tighter">Naya Routine?</h2>
                 <p className="opacity-90 max-w-xs font-medium">Bhai, naya plan banao aur body transform karo.</p>
               </div>
               <button 
                 onClick={() => setIsAddingPlan(true)}
                 className="relative z-10 px-8 py-4 bg-black text-white rounded-full font-black uppercase tracking-widest hover:scale-105 transition-transform"
               >
                 Create Plan
               </button>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               {workouts.length === 0 ? (
                 <p className="col-span-full py-20 text-center text-gray-700 italic border-2 border-dashed border-gray-900 rounded-[40px]">
                   Abhi koi plan nahi hai. Shuruat karo!
                 </p>
               ) : (
                 workouts.map(plan => (
                    <div key={plan.id} className="bg-[#141414] border border-gray-800 p-8 rounded-[32px] hover:border-orange-600/30 transition-colors group">
                      <div className="flex justify-between items-start mb-6">
                        <h3 className="text-2xl font-black italic uppercase tracking-tighter">{plan.name}</h3>
                        <div className="flex gap-2">
                          <span className="text-[10px] font-black uppercase px-3 py-1 bg-black rounded-full border border-gray-800">
                            {plan.type}
                          </span>
                          <button onClick={() => deletePlan(plan.id)} className="text-gray-700 hover:text-red-500">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <div className="space-y-4 mb-8">
                        {plan.exercises?.slice(0, 3).map((ex, i) => (
                          <div key={i} className="flex items-center justify-between text-sm text-gray-400">
                            <span>{ex.name}</span>
                            <span className="font-mono text-xs">{ex.sets}x{ex.reps}</span>
                          </div>
                        ))}
                        {plan.exercises?.length > 3 && (
                          <p className="text-[10px] uppercase font-bold text-gray-600">+ {plan.exercises.length - 3} more exercises</p>
                        )}
                      </div>
                      <button 
                        onClick={() => {
                          addDoc(collection(db, 'users', auth.currentUser!.uid, 'trainingSessions'), {
                            technique: plan.name,
                            level: FitnessLevel.Intermediate,
                            duration: 30,
                            date: new Date().toISOString()
                          });
                          setActiveTab('logs');
                        }}
                        className="w-full flex items-center justify-center gap-2 py-4 bg-gray-800 group-hover:bg-orange-600 text-white rounded-2xl font-black uppercase transition-all"
                      >
                        <Play size={18} fill="white" /> {t.start_training}
                      </button>
                    </div>
                 ))
               )}
             </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
               <h2 className="text-2xl font-black italic tracking-tighter uppercase flex items-center gap-3">
                 <History className="text-orange-600" /> Session History
               </h2>
               <button 
                 onClick={() => setIsAddingLog(true)}
                 className="flex items-center gap-2 px-6 py-3 bg-white text-black rounded-full font-bold hover:scale-105 transition-transform"
               >
                 <Sword size={18} /> Log Training
               </button>
            </div>

            <div className="space-y-4">
              {sessions.length === 0 ? (
                <p className="py-20 text-center text-gray-700 italic border-2 border-dashed border-gray-900 rounded-[40px]">
                  Bhai, abhi tak koi session log nahi kiya? <br/>Aaj ki mehnat log karo!
                </p>
              ) : (
                sessions.map(session => (
                  <div key={session.id} className="bg-[#141414] border border-gray-800 p-6 rounded-[32px] flex items-center justify-between">
                    <div className="flex items-center gap-6">
                      <div className="w-16 h-16 bg-black rounded-[20px] flex items-center justify-center border border-gray-800">
                        <Sword size={24} className="text-orange-600" />
                      </div>
                      <div>
                        <h4 className="text-xl font-bold tracking-tight">{session.technique}</h4>
                        <div className="flex items-center gap-3 text-[10px] font-black uppercase text-gray-500">
                          <span>{session.level}</span>
                          <span>•</span>
                          <span>{format(new Date(session.date), 'dd MMM')}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center justify-end gap-2 text-white font-black italic text-2xl tracking-tighter uppercase">
                        <Timer size={20} className="text-gray-600" />
                        {session.duration}m
                      </div>
                      <p className="text-[10px] font-bold text-gray-600 uppercase">Total Time</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Log Modal */}
      <AnimatePresence>
        {isAddingLog && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              className="bg-[#141414] border border-gray-800 w-full max-w-lg rounded-[48px] p-10 space-y-10"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-3xl font-black italic uppercase tracking-tighter">Training Log</h2>
                <button onClick={() => setIsAddingLog(false)} className="p-3 hover:bg-gray-800 rounded-full">
                  <X />
                </button>
              </div>

              <form onSubmit={addLog} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-xs font-black uppercase text-gray-500 tracking-[.2em] pl-2">Technique / Exercise</label>
                  <input 
                    autoFocus
                    value={logTechnique}
                    onChange={(e) => setLogTechnique(e.target.value)}
                    placeholder="E.g. Katas, Sparring, Pullups"
                    className="w-full bg-black border border-gray-800 p-6 rounded-3xl text-xl font-bold focus:border-white transition-colors outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <label className="text-xs font-black uppercase text-gray-500 tracking-[.2em] pl-2">Intensity</label>
                    <select 
                      value={logLevel}
                      onChange={(e) => setLogLevel(e.target.value as FitnessLevel)}
                      className="w-full bg-black border border-gray-800 p-4 rounded-2xl focus:border-white outline-none appearance-none font-bold"
                    >
                      {Object.values(FitnessLevel).map(v => (
                        <option key={v} value={v}>{v.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-3">
                    <label className="text-xs font-black uppercase text-gray-500 tracking-[.2em] pl-2">Duration (Mins)</label>
                    <input 
                      type="number"
                      value={logDuration}
                      onChange={(e) => setLogDuration(Number(e.target.value))}
                      className="w-full bg-black border border-gray-800 p-4 rounded-2xl focus:border-white outline-none font-bold"
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full py-6 bg-orange-600 text-white rounded-3xl font-black uppercase text-lg tracking-widest hover:scale-[1.02] transition-transform"
                >
                  Log Session
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Plan Modal (Simplified for now - just one field) */}
       <AnimatePresence>
        {isAddingPlan && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              className="bg-[#141414] border border-gray-800 w-full max-w-xl rounded-[48px] p-10 space-y-8 overflow-y-auto max-h-[90vh]"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-3xl font-black italic uppercase tracking-tighter">Naya Workout Plan</h2>
                <button onClick={() => setIsAddingPlan(false)} className="p-3 hover:bg-gray-800 rounded-full">
                  <X />
                </button>
              </div>

              <form onSubmit={createWorkoutPlan} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase text-gray-500 tracking-widest pl-2">Plan Name</label>
                  <input 
                    value={planName}
                    onChange={(e) => setPlanName(e.target.value)}
                    placeholder="E.g. Chest Day, Home Cardio"
                    className="w-full bg-black border border-gray-800 p-4 rounded-2xl font-bold focus:border-orange-600 outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase text-gray-500 tracking-widest pl-2">Type</label>
                  <div className="flex gap-4">
                    {['Home', 'Gym'].map(t => (
                      <button 
                        key={t}
                        type="button"
                        onClick={() => setPlanType(t as any)}
                        className={cn(
                          "flex-1 py-3 rounded-2xl font-bold uppercase transition-all border",
                          planType === t ? "bg-white text-black border-white" : "bg-black text-gray-500 border-gray-800"
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-xs font-black uppercase text-gray-500 tracking-widest pl-2">Exercises ({exercises.length})</label>
                  <div className="flex gap-2">
                    <input 
                      value={currentExName}
                      onChange={(e) => setCurrentExName(e.target.value)}
                      placeholder="Ex: Pushups"
                      className="flex-1 bg-black border border-gray-800 p-4 rounded-2xl font-medium focus:border-white outline-none"
                    />
                    <button 
                      type="button" 
                      onClick={addExercise}
                      className="bg-white text-black px-6 rounded-2xl font-black"
                    >
                      +
                    </button>
                  </div>
                  
                  <div className="space-y-2">
                    {exercises.map((ex, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-black border border-gray-900 rounded-2xl">
                        <span className="font-bold">{ex.name}</span>
                        <div className="flex gap-4 text-xs font-mono text-gray-500">
                          <span>{ex.sets} sets</span>
                          <span>{ex.reps} reps</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="w-full py-6 bg-orange-600 text-white rounded-3xl font-black uppercase tracking-widest hover:scale-[1.02] transition-transform"
                >
                  Save Workout Plan
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
