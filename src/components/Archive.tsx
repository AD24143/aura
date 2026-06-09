import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, onSnapshot, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError } from '../lib/firebase';
import { WardrobeItem, OperationType } from '../types';
import { motion } from 'motion/react';
import { Trash2, Calendar, Layout, Info } from 'lucide-react';
import { t as translations } from '../lib/i18n';

interface ArchiveProps {
  user: User;
}

interface SavedOutfit {
  id: string;
  name: string;
  items: string[];
  prompt: string;
  userId: string;
  createdAt: any;
}

export function Archive({ user }: ArchiveProps) {
  const t = translations.archive;
  const lang = 'en';
  const [outfits, setOutfits] = useState<SavedOutfit[]>([]);
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch Wardrobe items to display images in outfits
    const wardrobeQuery = query(
      collection(db, 'items'),
      where('userId', '==', user.uid)
    );
    const unsubWardrobe = onSnapshot(wardrobeQuery, (snapshot) => {
      setWardrobe(snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as WardrobeItem[]);
    });

    // Fetch Outfits
    const outfitsQuery = query(
      collection(db, 'outfits'),
      where('userId', '==', user.uid)
    );

    const unsubOutfits = onSnapshot(outfitsQuery, (snapshot) => {
      const savedOutfits = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as SavedOutfit[];

      // Sort in-memory to bypass composite index requirement
      savedOutfits.sort((a, b) => {
        const timeA = a.createdAt?.seconds || a.createdAt?._seconds || 0;
        const timeB = b.createdAt?.seconds || b.createdAt?._seconds || 0;
        return timeB - timeA;
      });

      setOutfits(savedOutfits);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'outfits');
    });

    return () => {
      unsubWardrobe();
      unsubOutfits();
    };
  }, [user.uid]);

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'outfits', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `outfits/${id}`);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64 border border-black animate-pulse">
      <p className="text-[10px] uppercase tracking-[0.3em] font-bold">
        Syncing archive...
      </p>
    </div>
  );

  return (
    <div className="space-y-12">
      <div className="flex justify-between items-end border-b border-black pb-8">
        <div>
           <p className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-30 mb-2">
             Style Chronology
           </p>
           <h2 className="text-5xl font-serif italic tracking-tighter">{t.title}</h2>
        </div>
        <div className="text-[10px] font-bold tracking-widest opacity-40">
           {outfits.length} SAVED COMPOSITIONS
        </div>
      </div>

      {outfits.length === 0 ? (
        <div className="py-24 text-center border border-black/5 bg-white/50">
          <Layout size={32} className="mx-auto opacity-10 mb-6" />
          <p className="font-serif italic text-xl">{t.empty}</p>
          <p className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-30 mt-4">
            Create your first outfit in the atelier
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          {outfits.map((outfit, index) => (
            <motion.div
              key={outfit.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="group bg-white border border-black/10 hover:border-black p-8 transition-all relative overflow-hidden"
            >
              {/* Backglow decoration */}
              <div className="absolute -top-12 -right-12 text-[120px] font-serif italic opacity-[0.02] pointer-events-none">
                {outfits.length - index}
              </div>

              <div className="flex justify-between items-start mb-10">
                <div className="space-y-1">
                  <h3 className="text-2xl font-serif italic">{outfit.name}</h3>
                  <div className="flex items-center gap-3 text-[9px] uppercase font-bold tracking-widest opacity-40">
                    <Calendar size={10} />
                    {outfit.createdAt?.toDate().toLocaleDateString('en-US')}
                  </div>
                </div>
                
                <button 
                  onClick={() => handleDelete(outfit.id)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-2 hover:bg-red-50 text-red-500 rounded-full"
                  title={t.delete}
                >
                  <Trash2 size={16} />
                </button>
              </div>

              {/* Items Grid */}
              <div className="grid grid-cols-4 gap-4 mb-10">
                {outfit.items.map((itemId, idx) => {
                  const item = wardrobe.find(w => w.id === itemId);
                  if (!item) return null;
                  return (
                    <div key={itemId} className="aspect-square bg-[#FAF9F6] border border-black/5 p-1">
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain mix-blend-multiply" />
                    </div>
                  );
                })}
              </div>

              {/* Original Context */}
              <div className="border-t border-black/5 pt-6">
                <div className="flex items-center gap-2 mb-3">
                  <Info size={10} className="opacity-40" />
                  <p className="text-[9px] uppercase font-bold tracking-widest opacity-40 italic">
                    Request Context
                  </p>
                </div>
                <p className="text-xs font-medium leading-relaxed italic opacity-60">" {outfit.prompt} "</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
