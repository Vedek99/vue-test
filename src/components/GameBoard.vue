<template>
  <div class="game-board" @click="onBoardClick">
    <div
      v-for="star in stars"
      :key="star.id"
      class="star"
      :style="{
        left: star.x + 'px',
        top: star.y + 'px',
        width: star.size + 'px',
        height: star.size + 'px',
        '--delay': star.delay + 's',
        '--duration': star.duration + 's',
      }"
    />

    <div class="planet-container">
      <Planet />
    </div>

    <PlayerShip
      :x="player.x"
      :y="player.y"
      :angle="player.angle"
      :is-moving="player.isMoving"
    />

    <EnemyShip
      v-for="enemy in aliveEnemies"
      :key="enemy.id"
      :x="enemy.x"
      :y="enemy.y"
      :angle="enemy.angle"
      :boss="enemy.boss"
      :highlight="!!targeting"
    />

    <template v-for="(l, i) in lasers" :key="i">
      <Rocket
        v-if="l.kind === 'rocket'"
        :x="l.x"
        :y="l.y"
        :angle="l.angle"
      />
      <Laser
        v-else
        :x="l.x"
        :y="l.y"
        :angle="l.angle"
        :owner="l.owner"
        :alive="l.alive"
        :kind="l.kind"
        :big="l.upgraded"
      />
    </template>

    <Explosion
      v-for="ex in explosions"
      :key="ex.id"
      :x="ex.x"
      :y="ex.y"
      :size="ex.size"
    />

    <template v-if="laserStrikeActive">
      <div class="ultimate-dark" />
      <div
        class="ultimate-flash"
        :style="{ left: laserStrike.impactX + 'px', top: laserStrike.impactY + 'px' }"
      />
      <div
        class="ultimate-beam"
        :style="{
          left: laserStrike.x + 'px',
          top: laserStrike.y + 'px',
          width: laserStrike.length + 'px',
          transform: `rotate(${laserStrike.angle * (180 / Math.PI)}deg)`,
        }"
      >
        <div class="beam-core" />
      </div>
    </template>

    <Hangar
      :x="hangar.x"
      :y="hangar.y"
      :active="hangar.active"
      :locked="hangar.locked"
      :credits="player.credits"
      :ammo-full="player.ammo >= player.maxAmmo && player.rockets >= player.maxRockets"
      :hp-full="player.hp >= player.maxHp"
      :skills="skills"
      :on-refill-ammo="refillAmmo"
      :on-refill-hp="refillHp"
      :on-buy-skill="buySkill"
      :on-upgrade-skill="upgradeSkill"
    />

    <div class="skills">
      <button
        v-for="s in skillList"
        :key="s.name"
        class="skill-btn"
        :class="{ ready: s.owned && s.cooldown <= 0, cooling: s.cooldown > 0, active: targeting === s.name, ultimate: s.ultimate && s.owned }"
        :disabled="!s.owned || s.cooldown > 0"
        @click.stop="useSkill(s.name)"
      >
        <span class="skill-name">{{ s.label }}</span>
        <span v-if="targeting === s.name" class="skill-sub">Выбери цель</span>
        <span v-else-if="!s.owned" class="skill-sub">{{ s.hint || 'Купи в ангаре — 50' }}</span>
        <span v-else-if="s.cooldown > 0" class="skill-sub">{{ Math.ceil(s.cooldown) }}с</span>
        <span v-else class="skill-sub ready-txt">Готов</span>
      </button>
    </div>

    <button
      v-if="player.level >= 4"
      class="prestige-btn"
      @click.stop="prestige"
    >
      Престиж — открывает «Лазерный удар»
    </button>

    <div v-if="targeting" class="targeting-hint">
      Выбери цель для залпа ракет (Esc — отмена)
    </div>

    <div v-if="dead" class="death-overlay">
      <div class="death-title">Ты погиб</div>
      <div class="death-sub">Респавн через {{ Math.ceil(respawnLeft) }}с</div>
      <div class="death-note">Кредиты сохранены ({{ player.credits }})</div>
    </div>

    <div class="hud">
      <div class="hud-row">
        <span>HP: {{ player.hp }}/{{ player.maxHp }}</span>
        <span class="bar"><span class="fill hp" :style="{ width: (player.hp / player.maxHp * 100) + '%' }" /></span>
      </div>
      <div class="hud-row">
        <span>Shield: {{ player.shield }}/{{ player.maxShield }}</span>
        <span class="bar"><span class="fill shield" :style="{ width: player.maxShield ? (player.shield / player.maxShield * 100) + '%' : '0%' }" /></span>
      </div>
      <div class="hud-row">
        <span>Ammo: {{ player.ammo }}/{{ player.maxAmmo }}</span>
        <span class="bar"><span class="fill ammo" :style="{ width: (player.ammo / player.maxAmmo * 100) + '%' }" /></span>
      </div>
      <div class="hud-row">
        <span>Rockets: {{ player.rockets }}/{{ player.maxRockets }} [R]</span>
      </div>
      <div class="hud-row">
        <span>Level: {{ player.level }}</span>
        <span v-if="player.prestigeCount" class="hud-note">Prestige x{{ player.prestigeCount }}</span>
      </div>
      <div class="hud-row">
        <span v-if="player.level >= 4">XP: MAX</span>
        <span v-else>XP: {{ player.xp }}/{{ player.xpNeeded }}</span>
        <span v-if="player.level < 4" class="bar"><span class="fill xp" :style="{ width: (player.xp / player.xpNeeded * 100) + '%' }" /></span>
        <span v-else class="hud-note">Престиж доступен</span>
      </div>
      <div class="hud-row">
        <span>Kills: {{ player.totalKills }}</span>
        <span class="hud-note">Enemies: {{ aliveEnemies.length }}/3</span>
      </div>
      <div class="hud-row">
        <span>Credits: {{ player.credits }}</span>
        <span class="hud-note">+10 (+5 сильный, босс +40)</span>
      </div>
      <div class="hud-row">
        <span>Hangar:</span>
        <span class="hud-note">{{ hangarStatus }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue'
import { useGame } from '../composables/useGame'
import Planet from './Planet.vue'
import PlayerShip from './PlayerShip.vue'
import EnemyShip from './EnemyShip.vue'
import Laser from './Laser.vue'
import Rocket from './Rocket.vue'
import Hangar from './Hangar.vue'
import Explosion from './Explosion.vue'

const { player, stars, enemies, lasers, explosions, hangar, skills, dead, respawnLeft, targeting, handleBoardClick, refillAmmo, refillHp, buySkill, upgradeSkill, useSkill, prestige, laserStrikeActive, laserStrike, start, stop, onResize } = useGame()

const aliveEnemies = computed(() => enemies.filter(e => e.alive))

const skillList = computed(() => [
  { name: 'artillery', label: skills.artillery.level >= 1 ? 'Артобстрел II' : 'Артобстрел', owned: skills.artillery.owned, cooldown: skills.artillery.cooldown },
  { name: 'multiRocket', label: skills.multiRocket.level >= 1 ? 'Залп ракет II' : 'Залп ракет', owned: skills.multiRocket.owned, cooldown: skills.multiRocket.cooldown },
  { name: 'laserStrike', label: 'Лазерный удар', owned: skills.laserStrike.owned, cooldown: skills.laserStrike.cooldown, hint: 'Откроется после престижа', ultimate: true },
])

const hangarStatus = computed(() => {
  if (hangar.locked) return 'Нужен уровень 2'
  if (hangar.active) return 'В зоне ангара'
  return 'Подойди к ангару'
})

function onBoardClick(e) {
  handleBoardClick(e.clientX, e.clientY)
}

onMounted(() => {
  start()
  window.addEventListener('resize', onResize)
})

onUnmounted(() => {
  stop()
  window.removeEventListener('resize', onResize)
})
</script>

<style scoped>
.game-board {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: linear-gradient(180deg, #0a0a1a 0%, #1a1a3a 100%);
}

.star {
  position: absolute;
  border-radius: 50%;
  background: #fff;
  animation: twinkle var(--duration) ease-in-out infinite;
  animation-delay: var(--delay);
  pointer-events: none;
}

@keyframes twinkle {
  0%, 100% { opacity: 0.2; }
  50% { opacity: 1; }
}

.planet-container {
  position: absolute;
  top: 30px;
  right: 20px;
  pointer-events: none;
}

.hud {
  position: absolute;
  top: 10px;
  left: 10px;
  color: #fff;
  font-family: monospace;
  font-size: 13px;
  background: rgba(0, 0, 0, 0.6);
  padding: 10px 14px;
  border-radius: 6px;
  z-index: 20;
  min-width: 200px;
}

.hud-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.hud-row span:first-child {
  min-width: 100px;
}

.bar {
  flex: 1;
  height: 8px;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 4px;
  overflow: hidden;
}

.fill {
  display: block;
  height: 100%;
  border-radius: 4px;
  transition: width 0.1s;
}

.fill.hp { background: #44dd66; }
.fill.shield { background: #4488ff; }
.fill.ammo { background: #ffaa44; }
.fill.xp { background: #cc66ff; }

.hud-note {
  min-width: 0 !important;
  color: #aaa;
  font-size: 11px;
}

.skills {
  position: absolute;
  top: 10px;
  right: 10px;
  display: flex;
  gap: 8px;
  z-index: 20;
}

.skill-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-width: 110px;
  padding: 6px 10px;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid #555;
  border-radius: 6px;
  color: #fff;
  font-family: monospace;
  font-size: 12px;
  cursor: pointer;
}

.skill-btn.ready {
  border-color: #ffaa44;
  box-shadow: 0 0 8px rgba(255, 170, 68, 0.3);
}

.skill-btn.ready:hover:not(:disabled) {
  background: rgba(255, 170, 68, 0.15);
}

.skill-btn.cooling {
  border-color: #4488ff;
}

.skill-btn:disabled {
  cursor: default;
  opacity: 0.85;
}

.skill-sub {
  font-size: 10px;
  color: #aaa;
}

.skill-btn.active {
  border-color: #ffdd44;
  box-shadow: 0 0 12px rgba(255, 221, 68, 0.5);
}

.skill-sub.ready-txt {
  color: #ffaa44;
}

.targeting-hint {
  position: absolute;
  top: 70px;
  right: 10px;
  z-index: 20;
  padding: 6px 12px;
  background: rgba(0, 0, 0, 0.7);
  border: 1px solid #ffdd44;
  border-radius: 6px;
  color: #ffdd44;
  font-family: monospace;
  font-size: 13px;
  animation: pulse 0.8s ease-in-out infinite;
}

.death-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(10, 0, 0, 0.6);
  color: #fff;
  font-family: monospace;
  z-index: 30;
}

.death-title {
  font-size: 40px;
  color: #ff4444;
  text-shadow: 0 0 20px rgba(255, 0, 0, 0.6);
}

.death-sub {
  font-size: 18px;
  margin-top: 10px;
}

.death-note {
  font-size: 13px;
  color: #aaa;
  margin-top: 6px;
}

.prestige-btn {
  position: absolute;
  top: 70px;
  right: 10px;
  z-index: 20;
  padding: 8px 16px;
  background: rgba(204, 102, 255, 0.15);
  border: 1px solid #cc66ff;
  border-radius: 6px;
  color: #cc66ff;
  font-family: monospace;
  font-size: 13px;
  cursor: pointer;
  animation: pulse 1.2s ease-in-out infinite;
}

.prestige-btn:hover {
  background: rgba(204, 102, 255, 0.3);
}

.skill-btn.ultimate.ready {
  border-color: #cc66ff;
  box-shadow: 0 0 10px rgba(204, 102, 255, 0.5);
}

.ultimate-dark {
  position: absolute;
  inset: 0;
  z-index: 14;
  pointer-events: none;
  background: radial-gradient(circle, rgba(8, 8, 40, 0.1) 0%, rgba(0, 0, 18, 0.9) 100%);
  animation: darkPulse 1.4s ease-out forwards;
}

.ultimate-flash {
  position: absolute;
  width: 900px;
  height: 900px;
  transform: translate(-50%, -50%);
  z-index: 16;
  pointer-events: none;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 190, 90, 0.6) 0%, rgba(255, 60, 40, 0.3) 45%, transparent 70%);
  animation: flashFade 1.4s ease-out forwards;
}

.ultimate-beam {
  position: absolute;
  width: 4000px;
  height: 64px;
  transform-origin: 0 50%;
  z-index: 15;
  pointer-events: none;
}
.beam-core {
  width: 100%;
  height: 100%;
  border-radius: 8px;
  background: linear-gradient(90deg, #ffffff 0%, #ffcc44 6%, #ff7733 22%, #ff2d2d 45%, #5533ff 72%, rgba(85, 51, 255, 0) 100%);
  box-shadow: 0 0 24px rgba(255, 150, 50, 0.95), 0 0 90px rgba(255, 50, 50, 0.8), 0 0 190px rgba(70, 70, 255, 0.75);
  animation: beamBlast 1.4s ease-out forwards;
}

@keyframes darkPulse {
  0% { opacity: 0; }
  12% { opacity: 1; }
  55% { opacity: 1; }
  100% { opacity: 0; }
}

@keyframes flashFade {
  0% { opacity: 0.95; }
  35% { opacity: 0.45; }
  100% { opacity: 0; }
}

@keyframes beamBlast {
  0% { transform: scaleX(0.02); opacity: 0; }
  8% { transform: scaleX(1.02); opacity: 1; }
  22% { transform: scaleX(0.97); }
  35% { transform: scaleX(1.01); }
  55% { transform: scaleX(1); opacity: 1; }
  100% { transform: scaleX(1.03); opacity: 0; }
}
</style>
