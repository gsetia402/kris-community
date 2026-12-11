import React, { createContext, useContext, useState } from 'react';
import { PickedImage } from '../lib/images';

export interface OnboardingDraft {
  email: string;
  password: string;
  name: string;
  bio: string;
  avatar: PickedImage | null;
  interests: string[];
  city: string;
}

interface OnboardingContextType {
  draft: OnboardingDraft;
  update: (patch: Partial<OnboardingDraft>) => void;
  reset: () => void;
}

const initialDraft: OnboardingDraft = {
  email: '',
  password: '',
  name: '',
  bio: '',
  avatar: null,
  interests: [],
  city: '',
};

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = useState<OnboardingDraft>(initialDraft);

  function update(patch: Partial<OnboardingDraft>) {
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  function reset() {
    setDraft(initialDraft);
  }

  return (
    <OnboardingContext.Provider value={{ draft, update, reset }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error('useOnboarding must be inside OnboardingProvider');
  return ctx;
}
