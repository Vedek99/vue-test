import { reactive, ref } from 'vue'

export function useGame() {
  const player = reactive({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    angle: -Math.PI / 2,
    isMoving: false,
    hp: 100,
    maxHp: 100,
    shield: 0,
    maxShield: 0,
    ammo: 50,
    maxAmmo: 50,
    rockets: 5,
    maxRockets: 5,
    laserCooldown: 0,
    rocketCooldown: 0,
    attackRadius: 250,
    level: 1,
    xp: 0,
    xpNeeded: 10,
    totalKills: 0,
    normalKills: 0,
    prestigeCount: 0,
    credits: 0,
  })

  const keys = new Set()
  const stars = ref([])
  const enemies = reactive([])
  const lasers = reactive([])
  const explosions = reactive([])
  let nextEnemyId = 0
  let nextExplosionId = 0
  let spawnCount = 0
  let bossSpawnCount = 0
  let enemySpawnTimer = 0

  const hangar = reactive({
    x: window.innerWidth / 2,
    y: window.innerHeight - 45,
    radius: 160,
    levelRequired: 2,
    active: false,
    locked: true,
  })

  const skills = reactive({
    artillery: { owned: false, cooldown: 0, level: 0 },
    multiRocket: { owned: false, cooldown: 0, level: 0 },
    laserStrike: { owned: false, cooldown: 0, level: 0 },
  })

  const dead = ref(false)
  const respawnLeft = ref(0)
  const targeting = ref(null)
  const laserStrikeActive = ref(false)
  const laserStrike = reactive({ x: 0, y: 0, angle: 0, length: 4000, impactX: 0, impactY: 0 })
  let respawnTimer = 0
  let laserStrikeTimer = 0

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
    spawnCount++
    const isBoss = Math.floor(player.normalKills / 5) > bossSpawnCount
    if (isBoss) bossSpawnCount++
    const baseHp = 30 + spawnCount * 10
    const baseDmg = 1 + Math.floor(spawnCount / 2)
    const baseXp = 5 + spawnCount * 2

    const hp = isBoss ? baseHp * 3 : baseHp
    const laserDamage = isBoss ? baseDmg * 2 : baseDmg
    const xpReward = isBoss ? baseXp * 3 : baseXp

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
      hp,
      maxHp: hp,
      laserDamage,
      xpReward,
      boss: isBoss,
      strong: spawnCount > 5 || isBoss,
      laserCooldown: 0,
      attackRadius: isBoss ? 320 : 250,
    }
  }

  function gainXp(amount) {
    player.xp += amount
    while (player.xp >= player.xpNeeded) {
      player.xp -= player.xpNeeded
      levelUp()
    }
  }

  function levelUp() {
    const nextLevel = player.level + 1

    if (nextLevel > 4) {
      player.xpNeeded = Infinity
      return
    }

    player.level = nextLevel
    const bonus = LEVEL_BONUSES[nextLevel]
    if (bonus) {
      player.maxHp += bonus.hp
      player.hp += bonus.hp
      player.maxShield += bonus.shield
      player.shield += bonus.shield
      player.maxRockets += bonus.rockets
      player.rockets += bonus.rockets
      player.maxAmmo += bonus.ammo
      player.ammo += bonus.ammo
    }
    player.xpNeeded = XP_TO_LEVEL[nextLevel] ?? 100
  }

  function killEnemy(target) {
    if (!target.alive) return
    target.alive = false
    player.totalKills++
    if (!target.boss) player.normalKills++
    gainXp(target.xpReward)
    player.credits += target.boss ? 40 : 10 + (target.strong ? 5 : 0)
  }

  function fireLaserSalvo(fromX, fromY, target, damage, owner, count, opts = {}) {
    const targetY = target.y, targetX = target.x
    const baseAngle = Math.atan2(targetY - fromY, targetX - fromX)
    const speed = opts.speed || (owner === 'player' ? 800 : 500)
    const lateral = opts.lateral || 0
    const spreadStep = opts.spread !== undefined ? opts.spread : 0.06
    const perpX = -Math.sin(baseAngle)
    const perpY = Math.cos(baseAngle)
    for (let i = 0; i < count; i++) {
      const off = i - (count - 1) / 2
      const angle = baseAngle + off * spreadStep
      const targetOffset = opts.randomOffset && count > 1
        ? { dx: (Math.random() * 2 - 1) * 10, dy: (Math.random() * 2 - 1) * 10 }
        : null
      lasers.push({
        x: fromX + perpX * off * lateral,
        y: fromY + perpY * off * lateral,
        targetId: target.id != null ? target.id : 'player',
        targetOffset,
        speed,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        damage,
        owner,
        angle,
        alive: true,
        kind: opts.kind || 'laser',
        wobble: opts.wobble || 0,
      })
    }
  }

  function fireArtillery(e, upgraded) {
    const damage = upgraded ? 50 : 25
    for (let i = 0; i < 5; i++) {
      const offX = (Math.random() * 2 - 1) * 45
      const offY = (Math.random() * 2 - 1) * 45
      const fromX = Math.random() * window.innerWidth
      const fromY = -60 - Math.random() * 120
      const speed = 420 + Math.random() * 380
      const angle = Math.atan2(e.y + offY - fromY, e.x + offX - fromX)
      lasers.push({
        x: fromX,
        y: fromY,
        targetId: e.id,
        targetOffset: { dx: offX, dy: offY },
        speed,
        damage,
        owner: 'player',
        angle,
        alive: true,
        kind: 'shell',
        upgraded: !!upgraded,
      })
    }
  }

  function findNearestEnemy(cx, cy, radius) {
    let nearest = null, nearDist = radius
    for (const e of enemies) {
      if (!e.alive) continue
      const d = Math.hypot(e.x - cx, e.y - cy)
      if (d < nearDist) {
        nearDist = d
        nearest = e
      }
    }
    return nearest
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
    if (e.key.toLowerCase() === 'r' && player.rockets > 0 && player.rocketCooldown <= 0) {
      const target = findNearestEnemy(player.x, player.y, player.attackRadius)
      if (target) {
        const noseX = player.x + Math.cos(player.angle) * 60
        const noseY = player.y + Math.sin(player.angle) * 60
        fireLaserSalvo(noseX, noseY, target, 30, 'player', 1, { kind: 'rocket', speed: 500, wobble: 0.08 })
        player.rockets--
        player.rocketCooldown = 3
      }
    }
    if (e.key === 'Escape') cancelTargeting()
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
  const STOP_DIST = 100
  const ENEMY_SPAWN_INTERVAL = 10
  const MAX_ALIVE_ENEMIES = 3
  const REFILL_COST = 30
  const SKILL_COST = 50
  const SKILL_UPGRADE_COST = 40
  const SKILL_COOLDOWN = 20
  const RESPAWN_DELAY = 2
  const LASER_STRIKE_DAMAGE = 500
  const LASER_STRIKE_DURATION = 1.4

  const XP_TO_LEVEL = { 1: 10, 2: 30, 3: 60, 4: 100 }
  const LEVEL_BONUSES = {
    2: { hp: 10, shield: 5, rockets: 1, ammo: 10 },
    3: { hp: 10, shield: 10, rockets: 2, ammo: 10 },
    4: { hp: 10, shield: 5, rockets: 1, ammo: 10 },
  }

  function update(delta) {
    if (player.hp <= 0 && !dead.value) {
      dead.value = true
      respawnTimer = RESPAWN_DELAY
    }

    if (dead.value) {
      respawnTimer -= delta
      respawnLeft.value = Math.max(0, respawnTimer)
      if (respawnTimer <= 0) {
        respawn()
        dead.value = false
        respawnLeft.value = 0
      }
      return
    }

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

    enemySpawnTimer -= delta
    if (enemySpawnTimer <= 0) {
      enemySpawnTimer = ENEMY_SPAWN_INTERVAL
      const aliveCount = enemies.filter(e => e.alive).length
      if (aliveCount < MAX_ALIVE_ENEMIES) {
        for (let i = enemies.length - 1; i >= 0; i--) {
          if (!enemies[i].alive) enemies.splice(i, 1)
        }
        enemies.push(spawnEnemy())
      }
    }

    updatePlayerAttack(delta)
    updateHangar(delta)
    updateLasers(delta)
    updateExplosions(delta)

    if (laserStrikeActive.value) {
      laserStrikeTimer -= delta
      if (laserStrikeTimer <= 0) laserStrikeActive.value = false
    }

    for (const key in skills) {
      if (skills[key].cooldown > 0) skills[key].cooldown -= delta
    }
  }

  function updateExplosions(delta) {
    for (let i = explosions.length - 1; i >= 0; i--) {
      explosions[i].age += delta
      if (explosions[i].age > 0.5) explosions.splice(i, 1)
    }
  }

  function updateHangar(delta) {
    hangar.locked = player.level < hangar.levelRequired
    const dist = Math.hypot(player.x - hangar.x, player.y - hangar.y)
    hangar.active = !hangar.locked && dist < hangar.radius && player.hp > 0
  }

  function refillAmmo() {
    if (!hangar.active) return
    if (player.credits < REFILL_COST) return
    if (player.ammo >= player.maxAmmo && player.rockets >= player.maxRockets) return
    player.credits -= REFILL_COST
    player.ammo = player.maxAmmo
    player.rockets = player.maxRockets
  }

  function refillHp() {
    if (!hangar.active) return
    if (player.credits < REFILL_COST) return
    if (player.hp >= player.maxHp) return
    player.credits -= REFILL_COST
    player.hp = player.maxHp
  }

  function resetPlayer() {
    player.level = 1
    player.xp = 0
    player.xpNeeded = 10
    player.totalKills = 0
    player.normalKills = 0
    player.hp = 100
    player.maxHp = 100
    player.shield = 0
    player.maxShield = 0
    player.ammo = 50
    player.maxAmmo = 50
    player.rockets = 5
    player.maxRockets = 5
    player.laserCooldown = 0
    player.rocketCooldown = 0
    player.x = window.innerWidth / 2
    player.y = window.innerHeight / 2
    player.angle = -Math.PI / 2
    enemies.splice(0)
    lasers.splice(0)
    explosions.splice(0)
    targeting.value = null
    laserStrikeActive.value = false
    spawnCount = 0
    bossSpawnCount = 0
    enemySpawnTimer = 0
    enemies.push(spawnEnemy())
  }

  function respawn() {
    resetPlayer()
  }

  function prestige() {
    if (player.level < 4) return
    resetPlayer()
    player.prestigeCount++
    skills.laserStrike.owned = true
  }

  function buySkill(name) {
    const skill = skills[name]
    if (!skill) return
    if (skill.owned) return
    if (!hangar.active) return
    if (player.credits < SKILL_COST) return
    player.credits -= SKILL_COST
    skill.owned = true
  }

  function upgradeSkill(name) {
    const skill = skills[name]
    if (!skill) return
    if (!skill.owned || skill.level >= 1) return
    if (!hangar.active) return
    if (player.credits < SKILL_UPGRADE_COST) return
    player.credits -= SKILL_UPGRADE_COST
    skill.level = 1
  }

  function useSkill(name) {
    const skill = skills[name]
    if (!skill || !skill.owned) return
    if (skill.cooldown > 0) return

    if (name === 'artillery') {
      const targets = enemies.filter(e => e.alive)
      if (!targets.length) return
      const upgraded = skills.artillery.level >= 1
      for (const e of targets) {
        fireArtillery(e, upgraded)
      }
      skill.cooldown = SKILL_COOLDOWN
    } else if (name === 'multiRocket') {
      targeting.value = name
    } else if (name === 'laserStrike') {
      const alive = enemies.filter(e => e.alive)
      if (!alive.length) return
      const boss = alive.find(e => e.boss)
      const target = boss || alive.reduce((a, b) => (b.hp > a.hp ? b : a))
      const nose = 70
      const ox = player.x + Math.cos(player.angle) * nose
      const oy = player.y + Math.sin(player.angle) * nose
      const dx = target.x - ox
      const dy = target.y - oy
      const dl = Math.hypot(dx, dy) || 1
      const nx = dx / dl
      const ny = dy / dl
      const strikeAngle = Math.atan2(dy, dx)
      const corridor = 160

      let hit = null
      let hitT = Infinity
      for (const e of alive) {
        const t = (e.x - ox) * nx + (e.y - oy) * ny
        if (t < 0) continue
        const px = ox + nx * t
        const py = oy + ny * t
        if (Math.hypot(e.x - px, e.y - py) > corridor) continue
        if (t < hitT) {
          hitT = t
          hit = e
        }
      }

      if (hit) {
        hit.hp -= LASER_STRIKE_DAMAGE
        explosions.push({ id: nextExplosionId++, x: hit.x, y: hit.y, size: 110, age: 0 })
        if (hit.hp <= 0) killEnemy(hit)
        laserStrike.length = hitT + 140
        laserStrike.impactX = hit.x
        laserStrike.impactY = hit.y
      } else {
        laserStrike.length = 4000
        laserStrike.impactX = ox + nx * 4000
        laserStrike.impactY = oy + ny * 4000
      }
      laserStrike.x = ox
      laserStrike.y = oy
      laserStrike.angle = strikeAngle
      laserStrikeActive.value = true
      laserStrikeTimer = LASER_STRIKE_DURATION
      skill.cooldown = SKILL_COOLDOWN
    }
  }

  function selectTarget(enemy) {
    if (targeting.value !== 'multiRocket') return
    if (!enemy || !enemy.alive) return
    targeting.value = null
    const noseX = player.x + Math.cos(player.angle) * 60
    const noseY = player.y + Math.sin(player.angle) * 60
    const count = 3 + (skills.multiRocket.level >= 1 ? 1 : 0)
    fireLaserSalvo(noseX, noseY, enemy, 30, 'player', count, {
      kind: 'rocket',
      speed: 500,
      wobble: 0.08,
      lateral: 18,
      spread: 0.05,
      randomOffset: true,
    })
    skills.multiRocket.cooldown = SKILL_COOLDOWN
  }

  function cancelTargeting() {
    targeting.value = null
  }

  function handleBoardClick(x, y) {
    if (targeting.value !== 'multiRocket') return
    const target = findNearestEnemy(x, y, 50)
    if (target) selectTarget(target)
    else cancelTargeting()
  }

  function updatePlayerAttack(delta) {
    if (player.hp <= 0) return

    if (player.laserCooldown > 0) player.laserCooldown -= delta
    if (player.rocketCooldown > 0) player.rocketCooldown -= delta
    if (player.laserCooldown <= 0) {
      const target = findNearestEnemy(player.x, player.y, player.attackRadius)
      if (target && player.ammo >= 6) {
        fireLaserSalvo(player.x, player.y, target, 5, 'player', 6)
        player.ammo -= 6
        player.laserCooldown = 0.8
      }
    }
  }

  function updateLasers(delta) {
    for (let i = lasers.length - 1; i >= 0; i--) {
      const l = lasers[i]

      if (l.owner === 'enemy') {
        if (player.hp <= 0) { lasers.splice(i, 1); continue }
        l.x += l.vx * delta
        l.y += l.vy * delta
        if (
          l.x < -60 || l.x > window.innerWidth + 60 ||
          l.y < -60 || l.y > window.innerHeight + 60
        ) {
          lasers.splice(i, 1)
          continue
        }
        if (Math.hypot(player.x - l.x, player.y - l.y) < 12) {
          const dmg = l.damage
          if (player.shield >= dmg) {
            player.shield -= dmg
          } else {
            player.hp -= (dmg - player.shield)
            player.shield = 0
          }
          lasers.splice(i, 1)
        }
        continue
      }

      const target = enemies.find(e => e.id === l.targetId && e.alive)
      if (!target) { lasers.splice(i, 1); continue }
      const tx = target.x + (l.targetOffset ? l.targetOffset.dx : 0)
      const ty = target.y + (l.targetOffset ? l.targetOffset.dy : 0)
      const dx = tx - l.x
      const dy = ty - l.y
      const dist = Math.hypot(dx, dy)

      if (dist < 12) {
        target.hp -= l.damage
        if (l.kind === 'shell' || l.kind === 'rocket') {
          explosions.push({
            id: nextExplosionId++,
            x: l.x,
            y: l.y,
            size: l.kind === 'rocket' ? 46 + Math.random() * 26 : 30 + Math.random() * 24,
            age: 0,
          })
        }
        if (target.hp <= 0) killEnemy(target)
        lasers.splice(i, 1)
      } else {
        l.age = (l.age || 0) + delta
        l.angle = Math.atan2(dy, dx)
        const wobble = l.wobble ? Math.sin(l.age * 8) * l.wobble : 0
        const a = l.angle + wobble
        l.x += Math.cos(a) * l.speed * delta
        l.y += Math.sin(a) * l.speed * delta
      }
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
      if (dist > STOP_DIST && dist > 0) {
        e.x += (dx / dist) * ENEMY_PURSUE_SPEED * delta
        e.y += (dy / dist) * ENEMY_PURSUE_SPEED * delta
      }

      e.laserCooldown -= delta
      if (e.laserCooldown <= 0 && dist < e.attackRadius) {
        fireLaserSalvo(e.x, e.y, player, e.laserDamage, 'enemy', 6)
        e.laserCooldown = 4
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
    enemies.push(spawnEnemy())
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
    hangar.x = window.innerWidth / 2
    hangar.y = window.innerHeight - 45
    const m = 50
    player.x = Math.max(m, Math.min(window.innerWidth - m, player.x))
    player.y = Math.max(m, Math.min(window.innerHeight - m, player.y))
    for (const e of enemies) {
      e.x = Math.max(m, Math.min(window.innerWidth - m, e.x))
      e.y = Math.max(m, Math.min(window.innerHeight - m, e.y))
    }
  }

  return {
    player,
    stars,
    enemies,
    lasers,
    explosions,
    hangar,
    skills,
    dead,
    respawnLeft,
    targeting,
    handleBoardClick,
    cancelTargeting,
    refillAmmo,
    refillHp,
    buySkill,
    upgradeSkill,
    useSkill,
    prestige,
    laserStrikeActive,
    laserStrike,
    start,
    stop,
    onResize,
  }
}
