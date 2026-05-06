
import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Reminder, Frequency } from '../types';
import { handleFirestoreError, OperationType, cn } from '../lib/utils';
import { Bell, Plus, Trash2, X, Clock, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../hooks/useLanguage';

export default function Reminders() {
  const { t } = useLanguage();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('08:00');
  const [newType, setNewType] = useState<'habit' | 'task' | 'workout'>('habit');

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(collection(db, 'users', auth.currentUser.uid, 'reminders'));
    const unsub = onSnapshot(q, (snapshot) => {
      setReminders(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Reminder)));
    });
    return unsub;
  }, []);

  const addReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !auth.currentUser) return;

    try {
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'reminders'), {
        title: newTitle,
        type: newType,
        recurrence: Frequency.Daily,
        time: newTime,
        enabled: true,
        createdAt: new Date().toISOString()
      });
      setIsAdding(false);
      setNewTitle('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'reminders');
    }
  };

  const toggleReminder = async (reminder: Reminder) => {
    if (!auth.currentUser) return;
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid, 'reminders', reminder.id), {
        enabled: !reminder.enabled
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reminders/${reminder.id}`);
    }
  };

  const deleteReminder = async (id: string) => {
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'reminders', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `reminders/${id}`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-black italic tracking-tighter uppercase">Reminders</h1>
          <p className="text-gray-500 font-medium tracking-tight">Time pe yaad dilana mera kaam hai.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="p-3 bg-white text-black rounded-full hover:scale-110 transition-transform"
        >
          <Plus size={24} />
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reminders.map((reminder) => (
          <div 
            key={reminder.id}
            className={cn(
              "p-8 rounded-[40px] border transition-all flex items-center justify-between",
              reminder.enabled ? "bg-[#141414] border-gray-800" : "bg-black border-gray-900 opacity-50"
            )}
          >
            <div className="flex items-center gap-6">
              <div className={cn(
                "w-14 h-14 rounded-2xl flex items-center justify-center border",
                reminder.enabled ? "border-orange-600/30 text-orange-600" : "border-gray-800 text-gray-700"
              )}>
                <Bell size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold tracking-tight">{reminder.title}</h3>
                <div className="flex items-center gap-3 mt-1">
                  <span className="flex items-center gap-1 text-xs font-black uppercase text-gray-500">
                    <Clock size={12} /> {reminder.time}
                  </span>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-gray-800 rounded">
                    {reminder.type}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button 
                onClick={() => toggleReminder(reminder)}
                className={cn(
                  "w-12 h-6 rounded-full flex items-center px-1 transition-colors",
                  reminder.enabled ? "bg-orange-600" : "bg-gray-800"
                )}
              >
                <motion.div 
                  animate={{ x: reminder.enabled ? 24 : 0 }}
                  className="w-4 h-4 bg-white rounded-full shadow"
                />
              </button>
              <button 
                onClick={() => deleteReminder(reminder.id)}
                className="text-gray-700 hover:text-red-500 transition-colors"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              className="bg-[#141414] border border-gray-800 w-full max-w-lg rounded-[48px] p-10 space-y-8"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-3xl font-black italic uppercase tracking-tighter">Naya Reminder</h2>
                <button onClick={() => setIsAdding(false)} className="p-3 hover:bg-gray-800 rounded-full">
                  <X />
                </button>
              </div>

              <form onSubmit={addReminder} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase text-gray-500 tracking-widest pl-2">Title</label>
                  <input 
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="E.g. Pani Peelo, Workouts"
                    className="w-full bg-black border border-gray-800 p-4 rounded-2xl font-bold focus:border-orange-600 outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase text-gray-500 tracking-widest pl-2">Time</label>
                    <input 
                      type="time"
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="w-full bg-black border border-gray-800 p-4 rounded-2xl font-bold focus:border-white outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase text-gray-500 tracking-widest pl-2">What for?</label>
                    <select 
                      value={newType}
                      onChange={(e) => setNewType(e.target.value as any)}
                      className="w-full bg-black border border-gray-800 p-4 rounded-2xl font-bold focus:border-white outline-none appearance-none"
                    >
                      <option value="habit">Habit</option>
                      <option value="task">Task</option>
                      <option value="workout">Workout</option>
                    </select>
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="w-full py-6 bg-white text-black rounded-3xl font-black uppercase tracking-widest hover:scale-[1.02] transition-transform"
                >
                  Set Reminder
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
