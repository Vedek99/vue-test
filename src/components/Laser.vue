<template>
  <div
    v-if="alive"
    class="laser"
    :class="[owner, kind, { big }]"
    :style="{
      left: x + 'px',
      top: y + 'px',
      transform: `translate(-50%, -50%) rotate(${deg}deg)`,
    }"
  />
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  x: Number,
  y: Number,
  angle: Number,
  owner: String,
  alive: Boolean,
  kind: { type: String, default: 'laser' },
  big: { type: Boolean, default: false },
})

const deg = computed(() => props.angle * (180 / Math.PI))
</script>

<style scoped>
.laser {
  position: absolute;
  width: 18px;
  height: 3px;
  border-radius: 2px;
  pointer-events: none;
  z-index: 8;
}

.laser.player {
  background: #44ddff;
  box-shadow: 0 0 8px #44ddff, 0 0 16px #2288cc;
}

.laser.enemy {
  background: #ff4444;
  box-shadow: 0 0 8px #ff4444, 0 0 16px #cc2222;
}

.laser.shell {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: radial-gradient(circle, #fff 0%, #ffdd66 40%, #ff9944 70%, rgba(255, 120, 40, 0) 100%);
  box-shadow: 0 0 12px #ffaa44, 0 0 24px #ff7733;
}

.laser.shell.big {
  width: 20px;
  height: 20px;
  box-shadow: 0 0 16px #ffcc44, 0 0 34px #ff8833;
}
</style>
