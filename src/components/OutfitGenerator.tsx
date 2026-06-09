import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, onSnapshot, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError } from '../lib/firebase';
import { generateOutfitSuggestions } from '../lib/gemini';
import { WardrobeItem, Outfit, OperationType } from '../types';
import { Sparkles, Send, ArrowRight, RotateCcw, Heart, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

import { t as translations } from '../lib/i18n';

interface OutfitGeneratorProps {
  user: User;
}

export function OutfitGenerator({ user }: OutfitGeneratorProps) {
  const t = translations.generator;
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>([]);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [suggestion, setSuggestion] = useState<{
    outfitTitle: string;
    stylingTip: string;
    itemIds: string[];
    top3Perfumes: string[];
    wardrobePerfumeId?: string;
    wardrobePerfumeReason?: string;
    internetPerfumeSuggestion: {
      name: string;
      reason: string;
      image: string;
    };
  } | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'items'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const wardrobeItems = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as WardrobeItem[];

      // Sort in-memory to bypass composite index requirement
      wardrobeItems.sort((a, b) => {
        const timeA = (a.createdAt as any)?.seconds || (a.createdAt as any)?._seconds || Number(a.createdAt) || 0;
        const timeB = (b.createdAt as any)?.seconds || (b.createdAt as any)?._seconds || Number(b.createdAt) || 0;
        return timeB - timeA;
      });

      setWardrobe(wardrobeItems);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'items');
    });

    return unsubscribe;
  }, [user.uid]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt || wardrobe.length === 0) return;

    setIsGenerating(true);
    setSuggestion(null);
    setSaved(false);
    setError(null);

    try {
      const result = await generateOutfitSuggestions(wardrobe, prompt);
      setSuggestion(result);
    } catch (err: any) {
      console.error("Error generating outfit:", err);
      setError(err?.message || "Failed to generate outfit. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveOutfit = async () => {
    if (!suggestion || saved) return;
    
    const allItemIds = [...suggestion.itemIds];
    if (suggestion.wardrobePerfumeId && !allItemIds.includes(suggestion.wardrobePerfumeId)) {
      allItemIds.push(suggestion.wardrobePerfumeId);
    }

    try {
      await addDoc(collection(db, 'outfits'), {
        name: suggestion.outfitTitle,
        items: allItemIds,
        prompt,
        userId: user.uid,
        createdAt: serverTimestamp()
      });
      setSaved(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'outfits');
    }
  };

  const suggestedItems = wardrobe.filter(item => 
    suggestion?.itemIds.includes(item.id) && item.category !== 'perfume'
  );

  const selectedWardrobePerfume = suggestion?.wardrobePerfumeId 
    ? wardrobe.find(w => w.id === suggestion.wardrobePerfumeId) 
    : null;

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-12 gap-8 items-stretch">
        <div className="col-span-12 lg:col-span-8 relative bg-white border border-black min-h-[600px] flex items-center justify-center overflow-hidden">
          <div className="absolute top-0 left-6 text-[150px] font-serif opacity-[0.03] select-none pointer-events-none italic">
            01
          </div>

          <AnimatePresence mode="wait">
            {suggestion ? (
              <motion.div 
                key="suggestion"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="relative w-full h-full p-20 flex items-center justify-center"
              >
                <div className="grid grid-cols-2 md:grid-cols-3 gap-12 w-full max-w-4xl">
                  {suggestedItems.map((item, index) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 40, rotate: index % 2 === 0 ? -3 : 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.15, type: 'spring' }}
                      className="group relative"
                    >
                      <div className="aspect-[3/4] bg-white border border-black p-2 shadow-2xl transition-transform hover:scale-105 hover:rotate-0 duration-500">
                         <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain mix-blend-multiply" />
                         <div className="absolute -bottom-2 -right-2 bg-black text-white text-[8px] font-bold uppercase tracking-widest px-4 py-1">
                           {item.category}
                         </div>
                      </div>
                      <div className="mt-4 text-center">
                        <p className="font-serif italic text-sm">{item.name}</p>
                        <p className="text-[9px] uppercase font-bold tracking-[0.2em] opacity-40 mt-1">{item.color}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="absolute bottom-8 left-8 flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-black animate-pulse"></div>
                  <p className="text-[10px] uppercase tracking-[0.2em] font-bold">
                    Style Formed: Harmony Optimized
                  </p>
                </div>
              </motion.div>
            ) : isGenerating ? (
              <motion.div 
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center gap-6"
              >
                <div className="w-16 h-16 border border-black flex items-center justify-center animate-spin">
                  <Sparkles size={24} strokeWidth={1} />
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-black animate-pulse"></div>
                  <p className="text-[11px] uppercase tracking-[0.3em] font-bold">
                    Curating aesthetic balance...
                  </p>
                </div>
              </motion.div>
            ) : (
              <div className="text-center space-y-4 max-w-sm px-8">
                {error ? (
                  <div className="border border-red-500 bg-red-50 p-6 text-red-600 space-y-3">
                    <p className="font-serif italic text-lg font-bold">Generation Unsuccessful</p>
                    <p className="text-xs leading-relaxed uppercase tracking-wider font-semibold opacity-80 break-words">
                      {error}
                    </p>
                    <button 
                      onClick={() => setError(null)}
                      className="text-[10px] uppercase tracking-widest font-bold underline hover:opacity-80 block mx-auto mt-2"
                    >
                      Dismiss
                    </button>
                  </div>
                ) : (
                  <>
                    <Sparkles size={32} strokeWidth={1} className="mx-auto opacity-10 mb-6" />
                    <h3 className="text-2xl font-serif italic tracking-tight">
                      Stylist Scene
                    </h3>
                    <p className="text-xs uppercase tracking-widest leading-loose opacity-40 font-bold">
                      Describe your vision below. <br/> 
                      Atmosphere, occasion or palette.
                    </p>
                  </>
                )}
              </div>
            )}
          </AnimatePresence>
        </div>

        <div className="col-span-12 lg:col-span-4 flex flex-col gap-8">
          <div className="flex-1 border border-black bg-white p-8">
             <p className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-30 mb-8 border-b border-black pb-4">
               Composition Meta-data
             </p>
             
             <AnimatePresence mode="wait">
               {suggestion ? (
                 <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-10"
                 >
                   <div className="space-y-4">
                     <h3 className="font-serif italic text-3xl leading-tight border-b border-black/5 pb-4 break-words">{suggestion.outfitTitle}</h3>
                     <p className="text-xs font-medium leading-relaxed opacity-60 text-justify uppercase tracking-wider break-words hyphens-auto">
                       {suggestion.stylingTip}
                     </p>
                   </div>

                    <div className="space-y-4 pt-10">
                       <div className="flex justify-between items-center text-[10px] border-b border-black/10 pb-2">
                         <span className="opacity-40 uppercase font-bold tracking-widest">VIBE</span>
                         <span className="font-bold tracking-widest">ARTISTRY</span>
                       </div>
                       <div className="flex justify-between items-center text-[10px] border-b border-black/10 pb-2">
                         <span className="opacity-40 uppercase font-bold tracking-widest">HARMONY</span>
                         <span className="font-bold tracking-widest uppercase">{wardrobe.length > 0 ? "HIGH" : "NULL"}</span>
                       </div>
                       <div className="flex justify-between items-start gap-4 text-[10px] border-b border-black/10 pb-2">
                         <span className="opacity-40 uppercase font-bold tracking-widest whitespace-nowrap">SCENT</span>
                         <span className="font-bold uppercase text-right break-words flex-1 tracking-tight">
                           {selectedWardrobePerfume ? selectedWardrobePerfume.name : suggestion.internetPerfumeSuggestion.name}
                         </span>
                       </div>
                    </div>

                   <div className="space-y-8 pt-10 border-t border-black/5">
                      {selectedWardrobePerfume && (
                        <div className="space-y-4">
                          <p className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-30">{t.wardrobePerfume}</p>
                          <div className="aspect-square w-full border border-black p-2 bg-white flex items-center justify-center">
                            <img 
                              src={selectedWardrobePerfume.imageUrl} 
                              alt={selectedWardrobePerfume.name}
                              className="w-full h-full object-contain mix-blend-multiply"
                            />
                          </div>
                          <div className="space-y-2">
                            <p className="font-serif italic text-lg leading-tight border-b border-black/5 pb-2">
                              {selectedWardrobePerfume.name}
                            </p>
                            <p className="text-[11px] font-medium leading-relaxed italic border-l-2 border-black pl-4 py-1 text-justify opacity-80">
                              {suggestion.wardrobePerfumeReason || selectedWardrobePerfume.description}
                            </p>
                          </div>
                        </div>
                      )}

                       <div className="space-y-3">
                         <p className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-30">
                           {selectedWardrobePerfume 
                             ? 'Recommended alongside yours' 
                             : t.internetPerfume}
                         </p>
                        
                        <div className="space-y-2">
                           <p className="font-serif italic text-lg leading-tight border-b border-black/5 pb-2">
                             {suggestion.internetPerfumeSuggestion.name}
                           </p>
                           <p className="text-[11px] font-medium leading-relaxed italic border-l-2 border-black pl-4 py-1 text-justify opacity-80">
                             {suggestion.internetPerfumeSuggestion.reason}
                           </p>
                        </div>
                      </div>

                       <div className="space-y-2 pt-4 border-t border-black/5">
                          <p className="text-[9px] uppercase font-bold tracking-widest opacity-40 italic">
                            Top-3 additions
                          </p>
                         <ul className="space-y-1.5">
                           {suggestion.top3Perfumes.map((perfume, idx) => (
                             <motion.li 
                               key={idx}
                               initial={{ opacity: 0, x: -10 }}
                               animate={{ opacity: 1, x: 0 }}
                               transition={{ delay: 0.1 * idx }}
                               className="text-[10px] font-bold tracking-wider flex items-center gap-2"
                             >
                               <span className="w-1 h-1 bg-black rounded-full" />
                               {perfume}
                             </motion.li>
                           ))}
                         </ul>
                      </div>
                   </div>

                    <div className="flex flex-col gap-3 pt-10 border-t border-black/5">
                      <button 
                         onClick={handleSaveOutfit}
                         disabled={saved}
                         className={cn(
                           "w-full py-4 border border-black text-[10px] uppercase tracking-[0.2em] font-bold transition-all",
                           saved ? "bg-green-500 text-white border-green-500" : "bg-black text-white hover:bg-zinc-800"
                         )}
                       >
                         {saved ? 'In lookbook' : t.save}
                       </button>
                       <button 
                         onClick={() => { setSuggestion(null); setSaved(false); setPrompt(''); }}
                         className="w-full py-4 border border-black text-[10px] uppercase tracking-[0.2em] font-bold hover:bg-black hover:text-white transition-all"
                       >
                         Reset scene
                       </button>
                    </div>
                 </motion.div>
               ) : (
                <div className="h-full flex flex-col items-center justify-center opacity-20 italic font-serif">
                   Waiting for input...
                </div>
               )}
             </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="relative group max-w-4xl mx-auto w-full">
        <div className="relative flex items-center bg-white border border-black shadow-2xl shadow-black/5 overflow-hidden focus-within:ring-4 ring-black/5 transition-all">
          <span className="pl-6 text-[10px] uppercase font-bold tracking-[0.2em] opacity-40 whitespace-nowrap">{t.promptLabel}</span>
          <input 
            type="text" 
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isGenerating}
            placeholder={t.promptPlaceholder} 
            className="flex-1 bg-white py-6 px-4 text-sm focus:outline-none italic font-serif tracking-wide transition-all"
          />
          <button 
            onClick={handleGenerate}
            disabled={isGenerating || !prompt || wardrobe.length === 0}
            className="bg-black text-white px-10 self-stretch text-[11px] uppercase tracking-[0.2em] font-bold hover:bg-zinc-800 transition-all disabled:opacity-30 flex items-center justify-center gap-3"
          >
            {isGenerating ? (
              <span className="flex items-center gap-2">
                <RotateCcw size={12} className="animate-spin" />
                ...
              </span>
            ) : (
              <>
                <Sparkles size={14} />
                {t.generate}
              </>
            )}
          </button>
        </div>

        {!suggestion && !isGenerating && (
          <div className="flex flex-wrap gap-4 justify-center mt-6">
            {['Gala Night', 'Minimalist Office', 'Gallery Opening', 'Summer Party'].map(tag => (
              <button 
                key={tag}
                onClick={() => setPrompt(`Create an outfit for ${tag.toLowerCase()}`)}
                className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-30 hover:opacity-100 transition-opacity border-b border-transparent hover:border-black"
              >
                # {tag}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
