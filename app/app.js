const $ = s => document.querySelector(s)
const escapeHTML = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const buttons = (items,selected,action) => items.map((item,i) =>
  `<button data-${action}="${i}" aria-pressed="${selected===i}">${item}</button>`).join('')
const meter = (value,total) => `<div class="meter"><div style="width:${Math.max(0,Math.min(100,100*value/total))}%"></div></div>`
const ranks = ['Pawn with bite','Wild knight','Swift bishop','Rook of Yerevan','Queen with a plan','King of Ararat','Master of moves','Grandmaster']
const thresholds = [0,50,200,600,1500,3200,6500,11000]
const pieces = '♟♞♝♜♛♚♚♚'
const modes = ['Choice','Typing','Flashcards']
const intervals = [0,1,3,7,14,30,60]
const day = 86400000
const key = 'rochade-v1'
const state = {xp:0, streak:0, best:0, records:{}, lesson:0, mode:0, reverse:false, muted:false}
let storageError = false
try { Object.assign(state,JSON.parse(localStorage.getItem(key))) } catch { storageError=true }
function save(){
  try { localStorage.setItem(key,JSON.stringify(state)) } catch { storageError=true }
}
const rank = () => thresholds.findLastIndex(x=>state.xp>=x)
const record = c => state.records[c.hy]
const known = l => l.cards.filter(c=>record(c)?.box>0).length
const conquered = l => known(l)===l.cards.length
const due = c => record(c)?.due<=Date.now()
const square = i => 'abcdefgh'[i%8]+(Math.floor(i/8)%8+1)
const number = n=>String(n).padStart(2,'0')
const shuffle = list => {
  const arr = [...list]
  for(let i=arr.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1))
    ;[arr[i],arr[j]]=[arr[j],arr[i]]
  }
  return arr
}
let lessons, all, page=0, queue, total, feedback, review=false, choices, boardPage=0
const player = $('#pronunciation')
const audioStatus = $('#audio-status')
const downloadButton = $('[data-download-audio]')
const pendingAudio = new Set()
let downloading = false
const audioURL = c => `audio/${c.id}.mp3`
const replayButton = () => `<button class="speaker" data-speak type="button" aria-label="Play Armenian pronunciation" ${state.muted?'disabled':''}>🔊</button>`

function playAudio(c){
  if(state.muted) return
  const url=audioURL(c)
  if(!downloading) audioStatus.textContent=''
  if(player.getAttribute('src')===url) player.currentTime=0
  else player.src=url
  // Keep play() on the answer or replay gesture for Safari.
  player.play().catch(error=>{
    if(error.name!=='AbortError' && !state.muted && !downloading && player.getAttribute('src')===url){
      audioStatus.textContent='Pronunciation unavailable. Try again when online.'
    }
  })
  if(navigator.serviceWorker && !navigator.serviceWorker.controller) pendingAudio.add(url)
}

function updateMute(){
  $('[data-mute]').setAttribute('aria-pressed',state.muted)
  const replay=$('[data-speak]')
  if(replay) replay.disabled=state.muted
}

async function cacheClip(url){
  const response=await fetch(url,{headers:{'X-Rochade-Download':'1'}})
  if(!response.ok) throw new Error('Audio download failed')
  await response.arrayBuffer()
}

async function downloadAudio(){
  if(downloading || !navigator.serviceWorker?.controller) return
  if(!navigator.onLine){
    audioStatus.textContent='Connect to the internet to download audio.'
    return
  }
  downloading=downloadButton.disabled=true
  let next=0, completed=0, failed=0
  audioStatus.textContent='Downloading pronunciation audio …'
  async function downloadClips(){
    while(next<all.length){
      const card=all[next++]
      try { await cacheClip(audioURL(card)); completed++ } catch { failed++ }
      if((completed+failed)%25===0) audioStatus.textContent=`Downloaded ${completed} / ${all.length} pronunciations …`
    }
  }
  await Promise.all(Array.from({length:6},downloadClips))
  audioStatus.textContent=failed?`${completed} / ${all.length} pronunciations available offline. Try again to finish.`:'All pronunciations are available offline.'
  downloading=downloadButton.disabled=false
}
const lesson = ()=>lessons[state.lesson]
function start(isReview=false){
  page=0
  review=isReview
  feedback=null
  choices=null
  const cards = review?all.filter(due):lesson().cards
  const priority=c=> due(c)?0:!record(c)?1:2
  queue=[...cards].sort((a,b)=>priority(a)-priority(b)||(record(a)?.due||0)-(record(b)?.due||0))
  if(review) queue=queue.slice(0,20)
  total=queue.length
  render()
}
function heading(){
  $('nav').innerHTML=buttons(['Training','Lessons','Progress'],page,'page')
  const r=rank(), next=thresholds[r+1]
  $('#hero').innerHTML=`<div class="level">${pieces[r]} &nbsp; LEVEL ${r+1} &nbsp; · &nbsp; ${ranks[r]}</div>
  <h1>Բարև, Johannes!</h1>
  <div class="xp"><strong>★ ${state.xp} XP</strong><span>${next?next-state.xp+' XP to level '+(r+2):'Highest rank'}</span></div>
  ${meter(state.xp-thresholds[r],next?next-thresholds[r]:1)}`
  $('#notice').textContent=storageError?'Local storage is unavailable. Progress only lasts for this session.':''
}
function board(){
  const start=64*boardPage
  const fields=lessons.slice(start,start+64)
  return `<aside class="panel"><div class="row"><h2>Your chessboard</h2><b class="badge">${fields.filter(conquered).length} / ${fields.length}</b></div>
    ${lessons.length>64?`<div class="tabs">${buttons(Array.from({length:Math.ceil(lessons.length/64)},(_,i)=>'Board '+(i+1)),boardPage,'board')}</div>`:''}
    <div class="board">${fields.map((l,j)=>{
      const i=start+j, active=i===state.lesson && !review
      const title=escapeHTML(`${square(i)} · ${l.title} · ${known(l)} of ${l.cards.length}`)
      return `<button data-lesson="${i}" aria-label="${title}" title="${title}" class="${active?'active':conquered(l)?'won':known(l)?'begun':''}">${active?pieces[rank()]:conquered(l)?'✓':i+1}</button>`
    }).join('')}</div>
    <div class="legend"><span>${pieces[rank()]} Current</span><span>✓ Conquered</span></div>
    <button class="link wide" data-page="1">See all lessons →</button></aside>`
}
function face(c,hy){
  return hy?`<span lang="hy">${escapeHTML(c.hy)}</span><small>${(c.approx?'≈ ':'')+escapeHTML(c.lat)}</small>`:escapeHTML(c.en)
}
// Normalized meaning, used to keep synonyms out of the same set of choices.
const sense = c => normalize(c.en)
function answers(c){
  if(state.mode===2) return feedback?.reveal?
    `<div class="solution answer-line"><div>${face(c,state.reverse)}</div>${replayButton()}</div><div class="options"><button data-grade="0">Again</button><button class="primary" data-grade="1">Got it ✓</button></div>`:
    '<button class="primary wide" data-reveal>Show answer</button>'
  if(state.mode===1) return `<form><input aria-label="Answer" lang="${state.reverse?'hy':'en'}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="${state.reverse?'Armenian or transliteration':'English meaning'}" required><button class="primary">Check</button></form><button class="link wide" data-grade="0">I don’t know</button>`
  if(!choices){
    const pool=lesson().cards.includes(c)?lesson().cards:all
    const seen=new Set([sense(c)]), picked=[]
    for(const x of [...shuffle(pool),...shuffle(all)]){
      if(picked.length===3) break
      if(x===c || x.hy===c.hy || seen.has(sense(x)) || normalize(x.lat)===normalize(c.lat)) continue
      seen.add(sense(x))
      picked.push(x)
    }
    choices=shuffle([c,...picked])
  }
  return `<div class="options">${choices.map((x,i)=>`<button data-option="${i}"><b>${i+1}</b><span>${face(x,state.reverse)}</span></button>`).join('')}</div>`
}
function training(){
  const c=queue[0], l=lesson()
  if(!c) return `<section class="panel finish"><div class="trophy">♛</div><h2>${review?'Review complete!':'Square '+square(state.lesson)+' conquered!'}</h2><p>${total} cards done · ${state.xp} XP in total</p>
  <button class="primary" data-lesson="${review?state.lesson:(state.lesson+1)%lessons.length}">${review?'Back to training':'Next lesson →'}</button>${!review?' <button data-repeat>Play again</button>':all.some(due)?' <button data-repeat>Review more</button>':''}</section>`
  const graded=feedback && !feedback.reveal
  return `<section class="panel train">
    <div class="row"><button class="eyebrow" data-page="1">${review?'Review':'Lesson '+number(state.lesson+1)+' · '+escapeHTML(l.source)} ⌄</button><span class="streak" title="Correct answers in a row">🔥 Streak · ${state.streak}</span></div>
    <div class="row title"><h2>${review?'Your move again':escapeHTML(l.title)}</h2><span>${Math.min(total-queue.length+1,total)} / ${total}</span></div>
    ${meter(total-queue.length,total)}
    <div class="settings"><div class="tabs">${buttons(modes,state.mode,'mode')}</div>
    <button class="direction" data-flip title="Switch direction">${state.reverse?'English → Armenian':'Armenian → English'} ⇄</button></div>
    <div class="prompt">${c.image && /^images\/[\w.-]+$/.test(c.image)?`<img alt="" src="${c.image}">`:''}
    <div>${face(c,!state.reverse)}</div></div>
    ${graded?`<div class="result ${feedback.ok?'right':'wrong'}" role="status"><div><strong>${feedback.ok?'✓ Correct! +'+feedback.points+' XP':'Not quite – practise it again'}</strong>
    <div class="answer-line"><div>${face(c,state.reverse)}</div>${replayButton()}</div></div><button class="primary" data-next>Next →</button></div>`:answers(c)}
    </section>`
}
function picker(){
  return `<section class="panel"><div class="row"><h2>All lessons</h2><span>${all.length.toLocaleString("en")} cards</span></div>
  ${lessons.map((l,i)=>`${lessons[i-1]?.source!==l.source?'<h3>'+escapeHTML(l.source)+'</h3>':''}
    <button class="list" data-lesson="${i}"><b>${number(i+1)}</b><span>${escapeHTML(l.title)}</span><small>${conquered(l)?'✓ ':''}${known(l)} / ${l.cards.length}</small></button>`).join('')}</section>`
}
function progress(){
  return `<section class="panel"><h2>Your progress</h2>
  <p>${lessons.reduce((n,l)=>n+known(l),0)} of ${all.length.toLocaleString("en")} cards known · Best streak ${state.best}</p>
  <h3>Your road to grandmaster</h3>
  ${ranks.map((r,i)=>`<div class="list ${rank()===i?'current':''}"><b>${pieces[i]}</b><span>${r}</span><small>${thresholds[i]} XP ${rank()>=i?'✓':''}</small></div>`).join('')}
  <p>Every correct answer earns 10 XP; from three in a row you get 5 extra. Conquer a square by answering all its cards correctly.</p>
  <p>Mistakes come back in the same round. A correct answer on a due or new card moves it up: it comes back after 1, 3, 7, 14, 30 and then 60 days. Practising a card before it is due keeps its schedule.</p>
  <p>Jaquelin’s lessons also contain additions. In the core vocabulary the transliteration is approximated automatically (≈). Your progress stays in this browser.</p></section>`
}
function render(){
  heading()
  const n=all.filter(due).length
  $('#content').innerHTML=[training,picker,progress][page]()+`<div class="side">${board()}
    <button class="panel due" data-review ${n?'':'disabled'}><span>↻ &nbsp; Review</span><b>${n} due</b></button></div>`
  if(page===0 && state.mode===1 && !feedback) $('input')?.focus({preventScroll:true})
}
function grade(ok){
  if(feedback && !feedback.reveal) return
  const c=queue[0], old=rank(), prev=record(c)
  if(ok) playAudio(c)
  // Only a new or due card moves up a box; extra practice keeps its schedule.
  const box=!ok?0:!prev||prev.due<=Date.now()?Math.min((prev?.box||0)+1,6):prev.box
  state.records[c.hy]={box,due:ok&&prev&&box===prev.box&&prev.due>Date.now()?prev.due:Date.now()+intervals[box]*day}
  state.streak=ok?state.streak+1:0
  state.best=Math.max(state.best,state.streak)
  const points=ok?(state.streak>=3?15:10):0
  state.xp+=points
  feedback={ok,points}
  save()
  render()
  if(rank()>old){
    $('dialog').innerHTML=`<div class="trophy">✦ ${pieces[rank()]} ✦</div>Level ${rank()+1} reached!<h2>${ranks[rank()]}</h2><button class="primary" data-close>Keep playing</button>`
    $('dialog').showModal()
  }
}
function next(){
  const card=queue.shift()
  if(!feedback.ok) queue.splice(2,0,card)
  feedback=choices=null
  render()
}
const contractions = s => s.toLowerCase().replace(/[’`]/g,"'")
  .replace(/\bcan't\b/g,'cannot').replace(/\bwon't\b/g,'will not').replace(/n't\b/g,' not')
  .replace(/\bi'm\b/g,'i am').replace(/'re\b/g,' are').replace(/'s\b/g,' is').replace(/'ve\b/g,' have').replace(/'ll\b/g,' will')
function normalize(s){
  return s.toLowerCase().replace(/\([^)]*\)/g,'').replace(/[^\p{L}]/gu,'')
}
// English answers: ignore contractions, a leading "to", articles and anything in brackets.
const bare = s => s.replace(/\([^)]*\)/g,'').trim().replace(/^(to|a|an|the)\s+/i,'')
const english = s => [normalize(bare(s)),normalize(bare(contractions(s))),normalize(bare(contractions(s).replace(/[()]/g,'')))]
function accepts(c,value){
  if(!normalize(value)) return false
  if(!state.reverse){
    const entered=english(value)
    return [c.en,...c.en.split('/')].some(s=>english(s).some(x=>entered.includes(x)))
  }
  const simple=s=>normalize(s).replaceAll('oo','u').replaceAll('ee','i').replaceAll('aa','a').replaceAll('zh','j').replaceAll('q','k')
  return normalize(value)===normalize(c.hy)||[c.lat,...(c.aliases||[])].some(s=>simple(s)===simple(value))
}
document.addEventListener('submit',e=>{
  e.preventDefault()
  grade(accepts(queue[0],$('input').value))
})
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled) return
  const d=b.dataset
  if('page' in d){page=+d.page;render();window.scrollTo(0,0)}
  if('board' in d){boardPage=+d.board;render()}
  if('lesson' in d){
    state.lesson=+d.lesson
    boardPage=Math.floor(state.lesson/64)
    save();start();window.scrollTo(0,0)
  }
  if('review' in d){start(true);window.scrollTo(0,0)}
  if('repeat' in d)start(review)
  if('mode' in d||'flip' in d){
    if('mode' in d)state.mode=+d.mode
    else state.reverse=!state.reverse
    save()
    if(feedback && !feedback.reveal)next()
    else{feedback=choices=null;render()}
  }
  if('grade' in d)grade(Boolean(+d.grade))
  if('option' in d)grade(choices[d.option]===queue[0])
  if('reveal' in d){feedback={reveal:true};render()}
  if('next' in d)next()
  if('close' in d)$('dialog').close()
  if('speak' in d)playAudio(queue[0])
  if('mute' in d){
    state.muted=!state.muted
    if(state.muted) player.pause()
    save()
    updateMute()
  }
  if('downloadAudio' in d)downloadAudio()
})
document.addEventListener('keydown',e=>{
  if(page||e.repeat||e.target.matches('input')||$('dialog').open||e.metaKey||e.ctrlKey)return
  if(e.target.matches('button')&&(e.key==='Enter'||e.key===' '))return
  if(/^[1-4]$/.test(e.key))$(`[data-option="${e.key-1}"]`)?.click()
  if(e.key==='Enter')$('[data-next],[data-reveal]')?.click()
})
function serviceWorker(){
  if(!('serviceWorker' in navigator)){
    audioStatus.textContent='Offline audio storage is unavailable in this browser.'
    return
  }
  // Reload once when an updated worker takes over, so the installed app shows the new version.
  const hadController=Boolean(navigator.serviceWorker.controller)
  let reloading=false
  downloadButton.disabled=!hadController
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(hadController && !reloading){
      reloading=true
      location.reload()
    }
    if(navigator.serviceWorker.controller){
      downloadButton.disabled=downloading
      for(const url of pendingAudio) cacheClip(url).catch(()=>{})
      pendingAudio.clear()
    }
  })
  navigator.serviceWorker.register('sw.js').then(reg=>{
    document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') reg.update().catch(()=>{}) })
  }).catch(()=>$('#notice').textContent='Offline storage is not available.')
}
try{
  lessons=await (await fetch('vocab.json')).json()
  all=lessons.flatMap(l=>l.cards)
  if(!lesson())state.lesson=0
  boardPage=Math.floor(state.lesson/64)
  $('#audio-tools').hidden=false
  updateMute()
  start()
  serviceWorker()
}catch(error){
  $('#content').textContent='Lessons could not be loaded. Check your connection and reload.'
  console.error(error)
}
