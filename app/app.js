const $ = s => document.querySelector(s)
const escapeHTML = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const buttons = (items,selected,action) => items.map((item,i) =>
  `<button data-${action}="${i}" aria-pressed="${selected===i}">${item}</button>`).join('')
const meter = (value,total) => `<div class="meter"><div style="width:${100*value/total}%"></div></div>`
const ranks = ['Bauer mit Biss','Wilder Springer','Flotter Läufer','Turm von Jerewan','Dame mit Plan','König vom Ararat','Meister der Züge','Großmeister']
const thresholds = [0,50,200,600,1500,3200,6500,11000]
const pieces = '♟♞♝♜♛♚♚♚'
const modes = ['Auswahl','Eingabe','Karteikarten']
const key = 'rochade-v1'
const state = {xp:0, streak:0, best:0, records:{}, lesson:0, mode:0, reverse:false}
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
let lessons, all, page=0, queue, total, feedback, review=false, choices, boardPage=0, voice
const lesson = ()=>lessons[state.lesson]
const target = c=>state.reverse?c.hy:c.de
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
  $('nav').innerHTML=buttons(['Training','Lektionen','Fortschritt'],page,'page')
  const r=rank(), next=thresholds[r+1]
  $('#hero').innerHTML=`<div class="level">♟ &nbsp; LEVEL ${r+1} &nbsp; · &nbsp; ${ranks[r]}</div>
  <h1>Բարև, Johannes!</h1>
  <div class="xp"><strong>★ ${state.xp} XP</strong><span>${next?next-state.xp+' XP bis Level '+(r+2):'Höchster Rang'}</span></div>
  ${meter(state.xp-thresholds[r],next?next-thresholds[r]:1)}`.replace('♟',pieces[r])
  $('#notice').textContent=storageError?'Lokaler Speicher nicht verfügbar. Fortschritt gilt nur für diese Sitzung.':''
}
function board(){
  const start=64*boardPage
  const fields=lessons.slice(start,start+64)
  return `<aside class="panel"><div class="row"><h2>Dein Schachbrett</h2><b class="badge">${fields.filter(conquered).length} / ${fields.length}</b></div>
    ${lessons.length>64?`<div class="tabs">${buttons(Array.from({length:Math.ceil(lessons.length/64)},(_,i)=>'Brett '+(i+1)),boardPage,'board')}</div>`:''}
    <div class="board">${fields.map((l,j)=>{
      const i=start+j, active=i===state.lesson && !review
      const title=escapeHTML(`${square(i)} · ${l.title} · ${known(l)} von ${l.cards.length}`)
      return `<button data-lesson="${i}" aria-label="${title}" title="${title}" class="${active?'active':conquered(l)?'won':known(l)?'begun':''}">${active?pieces[rank()]:conquered(l)?'✓':i+1}</button>`
    }).join('')}</div>
    <div class="legend"><span>♟ Aktuell</span><span>✓ Erobert</span></div>
    <button class="link wide" data-page="1">Alle Lektionen ansehen →</button></aside>`
}
function face(c,hy){
  return hy?`<span lang="hy">${escapeHTML(c.hy)}</span><small>${(c.approx?'≈ ':'')+escapeHTML(c.lat)}</small>`:escapeHTML(c.de)
}
function answers(c){
  if(state.mode===2) return feedback?.reveal?
    `<div class="solution">${face(c,state.reverse)}</div><div class="options"><button data-grade="0">Nochmal</button><button class="primary" data-grade="1">Gewusst ✓</button></div>`:
    '<button class="primary wide" data-reveal>Antwort zeigen</button>'
  if(state.mode===1) return `<form><input aria-label="Antwort" autocomplete="off" autocapitalize="off" placeholder="${state.reverse?'Armenisch oder Umschrift':'Deutsche Übersetzung'}" required><button class="primary">Prüfen</button></form><button class="link wide" data-grade="0">Ich weiß es nicht</button>`
  if(!choices){
    const pool=lesson().cards.includes(c)?lesson().cards:all
    const unique=new Map()
    for(const x of [...shuffle(pool),...shuffle(all)]){
      if(normalize(x.de)!==normalize(c.de) && x.lat!==c.lat) unique.set(target(x),x)
      if(unique.size===3) break
    }
    choices=shuffle([c,...unique.values()])
  }
  return `<div class="options">${choices.map((x,i)=>`<button data-option="${i}"><b>${i+1}</b><span>${face(x,state.reverse)}</span></button>`).join('')}</div>`
}
function training(){
  const c=queue[0], l=lesson()
  if(!c) return `<section class="panel finish"><div class="trophy">♛</div><h2>${review?'Wiederholung geschafft!':'Feld '+square(state.lesson)+' erobert!'}</h2><p>${total} Karten geschafft · ${state.xp} XP insgesamt</p>
  <button class="primary" data-lesson="${review?state.lesson:(state.lesson+1)%lessons.length}">${review?'Zum Training':'Nächste Lektion →'}</button> <button data-repeat>Nochmal spielen</button></section>`
  const graded=feedback && !feedback.reveal
  return `<section class="panel train">
    <div class="row"><button class="eyebrow" data-page="1">${review?'Wiederholung':'Lektion '+number(state.lesson+1)+' · '+escapeHTML(l.source)} ⌄</button><span class="streak" title="Richtige Antworten in Folge">🔥 Serie · ${state.streak}</span></div>
    <div class="row title"><h2>${review?'Wieder am Zug':escapeHTML(l.title)}</h2><span>${total-queue.length+1} / ${total}</span></div>
    ${meter(total-queue.length,total)}
    <div class="settings"><div class="tabs">${buttons(modes,state.mode,'mode')}</div>
    <button class="direction" data-flip title="Richtung wechseln">${state.reverse?'Deutsch ⇄ Armenisch':'Armenisch ⇄ Deutsch'}</button></div>
    <div class="prompt">${c.image && /^images\/[\w.-]+$/.test(c.image)?`<img alt="" src="${c.image}">`:''}
    <div>${face(c,!state.reverse)}${voice&&!state.reverse?' <button data-speak aria-label="Anhören">🔊</button>':''}</div></div>
    ${graded?`<div class="result ${feedback.ok?'right':'wrong'}" role="status"><div><strong>${feedback.ok?'✓ Richtig! +'+feedback.points+' XP':'Noch einmal üben'}</strong>
    <div>${face(c,state.reverse)}</div></div><button class="primary" data-next>Weiter →</button></div>`:answers(c)}
    </section>`
}
function picker(){
  return `<section class="panel"><div class="row"><h2>Alle Lektionen</h2><span>${all.length} Karten</span></div>
  ${lessons.map((l,i)=>`${lessons[i-1]?.source!==l.source?'<h3>'+escapeHTML(l.source)+'</h3>':''}
    <button class="list" data-lesson="${i}"><b>${number(i+1)}</b><span>${escapeHTML(l.title)}</span><small>${conquered(l)?'✓ ':''}${known(l)} / ${l.cards.length}</small></button>`).join('')}</section>`
}
function progress(){
  return `<section class="panel"><h2>Dein Fortschritt</h2>
  <p>${lessons.reduce((n,l)=>n+known(l),0)} von ${all.length} Karten gewusst · Beste Serie ${state.best}</p>
  <h3>Dein Weg zum Großmeister</h3>
  ${ranks.map((r,i)=>`<div class="list ${rank()===i?'current':''}"><b>${pieces[i]}</b><span>${r}</span><small>${thresholds[i]} XP ${rank()>=i?'✓':''}</small></div>`).join('')}
  <p>Jeder Treffer bringt 10 XP, ab drei in Folge gibt es 5 extra. Erobere ein Feld, indem du alle Karten richtig beantwortest.</p>
  <p>Fehler kommen in derselben Runde zurück. Richtige Karten werden nach 1, 3, 7, 14, 30 und dann 60 Tagen wieder fällig.</p>
  <p>Jaquelins Lektionen enthalten auch Ergänzungen. Im Grundwortschatz ist die Umschrift automatisch angenähert. Dein Spielstand bleibt in diesem Browser.</p></section>`
}
function render(){
  heading()
  const n=all.filter(due).length
  $('#content').innerHTML=[training,picker,progress][page]()+`<div class="side">${board()}
    <button class="panel due" data-review ${n?'':'disabled'}><span>↻ &nbsp; Wiederholen</span><b>${n} fällig</b></button></div>`
  if(page===0 && state.mode===1 && !feedback) $('input')?.focus({preventScroll:true})
}
function grade(ok){
  if(feedback && !feedback.reveal) return
  const c=queue[0], old=rank()
  const box=ok?Math.min((record(c)?.box||0)+1,6):0
  state.records[c.hy]={box,due:Date.now()+[0,1,3,7,14,30,60][box]*86400000}
  state.streak=ok?state.streak+1:0
  state.best=Math.max(state.best,state.streak)
  const points=ok?(state.streak>=3?15:10):0
  state.xp+=points
  feedback={ok,points}
  save()
  render()
  if(rank()>old){
    $('dialog').innerHTML=`<div class="trophy">✦ ${pieces[rank()]} ✦</div>Level ${rank()+1} erreicht!<h2>${ranks[rank()]}</h2><button class="primary" data-close>Weiterspielen</button>`
    $('dialog').showModal()
  }
}
function next(){
  const card=queue.shift()
  if(!feedback.ok) queue.splice(2,0,card)
  feedback=choices=null
  render()
}
function normalize(s){
  return s.toLowerCase().replace(/\([^)]*\)/g,'').replace(/[^\p{L}]/gu,'')
}
function accepts(c,value){
  const entered=normalize(value)
  if(!entered) return false
  if(!state.reverse) return c.de.split('/').some(s=>normalize(s)===entered)||normalize(c.de)===entered
  const simple=s=>normalize(s).replaceAll('oo','u').replaceAll('ee','i').replaceAll('aa','a')
  return entered===normalize(c.hy)||[c.lat,...(c.aliases||[])].some(s=>simple(s)===simple(value))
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
  if('repeat' in d)start()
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
  if('speak' in d && voice){
    const u=new SpeechSynthesisUtterance(queue[0].hy)
    u.voice=voice
    u.lang=voice.lang
    speechSynthesis.speak(u)
  }
})
document.addEventListener('keydown',e=>{
  if(page||e.repeat||e.target.matches('input,button')||$('dialog').open||e.metaKey||e.ctrlKey)return
  if(/^[1-4]$/.test(e.key))$(`[data-option="${e.key-1}"]`)?.click()
  if(e.key==='Enter')$('[data-next],[data-reveal]')?.click()
})
try{
  lessons=await (await fetch('vocab.json')).json()
  all=lessons.flatMap(l=>l.cards)
  if(!lesson())state.lesson=0
  boardPage=Math.floor(state.lesson/64)
  if('speechSynthesis' in window){
    const findVoice=()=>speechSynthesis.getVoices().find(v=>v.localService&&/^hy(-|$)/i.test(v.lang))
    voice=findVoice()
    speechSynthesis.onvoiceschanged=()=>{
      voice=findVoice()
      if(!$('input'))render()
    }
  }
  start()
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>$('#notice').textContent='Offline-Speicherung nicht verfügbar.')
}catch(error){
  $('#content').textContent='Lektionen konnten nicht geladen werden.'
  console.error(error)
}
