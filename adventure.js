import { gameFile } from './game-files.js'
import { centerOf, keyOf } from './elephant-grid.js'
import { routes } from './adventure-routes.js'
import { challengeUrl, compareScores, encodeImage, nativeShare, parseChallenge, renderStory, storyConfig } from './adventure-sharing.js'

function add(parent, tag, text, className) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  if (className) node.className = className
  parent.append(node)
  return node
}

function button(parent, label, action, className) {
  const node = add(parent, 'button', label, className)
  node.type = 'button'
  node.onclick = action
  return node
}

export function createAdventure({ troop, places, focus, frameWalk, mark, onActivity, renderWalkScene, openExpeditions, onLanguageChange }) {
  const dialog = document.querySelector('#adventure-dialog')
  const content = document.querySelector('#adventure-content')
  const launcher = document.querySelector('#adventure-open')
  const close = document.querySelector('#adventure-close')
  const languageButton = document.querySelector('#adventure-language')
  const heading = document.querySelector('#adventure-title')
  const shareSettings = storyConfig()
  const friend = parseChallenge(new URL(location.href).searchParams, routes)
  const visited = new Set()
  const placeById = new Map(places.map(place => [place.id, place]))
  let phase = friend?.trail ? 'ready' : 'picker', trail = friend?.trail
  let opponent = friend?.trail ? friend : null
  let stops = [], speaking = null, wrong = false, lastCell, planned = null, result, routeImage, cardUrl
  let language = 0
  const t = (en, th) => language ? th : en
  const name = place => language ? place.nameTh : place.name
  const count = (n, en, th) => t(n + ' ' + en, n + ' ' + th)
  const steps = n => count(n, n === 1 ? 'step' : 'steps', 'ก้าว')
  const stamps = n => count(n, n === 1 ? 'stamp' : 'stamps', 'ตราประทับ')
  const show = () => { if (!dialog.open) dialog.showModal() }
  const active = () => phase === 'walk'
  const talkLabel = stop => t('Talk to the ' + stop.role[0], 'คุยกับ' + stop.role[1])

  close.onclick = () => dialog.close()
  languageButton.onclick = () => { const next=t('th','en'); setLanguage(next); onLanguageChange?.(next) }
  launcher.onclick = () => { render(); show() }

  function setLanguage(locale) {
    const next = Number(locale === 'th')
    if (language === next) return
    language = next
    if (active()) setPins()
    if (dialog.open) render()
  }

  function setPins() {
    mark(stops.map(stop => stop.site), t('en', 'th'))
  }

  function begin() {
    visited.clear()
    speaking = null
    planned = null
    wrong = false
    result = null
    routeImage = null
    phase = 'walk'
    stops = trail.stops.map(stop => {
      const site = placeById.get(stop.id)
      return { ...stop, site, cell:troop.landmarkCell(site.coordinates) }
    })
    lastCell = keyOf(troop.landmarkCell(trail.start))
    onActivity(true)
    troop.beginWalk(trail.budget, trail.start)
    setPins()
    focus(troop.snapshot().point)
    render()
  }

  function changed(state) {
    if (!active()) return
    launcher.textContent = t('Adventure · ', 'ผจญภัย · ') + steps(state.steps)
    if (state.moving) return
    const key = keyOf(state.cell)
    if (key === lastCell) return
    lastCell = key
    const arrived = stops.find(stop => keyOf(stop.cell) === key)
    planned = arrived?.id ?? null
    speaking = null
    if ((arrived || state.steps === 0) && !document.querySelector('dialog[open]:not(#adventure-dialog)')) {
      focus(state.point)
      render()
      show()
    }
  }

  function picker() {
    phase = 'picker'
    result = null
    routeImage = null
    opponent = null
    trail = null
    launcher.textContent = 'Thailand Adventure'
    render()
  }

  function finish(state) {
    const landmarks = Array.from(visited, id => {
      const stop = stops.find(stop => stop.id === id)
      return { id, cell:stop.cell, names:[stop.site.name, stop.site.nameTh] }
    })
    result = { stamps:landmarks.length, steps:trail.budget-state.steps, landmarks,
      walk:troop.walkedCells(), finish:state.cell }
    routeImage = renderWalkScene(result).catch(() => null)
    phase = 'result'
    troop.endWalk()
    mark(null)
    onActivity(false)
    launcher.textContent = t('Adventure scorecard', 'การ์ดคะแนน')
    render()
  }

  function renderPicker() {
    if (friend?.invalid) add(content, 'p', t('That challenge is unavailable. Choose a trail to play.', 'คำท้านี้ใช้ไม่ได้ เลือกเส้นทางเพื่อเริ่มเล่น'))
    if(openExpeditions){
      const card=button(content,'',()=>{dialog.close();openExpeditions()},'side-expeditions')
      add(card,'strong',t('Geography expeditions','เกมสำรวจภูมิศาสตร์'))
      add(card,'span',t('Identify provinces from geographic clues.','ทายจังหวัดจากคำใบ้ทางภูมิศาสตร์'))
    }
    add(content, 'h3', t('Elephant trails', 'เส้นทางเดินช้าง'))
    const list = add(content, 'div', '', 'adventure-regions')
    for (const route of routes) {
      const item = button(list, '', () => { trail = route; phase = 'ready'; render() }, 'adventure-region')
      item.style.setProperty('--trail-art', 'url("' + route.art + '")')
      add(item, 'strong', route.names[language])
      add(item, 'span', route.camp[language] + ' · ' + count(route.stops.length, 'landmarks', 'จุดหมาย') + ' · ' + steps(route.budget))
    }
  }

  function renderReady() {
    if (opponent) {
      add(content, 'h3', t('Beat your friend’s score', 'ทำคะแนนแซงเพื่อน'))
      add(content, 'p', stamps(opponent.stamps) + ' · ' + steps(opponent.steps))
      add(content, 'p', t('Most stamps wins. If you tie, fewer steps wins.', 'ใครได้ตราประทับมากกว่าชนะ หากเท่ากัน คนที่เดินน้อยกว่าชนะ'))
    }
    add(content, 'p', t('Start at ', 'เริ่มที่ ') + trail.camp[language] + ' · ' + steps(trail.budget))
    const list = add(content, 'ul', '', 'adventure-preview-stops')
    for (const stop of trail.stops) add(list, 'li', name(placeById.get(stop.id)))
    add(content, 'p', t('Walk to a landmark and answer a local character’s question to earn a stamp.', 'เดินไปยังจุดหมายและตอบคำถามของตัวละครท้องถิ่นเพื่อรับตราประทับ'))
    const actions = add(content, 'div', '', 'adventure-actions')
    button(actions, t('Start trail', 'เริ่มเดินทาง'), begin, 'adventure-primary')
    button(actions, t('Choose another region', 'เลือกภูมิภาคอื่น'), picker)
  }

  function renderQuiz() {
    const stop = speaking
    add(content, 'h3', name(stop.site))
    add(content, 'p', stop.role[language], 'adventure-role')
    add(content, 'p', stop.clue[language])
    const answered = visited.has(stop.id)
    if (answered) {
      const status = add(content, 'p', t('Stamp collected · ', 'ได้รับตราประทับ · ') + stop.answers[0][language], 'adventure-earned')
      status.setAttribute('role', 'status')
    } else {
      add(content, 'p', stop.question[language], 'adventure-question')
      if (wrong) {
        const hint = add(content, 'p', t('Hint · Look for ', 'คำใบ้ · มองหา ') + stop.answers[0][language], 'adventure-hint')
        hint.setAttribute('role', 'status')
      }
      const options = add(content, 'div', '', 'walk-list')
      const offset = trail.stops.findIndex(item => item.id === stop.id) % 3
      for (let order = 0; order < 3; order++) {
        const index = (order + 3 - offset) % 3
        button(options, stop.answers[index][language], () => {
          if (index === 0) visited.add(stop.id)
          wrong = index !== 0
          render()
        })
      }
    }
    const source = add(content, 'a', t('Landmark source', 'แหล่งอ้างอิง'))
    source.href = stop.site.url
    source.target = '_blank'
    source.rel = 'noopener'
    const row = add(content, 'div', '', 'adventure-actions')
    button(row, t('Back to trail', 'กลับไปที่เส้นทาง'), () => { speaking = null; render() }, 'adventure-primary')
  }

  function renderWalk() {
    const state = troop.snapshot()
    add(content, 'p', t('Steps left ', 'ก้าวที่เหลือ ') + state.steps + ' · ' + visited.size + ' / ' + trail.stops.length + t(' stamps', ' ตราประทับ'), 'adventure-tally')
    if (state.moving) { add(content, 'p', t('Your elephants are on the way.', 'ช้างกำลังเดินทาง')); return }
    if (speaking) { renderQuiz(); return }
    add(content, 'p', t('Pick a landmark or tap a land hex on the map.', 'เลือกจุดหมายหรือแตะช่องบนบกบนแผนที่'))
    const list = add(content, 'div', '', 'walk-list')
    const choices = stops.map(stop => ({ stop, cost:troop.walkingCost(stop.cell) }))
    choices.sort((a,b) => (a.cost !== 0) - (b.cost !== 0) ||
      (b.stop.id === planned) - (a.stop.id === planned) || a.cost - b.cost)
    for (const { stop, cost } of choices) {
      const here = cost === 0
      const action = button(list, '', () => {
        if (here) {
          speaking = stop
          wrong = false
          render()
          return
        }
        troop.select()
        dialog.close()
        frameWalk([state.point, centerOf(stop.cell)])
        if (!troop.command(stop.cell)) { render(); show() }
      }, here ? 'talk' : '')
      const label = add(action, 'strong', here ? talkLabel(stop) : name(stop.site))
      if (here) add(label, 'small', name(stop.site))
      add(action, 'span', (visited.has(stop.id) ? '✓ ' : '') + (here ? t('Here', 'ถึงแล้ว') : steps(cost)))
      action.disabled = cost > state.steps
    }
    button(content, t('Finish & see scorecard', 'จบและดูการ์ดคะแนน'), () => finish(state), 'adventure-primary')
  }

  function renderResult() {
    if (opponent) {
      const outcome = compareScores(result, opponent)
      const outcomes = [t('Your friend wins', 'เพื่อนของคุณชนะ'), t('Draw', 'เสมอ'), t('You win', 'คุณชนะ')]
      add(content, 'h3', outcomes[outcome + 1], 'adventure-outcome')
      const compare = add(content, 'div', '', 'adventure-comparison')
      for (const [label, score] of [[t('You', 'คุณ'), result], [t('Friend', 'เพื่อน'), opponent]]) {
        const column = add(compare, 'div')
        add(column, 'strong', label)
        add(column, 'span', stamps(score.stamps) + ' · ' + steps(score.steps))
      }
    }
    const preview = add(content, 'canvas', '', 'adventure-scorecard')
    preview.setAttribute('role', 'img')
    preview.setAttribute('aria-label', trail.names[language] + ' · ' + stamps(result.stamps) + ' · ' + steps(result.steps))
    const actions = add(content, 'div', '', 'adventure-actions')
    const status = add(content, 'p', t('Preparing your Story card…', 'กำลังสร้างการ์ดสตอรี่…'), 'adventure-share-status')
    status.setAttribute('role', 'status')
    Promise.all([renderStory(preview, trail, result, language, routeImage).catch(() => ({})), shareSettings]).then(([images, settings]) => {
      if (!preview.isConnected) return
      status.textContent = ''
      const native = nativeShare()
      const url = settings.publicUrl && challengeUrl(settings.publicUrl, trail, result)
      const title = trail.names[language] + ' · ' + stamps(result.stamps) + ' · ' + steps(result.steps)
      const saveMessage = t('Save the PNG to add it to your Story.', 'บันทึก PNG เพื่อนำไปลงสตอรี่')
      if (native?.story && settings.metaAppId && images.background && images.sticker) {
        button(actions, t('Share to Instagram Stories', 'แชร์ไปยัง Instagram Stories'), async event => {
          const control = event.currentTarget
          control.disabled = true
          try {
            await native.story({ appId:settings.metaAppId,
              background:await encodeImage(images.background), sticker:await encodeImage(images.sticker) })
          } catch { status.textContent = saveMessage }
          finally { control.disabled = false }
        }, 'adventure-primary')
      }
      if (url) {
        const copyLink = async () => {
          try {
            if (native) await native.copy({ text:url })
            else await navigator.clipboard.writeText(url)
            status.replaceChildren(t('Link copied. Add it with Instagram’s Link sticker.', 'คัดลอกลิงก์แล้ว เพิ่มได้ด้วยสติกเกอร์ลิงก์ใน Instagram'))
          } catch {
            status.replaceChildren()
            const input = add(status, 'input')
            input.value = url
            input.readOnly = true
            input.setAttribute('aria-label', t('Challenge link', 'ลิงก์คำท้า'))
            input.select()
          }
        }
        button(actions, opponent ? t('Send my result', 'ส่งผลของฉัน') : t('Challenge a friend', 'ท้าเพื่อน'), async () => {
          const text = (opponent ? outcomesText(result, opponent) + ' · ' : '') + title
          if (native || navigator.share) {
            try {
              if (native) await native.share({ text, url })
              else await navigator.share({ url, text })
              return
            }
            catch (error) { if (error.name === 'AbortError') return }
          }
          await copyLink()
        }, 'adventure-primary')
        button(actions, t('Copy challenge link', 'คัดลอกลิงก์คำท้า'), copyLink)
      }
      if (!images.scorecard) {
        status.textContent = t('The scorecard image could not be prepared.', 'สร้างภาพการ์ดคะแนนไม่สำเร็จ')
        return
      }
      cardUrl = URL.createObjectURL(images.scorecard)
      const download = add(actions, 'a', t('Save Story PNG', 'บันทึก PNG'), 'save-card')
      download.href = cardUrl
      download.download = 'Thailand-Adventure-' + trail.id + '.png'
      const file = new File([images.scorecard], download.download, { type:'image/png' })
      if (native || navigator.canShare?.({ files:[file] })) {
        button(actions, t('Share scorecard', 'แชร์การ์ดคะแนน'), async () => {
          try {
            if (native) await native.share({ scorecard:await encodeImage(images.scorecard) })
            else await navigator.share({ files:[file], title })
          } catch (error) { if (error.name !== 'AbortError') status.textContent = saveMessage }
        })
      }
    }).catch(() => { status.textContent = t('The scorecard could not be prepared.', 'สร้างการ์ดคะแนนไม่สำเร็จ') })
    const replay = add(content, 'div', '', 'adventure-actions')
    button(replay, t('Try this route again', 'เล่นเส้นทางนี้อีกครั้ง'), begin)
    button(replay, t('Choose another region', 'เลือกภูมิภาคอื่น'), picker)
  }

  function outcomesText(player, other) {
    const outcome = compareScores(player, other)
    return [t('I lost the challenge', 'ฉันแพ้คำท้า'), t('I tied the challenge', 'ฉันเสมอ'), t('I won the challenge', 'ฉันชนะคำท้า')][outcome + 1]
  }

  function render() {
    const restoreFocus = content.contains(document.activeElement)
    if (cardUrl) { URL.revokeObjectURL(cardUrl); cardUrl = null }
    content.replaceChildren()
    dialog.lang = t('en', 'th')
    dialog.style.setProperty('--trail-art', 'url("' + gameFile(trail?.art ?? './assets/art/northeast.webp') + '")')
    heading.textContent = trail?.names[language] ?? t('Side games', 'เกมเสริม')
    languageButton.textContent = t('ไทย', 'English')
    languageButton.lang = t('th', 'en')
    close.setAttribute('aria-label', t('Return to map', 'กลับไปที่แผนที่'))
    if (phase === 'picker') renderPicker()
    else if (phase === 'ready') renderReady()
    else if (active()) renderWalk()
    else renderResult()
    dialog.scrollTop = 0
    if (restoreFocus) content.querySelector('button:not(:disabled)')?.focus({ preventScroll:true })
  }

  function openLandmark(id) {
    if (!active() || !stops.some(stop => stop.id === id)) return false
    planned = id
    speaking = null
    render()
    show()
    return true
  }

  return { active, changed, openLandmark, setLanguage,
    openChallenge() { if (friend) { render(); show() } },
  }
}
