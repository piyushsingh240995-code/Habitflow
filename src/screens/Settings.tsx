import { useState, useEffect } from 'react';
import { doc, onSnapshot, updateDoc, setDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { UserProfile, FitnessLevel } from '../types';
import { handleFirestoreError, OperationType, cn } from '../lib/utils';
import { User, LogOut, Moon, Sun, Bell, Globe, Shield, Save, Check, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../hooks/useLanguage';

export default function SettingsScreen() {
  const { t } = useLanguage();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showSaved, setShowSaved] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;
    const unsub = onSnapshot(doc(db, 'users', auth.currentUser.uid), (snap) => {
      if (snap.exists()) {
        setProfile({ id: snap.id, ...snap.data() } as UserProfile);
      }
    });
    return unsub;
  }, []);

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!auth.currentUser || !profile) return;
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), updates);
      setShowSaved(true);
      setTimeout(() => setShowSaved(false), 2000);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'users');
    } finally {
      setIsSaving(false);
    }
  };

  const logout = () => auth.signOut();

  if (!profile) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-black italic tracking-tighter uppercase text-white">{t.settings}</h1>
          <p className="text-gray-500 font-medium tracking-tight">Apni duniya apne hisaab se set karo, bhai.</p>
        </div>
        <button 
          onClick={logout}
          className="flex items-center gap-2 px-6 py-3 bg-red-600/10 text-red-500 border border-red-500/20 rounded-full font-bold hover:bg-red-500 hover:text-white transition-all"
        >
          <LogOut size={18} /> {t.logout}
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
        
        {/* Sidebar Mini Profile */}
        <aside className="space-y-6">
          <div className="bg-[#141414] border border-gray-800 p-8 rounded-[48px] text-center space-y-4">
             <div className="w-24 h-24 bg-gradient-to-tr from-orange-600 to-yellow-500 rounded-full mx-auto flex items-center justify-center p-1">
                <div className="w-full h-full bg-black rounded-full flex items-center justify-center overflow-hidden">
                  <User size={48} className="text-white" />
                </div>
             </div>
             <div>
                <h3 className="text-xl font-bold tracking-tight">{profile.displayName}</h3>
                <p className="text-[10px] font-black uppercase text-gray-500 tracking-widest">{profile.fitnessLevel} Level</p>
             </div>
          </div>

          <div className="bg-[#141414] border border-gray-800 p-6 rounded-[32px] space-y-4">
             <h4 className="text-xs font-black uppercase tracking-widest text-gray-400 pl-2">Current Goals</h4>
             <div className="space-y-2">
                {profile.goals.map((goal, idx) => (
                  <div key={idx} className="flex items-center gap-2 px-4 py-2 bg-black border border-gray-800 rounded-xl text-sm font-medium">
                    <Check size={14} className="text-orange-600" />
                    {goal}
                  </div>
                ))}
             </div>
          </div>
        </aside>

        {/* Main Settings Form */}
        <section className="md:col-span-2 space-y-10">
           {/* Section 1: Identity */}
           <div className="space-y-6">
              <div className="flex items-center gap-4 text-white">
                <div className="p-3 bg-white text-black rounded-2xl"><User size={20} /></div>
                <h2 className="text-2xl font-black italic tracking-tighter uppercase">Identity & Level</h2>
              </div>
              <div className="bg-[#141414] border border-gray-800 p-8 rounded-[40px] space-y-8">
                 <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase text-gray-500 tracking-widest pl-2">Display Name</label>
                   <input 
                      value={profile.displayName}
                      onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                      onBlur={() => updateProfile({ displayName: profile.displayName })}
                      className="w-full bg-black border border-gray-800 p-4 rounded-2xl focus:border-orange-600 outline-none transition-colors"
                   />
                 </div>
                 <div className="space-y-3">
                   <label className="text-[10px] font-black uppercase text-gray-500 tracking-widest pl-2">{t.fitness_level}</label>
                   <div className="grid grid-cols-3 gap-3">
                      {Object.values(FitnessLevel).map(v => (
                        <button
                          key={v}
                          onClick={() => updateProfile({ fitnessLevel: v })}
                          className={cn(
                            "py-3 rounded-xl text-[10px] font-black uppercase border transition-all",
                            profile.fitnessLevel === v ? "bg-white text-black" : "bg-black text-gray-600 border-gray-800 hover:border-gray-700"
                          )}
                        >
                          {v}
                        </button>
                      ))}
                   </div>
                 </div>
              </div>
           </div>

           {/* Section 2: Preferences */}
           <div className="space-y-6">
              <div className="flex items-center gap-4 text-white">
                <div className="p-3 bg-white text-black rounded-2xl"><Shield size={20} /></div>
                <h2 className="text-2xl font-black italic tracking-tighter uppercase">App Preferences</h2>
              </div>
              <div className="bg-[#141414] border border-gray-800 p-8 rounded-[40px] divide-y divide-gray-800/50">
                 <div className="flex items-center justify-between py-4">
                    <div className="flex items-center gap-3">
                       <Moon size={18} className="text-gray-400" />
                       <div>
                          <p className="font-bold">Dark Theme</p>
                          <p className="text-[10px] uppercase font-bold text-gray-600">Always on by default bhai.</p>
                       </div>
                    </div>
                    <div className="w-12 h-6 bg-orange-600 rounded-full flex items-center px-1 justify-end">
                       <div className="w-4 h-4 bg-white rounded-full shadow-lg shadow-black/40" />
                    </div>
                 </div>

                 <div className="flex items-center justify-between py-4">
                    <div className="flex items-center gap-3">
                       <Bell size={18} className="text-gray-400" />
                       <div>
                          <p className="font-bold">Notifications</p>
                          <p className="text-[10px] uppercase font-bold text-gray-600">Smart alerts when needed.</p>
                       </div>
                    </div>
                    <div className="w-12 h-6 bg-gray-800 rounded-full flex items-center px-1">
                       <div className="w-4 h-4 bg-gray-600 rounded-full" />
                    </div>
                 </div>

                 <div className="flex items-center justify-between py-4">
                    <div className="flex items-center gap-3">
                       <Globe size={18} className="text-gray-400" />
                       <div>
                          <p className="font-bold">{t.language}</p>
                          <p className="text-[10px] uppercase font-bold text-orange-600">{profile.language || 'Hinglish'}</p>
                       </div>
                    </div>
                    <div className="flex gap-2">
                       {['English', 'Hinglish', 'Hindi'].map(lang => (
                         <button 
                            key={lang}
                            onClick={() => updateProfile({ language: lang as any })}
                            className={cn(
                              "text-[10px] font-black uppercase px-2 py-1 rounded border transition-all",
                              (profile.language || 'Hinglish') === lang ? "bg-white text-black border-white" : "text-gray-500 border-gray-800"
                            )}
                         >
                           {lang}
                         </button>
                       ))}
                    </div>
                 </div>

                 <div className="flex items-center justify-between py-4">
                    <div className="flex items-center gap-3">
                       <Clock size={18} className="text-gray-400" />
                       <div>
                          <p className="font-bold">Timezone</p>
                          <p className="text-[10px] uppercase font-bold text-orange-600">{profile.timezone}</p>
                       </div>
                    </div>
                    <button className="text-[10px] font-black uppercase text-gray-500 hover:text-white transition-colors">Auto Sync</button>
                 </div>
              </div>
           </div>
        </section>
      </div>

      {/* Floating Save Multi-Indicator */}
      <AnimatePresence>
        {showSaved && (
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-white text-black px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-2xl flex items-center gap-3 z-[100]"
          >
            <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
              <Check size={12} className="text-white" />
            </div>
            {t.save_success}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
