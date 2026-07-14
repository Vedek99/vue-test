<template>
  <div
    class="enemy-wrapper"
    :style="{
      left: `${x}px`,
      top: `${y}px`,
      transform: `translate(-50%, -50%) rotate(${rotationDeg}deg)`,
    }"
  >
    <svg viewBox="0 0 100 120" width="90" class="enemy-svg">
      <defs>
        <linearGradient id="enemyCanopy" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#FF8C8C" stop-opacity="1" />
          <stop offset="100%" stop-color="#DC143C" stop-opacity="1" />
        </linearGradient>
        <radialGradient id="enemyFire" cx="50%" cy="0%" r="100%" fx="50%" fy="0%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="1" />
          <stop offset="20%" stop-color="#FF6347" stop-opacity="1" />
          <stop offset="50%" stop-color="#FF0000" stop-opacity="1" />
          <stop offset="100%" stop-color="#FF0000" stop-opacity="0" />
        </radialGradient>
      </defs>

      <path
        class="wing"
        d="M 35 60 L 15 75 L 25 80 L 35 70 Z"
        fill="#CD5C5C" stroke="#B22222" stroke-width="1.5" stroke-linejoin="round"
      />
      <path
        class="wing"
        d="M 65 60 L 85 75 L 75 80 L 65 70 Z"
        fill="#CD5C5C" stroke="#B22222" stroke-width="1.5" stroke-linejoin="round"
      />

      <rect x="44" y="75" width="12" height="6" rx="1" fill="#8B0000" stroke="#4A0000" stroke-width="1.5" />
      <rect x="46" y="76" width="8" height="4" rx="0.5" fill="#4A0000" />

      <path
        class="fuselage"
        d="M 50 10 L 65 60 L 58 78 L 42 78 L 35 60 Z"
        fill="#4A1525" stroke="#2A0000" stroke-width="2" stroke-linejoin="round"
      />

      <path
        class="canopy"
        d="M 50 30 L 57 52 L 50 62 L 43 52 Z"
        fill="url(#enemyCanopy)" stroke="#8B0000" stroke-width="1.2" stroke-linejoin="round"
      />

      <line x1="50" y1="12" x2="50" y2="30" stroke="#2A0000" stroke-width="1.2" stroke-opacity="0.6" />
      <line x1="36" y1="60" x2="64" y2="60" stroke="#2A0000" stroke-width="1.2" stroke-opacity="0.6" />
      <path d="M 42 70 L 58 70" stroke="#2A0000" stroke-width="1.2" stroke-opacity="0.6" />

      <path
        d="M 46 80 Q 50 115 54 80 Q 50 85 46 80 Z"
        fill="url(#enemyFire)"
        class="fire-path"
      />
    </svg>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  x: Number,
  y: Number,
  angle: Number,
})

const rotationDeg = computed(() => {
  return (props.angle + Math.PI / 2) * (180 / Math.PI)
})
</script>

<style scoped>
.enemy-wrapper {
  position: absolute;
  z-index: 5;
  will-change: transform;
}

.enemy-svg {
  filter: drop-shadow(0 0 6px rgba(255, 0, 0, 0.4));
}

.fire-path {
  animation: enemyFlicker 0.12s ease-in-out infinite;
  transform-origin: 50px 80px;
}

@keyframes enemyFlicker {
  0%, 100% { transform: scaleY(1); opacity: 0.8; }
  25% { transform: scaleY(1.2); opacity: 1; }
  50% { transform: scaleY(0.85); opacity: 0.5; }
  75% { transform: scaleY(1.1); opacity: 0.9; }
}
</style>
