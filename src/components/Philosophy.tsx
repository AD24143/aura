import { motion } from 'motion/react';
import { Wind, Layers, Sparkles } from 'lucide-react';
import { t as translations } from '../lib/i18n';

interface PhilosophyProps {}

export function Philosophy({}: PhilosophyProps) {
  const t = translations.philosophy;
  
  const pillars = [
    {
      icon: <Wind size={24} strokeWidth={1} />,
      title: "Ephemeral Aesthetics",
      desc: "We believe that style is not a collection of items, but a caught moment. Our AI analyzes not just colors, but the 'vibe'—that invisible aura that clothing radiates."
    },
    {
      icon: <Layers size={24} strokeWidth={1} />,
      title: "Archetypal Precision",
      desc: "By categorizing your items with archival meticulousness, we help you discover the core archetypes of your personal wardrobe, revealing patterns you never noticed."
    },
    {
      icon: <Sparkles size={24} strokeWidth={1} />,
      title: "Olfactory Synergy",
      desc: "Every visual composition is incomplete without its scent signature. We integrate your perfume collection directly into the styling process for full sensory resonance."
    }
  ];

  return (
    <div className="space-y-24 py-12">
      <header className="text-center space-y-8">
        <span className="text-[10px] uppercase tracking-[0.4em] font-bold opacity-30 border border-black/20 px-6 py-2 rounded-full">
          {t.badge}
        </span>
        <h2 className="text-6xl md:text-8xl font-serif italic tracking-tighter leading-none">
          {t.title}
        </h2>
        <p className="max-w-2xl mx-auto text-xl font-serif italic opacity-60 leading-relaxed">
          {t.intro}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-16">
        {pillars.map((pillar, idx) => (
          <motion.div 
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="space-y-6"
          >
            <div className="w-12 h-12 border border-black flex items-center justify-center opacity-30">
              {pillar.icon}
            </div>
            <h3 className="text-xl font-serif italic">{pillar.title}</h3>
            <p className="text-xs uppercase tracking-widest leading-loose opacity-60 font-bold">
              {pillar.desc}
            </p>
          </motion.div>
        ))}
      </div>

      <section className="border-t border-black pt-24 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-24 items-center">
          <div className="aspect-[4/5] bg-zinc-200 overflow-hidden border border-black p-2">
             <img 
               src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=1000" 
               alt="Aesthetic conceptual" 
               className="w-full h-full object-cover grayscale brightness-110"
             />
          </div>
          <div className="space-y-12">
            <div className="space-y-4">
              <h4 className="text-3xl font-serif italic">
                Our Vision
              </h4>
              <p className="text-sm leading-relaxed opacity-70">
                We strive to free the user from the tedious selection process, enabling them to experiment with their own image.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="text-center py-24 italic font-serif text-3xl opacity-20">
        "Aesthetics is the only truth accessible to man."
      </footer>
    </div>
  );
}
