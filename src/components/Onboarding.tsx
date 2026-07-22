import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Zap, Cloud, ArrowRight, Check } from 'lucide-react';
import Logo from './Logo';

interface OnboardingProps {
  onComplete: () => void;
}

const steps = [
  {
    icon: <Sparkles className="w-6 h-6 text-black" />,
    title: "Capture at the speed of thought",
    description: "A distraction-free environment designed to let your writing flow without friction. Just open and type.",
  },
  {
    icon: <Zap className="w-6 h-6 text-black" />,
    title: "Format with ease",
    description: "Highlight, link, and structure your ideas instantly using our seamless rich-text editor and keyboard shortcuts.",
  },
  {
    icon: <Cloud className="w-6 h-6 text-black" />,
    title: "Synced instantly",
    description: "Your notes are securely backed up to the cloud as you type. Real-time sync across all your devices.",
  }
];

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050505]/80 backdrop-blur-sm selection:bg-white/20">
      {/* Background ambient glow effect */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03)_0%,transparent_50%)]"></div>
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md bg-[#0A0A0A] border border-[#1F1F1F] rounded-2xl shadow-2xl relative z-10 overflow-hidden flex flex-col"
      >
        <div className="p-8 pb-10 min-h-[320px] flex flex-col items-center text-center relative">
          <div className="mb-6">
            <Logo size="lg" variant="full" />
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="flex flex-col items-center w-full"
            >
              <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mb-8 shadow-lg shadow-white/5">
                {steps[currentStep].icon}
              </div>
              
              <h2 className="text-2xl font-semibold text-white mb-3 tracking-tight">
                {steps[currentStep].title}
              </h2>
              
              <p className="text-[#A3A3A3] text-[15px] leading-relaxed max-w-sm">
                {steps[currentStep].description}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="px-8 py-6 bg-[#050505] border-t border-[#1F1F1F] flex items-center justify-between">
          <div className="flex items-center gap-2">
            {steps.map((_, index) => (
              <div 
                key={index} 
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  currentStep === index ? "w-6 bg-white" : "w-1.5 bg-[#262626]"
                }`}
              />
            ))}
          </div>
          
          <button
            onClick={handleNext}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-black font-medium text-sm rounded-xl hover:bg-neutral-200 transition-all shadow-sm active:scale-95"
            aria-label={currentStep === steps.length - 1 ? "Get Started" : "Next step"}
          >
            {currentStep === steps.length - 1 ? (
              <>
                <span>Get Started</span>
                <Check size={16} />
              </>
            ) : (
              <>
                <span>Next</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
