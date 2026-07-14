import { reactive, ref } from 'vue'

export function useGame() {
  const player = reactive({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    angle: -Math.PI / 2,
    isMoving: false,
  })

  const keys = new Set()
  const stars = ref([])
  const enemies = reactive([])
  let nextEnemyId = 0

  function generateStars() {
    const arr = []
    for (let i = 0; i < 200; i++) {
      arr.push({
        id: i,
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        size: 0.5 + Math.random() * 1.5,
        delay: Math.random() * 3,
        duration: 1.5 + Math.random() * 2,
      })
    }
    stars.value = arr
  }

  function spawnEnemy() {
    let x, y, attempts = 0
    do {
      x = 80 + Math.random() * (window.innerWidth - 160)
      y = 80 + Math.random() * (window.innerHeight - 160)
      attempts++
    } while (
      Math.hypot(x - player.x, y - player.y) < 250 &&
      attempts < 50
    )

    return {
      id: nextEnemyId++,
      x, y,
      angle: Math.random() * Math.PI * 2,
      level: 1,
      state: 'patrol',
      patrolTarget: {
        x: Math.random() * (window.innerWidth - 100) + 50,
        y: Math.random() * (window.innerHeight - 100) + 50,
      },
      patrolTimer: 2 + Math.random() * 3,
      alive: true,
    }
  }

  function onKeyDown(e) {
    keys.add(e.key.toLowerCase())
    const codeMap = {
      ArrowUp: 'arrowup',
      ArrowDown: 'arrowdown',
      ArrowLeft: 'arrowleft',
      ArrowRight: 'arrowright',
    }
    if (codeMap[e.code]) keys.add(codeMap[e.code])
    const nav = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ']
    if (nav.includes(e.key.toLowerCase()) || e.code.startsWith('Arrow')) e.preventDefault()
  }

  function onKeyUp(e) {
    keys.delete(e.key.toLowerCase())
    const codeMap = {
      ArrowUp: 'arrowup',
      ArrowDown: 'arrowdown',
      ArrowLeft: 'arrowleft',
      ArrowRight: 'arrowright',
    }
    if (codeMap[e.code]) keys.delete(codeMap[e.code])
  }

  let rafId = null
  let lastTime = 0
  const PLAYER_SPEED = 300
  const ENEMY_PATROL_SPEED = 40
  const ENEMY_PURSUE_SPEED = 120
  const DETECT_RADIUS = 300
  const LOSE_RADIUS = 400

  function update(delta) {
    let dx = 0, dy = 0
    if (keys.has('w') || keys.has('arrowup')) dy = -1
    if (keys.has('s') || keys.has('arrowdown')) dy = 1
    if (keys.has('a') || keys.has('arrowleft')) dx = -1
    if (keys.has('d') || keys.has('arrowright')) dx = 1

    player.isMoving = dx !== 0 || dy !== 0

    if (player.isMoving) {
      player.angle = Math.atan2(dy, dx)
      const len = Math.sqrt(dx * dx + dy * dy)
      player.x += (dx / len) * PLAYER_SPEED * delta
      player.y += (dy / len) * PLAYER_SPEED * delta
    }

    const m = 50
    player.x = Math.max(m, Math.min(window.innerWidth - m, player.x))
    player.y = Math.max(m, Math.min(window.innerHeight - m, player.y))

    for (const enemy of enemies) {
      if (!enemy.alive) continue
      updateEnemy(enemy, delta)
    }
  }

  function updateEnemy(e, delta) {
    const dx = player.x - e.x
    const dy = player.y - e.y
    const dist = Math.hypot(dx, dy)

    if (dist < DETECT_RADIUS) {
      e.state = 'pursue'
    } else if (dist > LOSE_RADIUS) {
      e.state = 'patrol'
    }

    if (e.state === 'pursue') {
      e.angle = Math.atan2(dy, dx)
      if (dist > 0) {
        e.x += (dx / dist) * ENEMY_PURSUE_SPEED * delta
        e.y += (dy / dist) * ENEMY_PURSUE_SPEED * delta
      }
    } else {
      const tx = e.patrolTarget.x - e.x
      const ty = e.patrolTarget.y - e.y
      const tDist = Math.hypot(tx, ty)

      if (tDist < 40 || e.patrolTimer <= 0) {
        e.patrolTarget = {
          x: Math.random() * (window.innerWidth - 100) + 50,
          y: Math.random() * (window.innerHeight - 100) + 50,
        }
        e.patrolTimer = 2 + Math.random() * 3
      }

      e.patrolTimer -= delta
      if (tDist > 0) {
        e.angle = Math.atan2(ty, tx)
        e.x += (tx / tDist) * ENEMY_PATROL_SPEED * delta
        e.y += (ty / tDist) * ENEMY_PATROL_SPEED * delta
      }
    }

    const m = 50
    e.x = Math.max(m, Math.min(window.innerWidth - m, e.x))
    e.y = Math.max(m, Math.min(window.innerHeight - m, e.y))
  }

  function loop(time) {
    const delta = Math.min((time - lastTime) / 1000, 0.05)
    lastTime = time
    update(delta)
    rafId = requestAnimationFrame(loop)
  }

  function start() {
    generateStars()
    enemies.push(spawnEnemy(), spawnEnemy(), spawnEnemy())
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    lastTime = performance.now()
    rafId = requestAnimationFrame(loop)
  }

  function stop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
  }

  function onResize() {
    generateStars()
    const m = 50
    player.x = Math.max(m, Math.min(window.innerWidth - m, player.x))
    player.y = Math.max(m, Math.min(window.innerHeight - m, player.y))
    for (const e of enemies) {
      e.x = Math.max(m, Math.min(window.innerWidth - m, e.x))
      e.y = Math.max(m, Math.min(window.innerHeight - m, e.y))
    }
  }

  return { player, stars, enemies, start, stop, onResize }
}
