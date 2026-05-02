import React, { useState } from "react";
import { CinematicHero } from "./cinematic-landing-hero"; // Assuming it is in the same folder

export default function CinematicHeroDemo() {
  const [showLoader, setShowLoader] = useState(true);

  return (
    <div className="overflow-x-hidden w-full min-h-screen relative">
      {/* 
        This is a placeholder for your current home screen. 
        It will be revealed once the animation completes.
      */}
      {!showLoader && (
        <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
          <h1 className="text-4xl font-bold text-gray-800 dark:text-white">
            Welcome to the Home Screen
          </h1>
        </div>
      )}

      {/* The CinematicHero acts as the loading animation overlay */}
      {showLoader && (
        <CinematicHero
          onAnimationComplete={() => setShowLoader(false)}
        />
      )}
    </div>
  );
}
