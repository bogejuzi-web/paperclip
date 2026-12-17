import { createContext, useContext } from "react";

// Shared authentication controls are also used outside the first-run pilot.
export const OnboardingCopyContext = createContext(false);

export function useOnboardingCopy() {
  return useContext(OnboardingCopyContext);
}
