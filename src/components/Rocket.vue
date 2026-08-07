<template>
  <div
    class="rocket"
    :style="{
      left: x + 'px',
      top: y + 'px',
      transform: `translate(-50%, -50%) rotate(${deg}deg)`,
    }"
  >
    <svg viewBox="0 0 20 40" width="26">
      <defs>
        <linearGradient id="rocketFlame" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff" />
          <stop offset="30%" stop-color="#ffaa44" />
          <stop offset="100%" stop-color="#ff4422" stop-opacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M10 2 L14 24 L10 30 L6 24 Z"
        fill="#e8e8f0" stroke="#999" stroke-width="1" stroke-linejoin="round"
      />
      <circle cx="10" cy="14" r="3" fill="#4488ff" />
      <path d="M6 22 L2 30 L6 28 Z" fill="#ff6644" stroke="#cc4422" stroke-width="0.8" />
      <path d="M14 22 L18 30 L14 28 Z" fill="#ff6644" stroke="#cc4422" stroke-width="0.8" />
      <path
        d="M8 30 Q10 40 12 30 Q10 33 8 30 Z"
        fill="url(#rocketFlame)"
        class="flame"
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

const deg = computed(() => props.angle * (180 / Math.PI) + 90)
</script>

<style scoped>
.rocket {
  position: absolute;
  z-index: 8;
  pointer-events: none;
  will-change: transform;
  filter: drop-shadow(0 0 6px rgba(255, 140, 60, 0.7));
}

.flame {
  animation: flameFlicker 0.08s ease-in-out infinite;
  transform-origin: 10px 30px;
}

@keyframes flameFlicker {
  0%, 100% { transform: scaleY(1); opacity: 0.9; }
  50% { transform: scaleY(1.4); opacity: 1; }
}
</style>
