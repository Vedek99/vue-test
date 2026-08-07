<template>
  <div class="hangar" :style="{ left: x + 'px', top: y + 'px' }">
    <svg width="280" height="90" viewBox="0 0 280 90">
      <text
        x="140"
        y="16"
        text-anchor="middle"
        font-size="13"
        font-family="monospace"
        :fill="locked ? '#666' : active ? '#44ff88' : '#aaa'"
      >
        HANGAR
      </text>
      <ellipse cx="140" cy="82" rx="135" ry="10" fill="#232342" stroke="#4a4a7a" />
      <rect x="40" y="44" width="200" height="40" rx="8" fill="#1a1a33" stroke="#5a5a9a" />
      <rect x="130" y="50" width="20" height="28" rx="3" fill="#2a2a4a" stroke="#666" />
      <circle
        cx="58"
        cy="64"
        r="5"
        class="light"
        :fill="active ? '#44ff88' : locked ? '#555' : '#ffaa44'"
      />
      <circle
        cx="222"
        cy="64"
        r="5"
        class="light light-right"
        :fill="active ? '#44ff88' : locked ? '#555' : '#ffaa44'"
      />
    </svg>

    <div v-if="locked" class="hangar-label">Нужен уровень 2</div>
    <div v-else-if="!active" class="hangar-label">Подойди к ангару</div>
    <div v-else class="hangar-actions">
      <button
        class="hangar-btn"
        :disabled="credits < 30 || ammoFull"
        @click="onRefillAmmo"
      >
        Боезапас — 30
      </button>
      <button
        class="hangar-btn"
        :disabled="credits < 30 || hpFull"
        @click="onRefillHp"
      >
        Здоровье — 30
      </button>

      <div class="skill-block">
        <div class="skill-title">Артобстрел</div>
        <button
          v-if="!skills.artillery.owned"
          class="hangar-btn"
          :disabled="credits < 50"
          @click="onBuySkill('artillery')"
        >
          Купить — 50
        </button>
        <button
          v-else-if="skills.artillery.level < 1"
          class="hangar-btn"
          :disabled="credits < 40"
          @click="onUpgradeSkill('artillery')"
        >
          Улучшить — 40
        </button>
        <span v-else class="skill-max">Улучшен ✓</span>
      </div>

      <div class="skill-block">
        <div class="skill-title">Залп ракет</div>
        <button
          v-if="!skills.multiRocket.owned"
          class="hangar-btn"
          :disabled="credits < 50"
          @click="onBuySkill('multiRocket')"
        >
          Купить — 50
        </button>
        <button
          v-else-if="skills.multiRocket.level < 1"
          class="hangar-btn"
          :disabled="credits < 40"
          @click="onUpgradeSkill('multiRocket')"
        >
          Улучшить — 40
        </button>
        <span v-else class="skill-max">Улучшен ✓</span>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  x: { type: Number, required: true },
  y: { type: Number, required: true },
  active: { type: Boolean, default: false },
  locked: { type: Boolean, default: true },
  credits: { type: Number, default: 0 },
  ammoFull: { type: Boolean, default: true },
  hpFull: { type: Boolean, default: true },
  skills: { type: Object, default: () => ({}) },
  onRefillAmmo: { type: Function, default: null },
  onRefillHp: { type: Function, default: null },
  onBuySkill: { type: Function, default: null },
  onUpgradeSkill: { type: Function, default: null },
})
</script>

<style scoped>
.hangar {
  position: absolute;
  transform: translate(-50%, -70%);
  pointer-events: none;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.hangar-label {
  color: #aaa;
  font-family: monospace;
  font-size: 12px;
  margin-top: -6px;
}

.hangar-actions {
  margin-top: -2px;
  display: flex;
  align-items: flex-end;
  gap: 8px;
}

.skill-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.skill-title {
  font-family: monospace;
  font-size: 12px;
  color: #ccc;
}

.skill-max {
  font-family: monospace;
  font-size: 12px;
  color: #cc66ff;
  padding: 4px 10px;
}

.hangar-btn {
  pointer-events: auto;
  font-family: monospace;
  font-size: 12px;
  color: #fff;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid #44ff88;
  border-radius: 4px;
  padding: 4px 10px;
  cursor: pointer;
}

.hangar-btn:hover:not(:disabled) {
  background: rgba(68, 255, 136, 0.2);
}

.hangar-btn:disabled {
  opacity: 0.4;
  cursor: default;
  border-color: #555;
}

.hangar-btn.owned {
  border-color: #cc66ff;
  color: #cc66ff;
  opacity: 0.8;
}

.light {
  animation: blink 1.2s ease-in-out infinite;
}

.light.light-right {
  animation-delay: 0.6s;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}
</style>
