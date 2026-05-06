
import { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { translations, Language } from '../i18n';
import { UserProfile } from '../types';

export function useLanguage() {
  const [lang, setLang] = useState<Language>('Hinglish');

  useEffect(() => {
    if (!auth.currentUser) return;
    const unsub = onSnapshot(doc(db, 'users', auth.currentUser.uid), (snap) => {
      if (snap.exists()) {
        const profile = snap.data() as UserProfile;
        if (profile.language) {
          setLang(profile.language);
        }
      }
    });
    return unsub;
  }, []);

  return {
    t: translations[lang],
    lang
  };
}
