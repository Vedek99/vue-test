<template>
  <svg width="180" height="180" viewBox="0 0 180 180">
    <defs>
      <radialGradient id="planetGlow" cx="50%" cy="50%" r="50%">
        <stop offset="60%" stop-color="rgba(80, 140, 255, 0.12)" />
        <stop offset="100%" stop-color="rgba(80, 140, 255, 0)" />
      </radialGradient>
      <radialGradient id="planetBody" cx="40%" cy="40%" r="60%">
        <stop offset="0%" stop-color="#6ab0e6" />
        <stop offset="40%" stop-color="#3a7bbd" />
        <stop offset="70%" stop-color="#1a3a6a" />
        <stop offset="100%" stop-color="#0a1a3a" />
      </radialGradient>
    </defs>
    <circle cx="90" cy="90" r="100" fill="url(#planetGlow)" />
    <circle cx="90" cy="90" r="70" fill="url(#planetBody)" />
  </svg>
</template>
