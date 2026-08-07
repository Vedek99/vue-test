<template>
  <div
    class="explosion"
    :class="{ big: size > 40 }"
    :style="{ left: x + 'px', top: y + 'px', '--s': size + 'px' }"
  />
</template>

<script setup>
defineProps({
  x: Number,
  y: Number,
  size: { type: Number, default: 36 },
})
</script>

<style scoped>
.explosion {
  position: absolute;
  width: var(--s);
  height: var(--s);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  z-index: 9;
  background: radial-gradient(circle, #fff 0%, #ffaa44 25%, #ff5533 55%, rgba(255, 60, 20, 0) 75%);
  animation: boom 0.5s ease-out forwards;
}

.explosion.big {
  background: radial-gradient(circle, #fff 0%, #ffdd44 25%, #ff8833 55%, rgba(255, 90, 20, 0) 75%);
  box-shadow: 0 0 20px rgba(255, 120, 40, 0.8);
}

@keyframes boom {
  0% { transform: translate(-50%, -50%) scale(0.3); opacity: 1; }
  60% { transform: translate(-50%, -50%) scale(1.6); opacity: 1; }
  100% { transform: translate(-50%, -50%) scale(2); opacity: 0; }
}
</style>
