<template>
  <div class="game-board">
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
    />
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue'
import { useGame } from '../composables/useGame'
import Planet from './Planet.vue'
import PlayerShip from './PlayerShip.vue'
import EnemyShip from './EnemyShip.vue'

const { player, stars, enemies, start, stop, onResize } = useGame()

const aliveEnemies = computed(() => enemies.filter(e => e.alive))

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
</style>
