
"use client"

import React, { useState } from 'react';
import { HelpCircle, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { explainMedicalTerm } from '@/ai/flows/explain-medical-terms-in-emr-flow';

interface AIExplainerToolProps {
  term: string;
  inline?: boolean;
}

export function AIExplainerTool({ term, inline = false }: AIExplainerToolProps) {
  const [explanation, setExplanation] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const handleExplain = async () => {
    if (explanation) return;
    setLoading(true);
    try {
      const result = await explainMedicalTerm({ medicalTerm: term });
      setExplanation(result.explanation);
    } catch (error) {
      console.error("AI explanation failed", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={(open) => {
      setIsOpen(open);
      if (open) handleExplain();
    }}>
      <PopoverTrigger asChild>
        {inline ? (
          <button className="inline-flex items-center gap-1 text-primary hover:underline font-medium ml-1">
            <Sparkles className="h-3 w-3" />
            <span className="text-xs">Explain</span>
          </button>
        ) : (
          <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full">
            <HelpCircle className="h-4 w-4 text-primary" />
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-80 p-4 shadow-xl border-primary/20">
        <div className="space-y-3">
          <div className="flex items-center gap-2 border-b pb-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <h4 className="font-semibold text-sm">Medical Term Explained</h4>
          </div>
          
          <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Term: {term}
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-4 space-y-2">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <p className="text-xs text-muted-foreground">Analyzing medical term...</p>
            </div>
          ) : (
            <div className="text-sm leading-relaxed text-foreground">
              {explanation || "Could not generate an explanation at this time."}
            </div>
          )}
          
          <div className="pt-2 border-t text-[10px] text-muted-foreground italic">
            AI-generated summary for information only. Always consult with a professional.
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
