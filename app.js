'use strict';
const $ = id=>document.getElementById(id);
const el = (tag,text,cls)=>{
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  if(cls)node.className=cls;
  return node;
};
const storeKey='crossword-league-v1';
let game,board,state,selected,cursor,champId,options,muted=false,audio,toast;
const customArt = new Map();
try {
  const saved=JSON.parse(localStorage.getItem(storeKey));
  if(saved && realms[saved.game.champ]?.[saved.game.art]) {
    game=saved.game; muted=saved.muted;
  }
} catch {}
function save(){
  try { localStorage.setItem(storeKey,JSON.stringify({game,muted})); } catch {}
}
function sound(notes) {
  if(muted || !window.AudioContext)return;
  audio ||= new AudioContext();
  if(audio.state==='suspended') audio.resume();
  notes.forEach((hz,i)=>{
    const t=audio.currentTime+.09*i,osc=audio.createOscillator(),gain=audio.createGain();
    osc.frequency.value=hz;
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(.038,t+.018);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.5);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);osc.stop(t+.51);
  });
}
function message(msg=''){
  clearTimeout(toast); $('message').textContent=msg;
  toast=setTimeout(()=>$('message').textContent='',3100);
}
function modal(title,...content) {
  $('modalTitle').textContent=title;
  $('body').replaceChildren(...content);
  $('modal').classList.toggle('zoomed',title==='Mystery Skin');
  $('modal').showModal();
}
function dismiss(){ $('modal').close(); }
$('closeBtn').onclick=dismiss;
$('modal').addEventListener('click',e=>{
  if(e.target!==$('modal'))return;
  const r=e.target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();
});
function showSound(){
  $('sound').querySelector('use').setAttribute('href',muted?'#mute':'#audio');
  $('sound').setAttribute('aria-label',muted?'Enable sounds':'Mute sounds');
}
$('sound').onclick=()=>{muted=!muted;showSound();save();sound([440,660]);};
$('helpBtn').onclick=()=>modal('How to play',
  el('p','Find the champion from the lore clues and identify their skin from the scene. You can guess at any time.'),
  el('p','Select a square and type. Tap a crossing again to switch direction. Arrow keys move through the grid. Enter moves to the next clue. Skip any locked letters as you type.'),
  el('p','Correct words lock in teal and uncover two tiles, starting at the edges. A red word needs a correction. The lightbulb fills one letter, up to three times per round.'),
  el('p','You have five guesses. A correct champion stays selected. Guess both names to win and keep your streak.'),
  el('small','Eight themed crosswords rotate without repeating until the deck is exhausted. Your progress is saved on this device. This independent fan game is not endorsed by Riot Games.'));
$('stats').onclick=()=>modal('Your record',el('p','Rounds won · '+game.wins),el('p','Current streak · '+game.streak),el('p','Best streak · '+game.best));
$('zoom').onclick=()=>modal('Mystery Skin',document.querySelector('#zoom .scene').cloneNode(true));
$('history').onclick=()=>modal('Your guesses',...game.guesses.map((g,i)=>el('div',(i+1)+'. '+g.skin+' — '+(g.right?(game.end==='won' && i===game.guesses.length-1?'Correct':'Champion correct'):'Wrong champion'),'row')));
$('give').onclick=()=>{
  const confirm=el('button','Reveal answer','primary');
  confirm.onclick=()=>{dismiss();finish(game,'gave');draw();};
  modal('Give up this round?',el('p','This will reveal the crossword and skin, and reset your streak.'),confirm);
};
$('advance').onclick=()=>{game=newRound(game);start();window.scrollTo(0,0);};
$('custom').onclick=()=>{
  const pick=el('button','Select images','primary');
  pick.onclick=()=>$('files').click();
  modal('Use your own artwork',
    el('p','Choose PNG, JPG or WebP images you have permission to use. Name each file after the full skin name, for example High Noon Lucian.jpg. Spaces and punctuation are ignored.'),
    el('p','Matching pictures replace the original scenes for this tab only. They stay on your device. Reloading removes them.'),
    el('small',customArt.size+' matching pictures loaded.'),pick);
};
$('files').onchange=()=>{
  const valid=new Set(Object.values(realms).flatMap(r=>Object.values(r)).map(keyOf));
  let added=0;
  for(const file of $('files').files){
    const key=keyOf(file.name.replace(/\.[^.]+$/,''));
    if(!valid.has(key)||!/^image\/(jpeg|png|webp)$/.test(file.type))continue;
    if(customArt.has(key))URL.revokeObjectURL(customArt.get(key));
    customArt.set(key,URL.createObjectURL(file));added++;
  }
  $('files').value='';dismiss();scene();message(added?added+' matching images loaded.':'No matching file names found.');
};
function scene(){
  const n=+game.art,art=document.querySelector('#zoom .art');
  const url=customArt.get(keyOf(realms[game.champ][n]));
  art.style.backgroundImage=url?'url("'+url+'")':'';
  art.style.backgroundSize=url?'cover':'';
  art.style.backgroundPosition=url?'center':(0.25+n%3*49.75)+'% '+(2.3+Math.floor(n/3)*47.7)+'%';
  const count=game.end?8:state.solved.size;
  const open=new Set(pieces.slice(0,count).flat());
  const cover=document.querySelector('#zoom .cover');
  if(!cover.childElementCount){
    for(let i=0;i<16;i++){
      const t=el('span','','veil');
      t.style.top=Math.floor(i/4)*25+'%';t.style.left=i%4*25+'%';cover.append(t);
    }
  }
  [...cover.children].forEach((t,i)=>t.classList.toggle('clear',open.has(i)));
  document.querySelector('#zoom .sigil').hidden=count>6;
  $('percent').textContent=Math.round(100*count/8)+'% revealed';
}
function start(){
  game ||= newRound();
  board=boardFor(game.champ);state=inspect(game,board);
  selected=board.words.find(w=>!state.solved.has(w.i))||board.words[0];
  cursor=nextFree(selected);
  const tiles=Object.entries(board.tiles);
  const cols=1+Math.max(...tiles.map(([,t])=>t.x)),rows=1+Math.max(...tiles.map(([,t])=>t.y));
  $('board').style.setProperty('--cols',cols);
  $('board').style.setProperty('--boardW',Math.min(468,Math.round(423*cols/rows))+'px');
  $('board').replaceChildren();
  for(const [key,t] of tiles){
    const node=t.node=el('button');
    node.style.gridArea=(t.y+1)+' / '+(t.x+1);
    node.tabIndex=-1;
    node.onclick=()=>{
      const words=t.ids.map(id=>board.words[id]);
      let w=words.includes(selected)?selected:words.find(v=>!state.solved.has(v.i))||words[0];
      if(key===cursor && words.length>1)w=words.find(v=>v!==w);
      select(w,key);
    };
    $('board').append(node);
  }
  document.querySelector('.ticks').replaceChildren(...board.words.map(()=>el('i')));
  document.querySelector('.cover').replaceChildren();
  $('roundNo').textContent='Round '+String(game.turn).padStart(2,'0');
  $('who').value='';$('who').disabled=false;choose('');
  if(game.guesses.some(g=>g.right))choose(game.champ);
  message();draw();
}
function nextFree(w){
  return w.cells.find(k=>!game.letters[k])||w.cells.find(k=>!state.locked.has(k))||w.cells[0];
}
function select(w,k=nextFree(w),focus=true){
  selected=w;cursor=k;
  if(focus&&!game.end)$('typing').focus({preventScroll:true});
  paint();
}
function cycle(step,focus=true){
  for(let offset=1;offset<=8;offset++){
    const w=board.words[(selected.i+step*offset+8)%8];
    if(!state.solved.has(w.i)||game.end||state.solved.size===8){
      select(w,nextFree(w),focus);return;
    }
  }
}
$('prev').onclick=()=>cycle(-1);
$('nextClue').onclick=()=>cycle(1);
$('all').onclick=()=>{
  const entries=board.words.map(w=>{
    const done=state.solved.has(w.i);
    const b=el('button',undefined,'row'+(done?' done':''));
    b.append(el('b',w.num+' '+w.dir+' · '+w.cells.length+(done?' ✓':'')),el('div',w.clue));
    if(game.end||done)b.append(el('small',w.answer));
    b.onclick=()=>{dismiss();select(w);};return b;
  });
  modal('All clues',...entries);
};
function paint(){
  for(const [key,t] of Object.entries(board.tiles)){
    const on=selected.cells.includes(key),locked=state.locked.has(key);
    const error=t.ids.some(id=>state.wrong.has(id));
    const char=game.end?t.letter:game.letters[key]||'';
    const n=t.node;
    n.replaceChildren(char);
    if(t.num)n.append(el('small',t.num));
    n.className='tile'+(on?' active':'')+(locked?' locked':game.end?' revealed':error?' error':'')+
      (cursor===key&&!game.end&&!locked?' cursor':'');
    n.setAttribute('aria-label','Row '+(t.y+1)+', column '+(t.x+1)+', '+(char||'blank')+(locked?', correct':''));
  }
  $('which').textContent=selected.num+' '+selected.dir;
  $('size').textContent=selected.answer.length+' letters'+(state.solved.has(selected.i)?' ✓':state.wrong.has(selected.i)&&!game.end?' · Try again':'');
  $('text').textContent=selected.clue;
  $('typing').setAttribute('aria-label',$('which').textContent+'. '+selected.clue);
  $('letter').disabled=!!game.end||game.hints.length>=3||state.solved.has(selected.i);
}
function draw(){
  state=inspect(game,board);
  paint();scene();save();
  $('count').textContent=state.solved.size+' / 8';
  document.querySelectorAll('.ticks i').forEach((e,i)=>e.classList.toggle('on',i<state.solved.size));
  $('hintLabel').textContent='Hint ('+(3-game.hints.length)+')';
  $('streak').textContent=game.streak;
  const remaining=tries-game.guesses.length;
  $('gems').replaceChildren(...Array.from({length:tries},(_,i)=>el('span','',i>=remaining?'spent':'')));
  $('attemptText').textContent=remaining+(remaining===1?' guess left':' guesses left');
  $('history').textContent='Guesses ('+game.guesses.length+')';
  $('history').disabled=!game.guesses.length;
  $('who').disabled=game.guesses.some(g=>g.right);
  $('activeGuess').hidden=!!game.end;$('result').hidden=!game.end;
  if(game.end){
    message();$('typing').blur();
    $('answer').textContent=realms[game.champ][game.art];
    $('outcome').textContent=game.end==='won'?'Correct!':game.end==='gave'?'Answer revealed':'Out of guesses';
    $('summary').textContent=state.solved.size+' words solved · '+game.guesses.length+' of 5 guesses used';
  }
}
function writeLetter(char,hint=false){
  if(game.end||state.solved.has(selected.i))return;
  const cells=selected.cells.filter(k=>!state.locked.has(k));
  if(!cells.includes(cursor))cursor=nextFree(selected);
  const idx=cells.indexOf(cursor);
  if(hint){
    if(game.hints.length>=3)return;
    if(game.letters[cursor]===board.tiles[cursor].letter)cursor=cells.find(k=>game.letters[k]!==board.tiles[k].letter);
    game.hints.push(cursor);char=board.tiles[cursor].letter;
  }
  game.letters[cursor]=char;
  const solved=state.solved.size;
  state=inspect(game,board);
  if(state.solved.size>solved)sound([523,659,784]);
  if(state.solved.has(selected.i)){
    if(state.solved.size===8){$('typing').blur();message('All words solved. Make your guess!');}
    else cycle(1,false);
  } else {
    const after=cells.slice(idx+1).concat(cells.slice(0,idx+1)).filter(k=>!state.locked.has(k));
    cursor=after.find(k=>!game.letters[k])||after[0]||cursor;
  }
  draw();
}
function erase(){
  if(game.end)return;
  const before=selected.cells.slice(0,selected.cells.indexOf(cursor)).reverse().find(k=>!state.locked.has(k));
  if(!game.letters[cursor]||state.locked.has(cursor))cursor=before||cursor;
  if(!state.locked.has(cursor))delete game.letters[cursor];
  draw();
}
$('letter').onclick=()=>writeLetter('',true);
function keyboard(e){
  if(game.end||$('modal').open||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.target!==$('typing') && e.target!==document.body && !e.target.closest('.tile'))return;
  if(e.key==='Tab')return;
  if(e.key==='Backspace'||e.key==='Delete')erase();
  else if(e.key==='Enter')cycle(e.shiftKey?-1:1);
  else if(e.key==='Escape')$('typing').blur();
  else if(e.key.startsWith('Arrow')){
    const d={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    const t=board.tiles[cursor],dir=d[0]?'Across':'Down';
    const other=t.ids.map(i=>board.words[i]).find(w=>w.dir===dir);
    if(other && selected!==other)select(other,cursor);
    else {
      const k=(t.x+d[0])+','+(t.y+d[1]),next=board.tiles[k];
      if(next)select(board.words[next.ids.find(i=>board.words[i].dir===dir)??next.ids[0]],k);
    }
  } else if(/^[a-z]$/i.test(e.key))writeLetter(e.key.toUpperCase());
  else return;
  e.preventDefault();
}
document.addEventListener('keydown',keyboard);
$('typing').onbeforeinput=e=>{if(e.inputType==='deleteContentBackward'){e.preventDefault();erase();}};
$('typing').oninput=e=>{
  const chars=e.target.value.toUpperCase().replace(/[^A-Z]/g,'');e.target.value='';
  const word=selected;
  for(const c of chars){writeLetter(c);if(word!==selected)break;}
};
function identify(value){
  const key=keyOf(value);
  return Object.keys(names).find(id=>keyOf(names[id])===key)||'';
}
function choose(id){
  champId=id;options=localSkins(id);
  $('skin').value='';$('skin').disabled=!id;
  if(!id)return;
  $('who').value=names[id];
  loadSkins(id).then(skins=>{
    if(champId!==id)return;
    options=skins;
    if(document.activeElement===$('skin'))skinPicker.open();
  });
}
function picker(input,items,pick){
  const list=$(input.id+'List');
  let rows=[],active=-1;
  function hide(){
    list.hidden=true;input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');active=-1;
  }
  function open(){
    const q=keyOf(input.value);
    rows=items().filter(v=>keyOf(v).includes(q)).sort((a,b)=>
      Number(keyOf(b).startsWith(q))-Number(keyOf(a).startsWith(q))||a.localeCompare(b));
    if(!rows.length){hide();return;}
    active=-1;
    list.replaceChildren(...rows.map((value,i)=>{
      const row=el('div',value);
      row.setAttribute('role','option');row.id=list.id+i;
      row.onmousedown=e=>e.preventDefault();
      row.onclick=()=>{hide();pick(value);};
      return row;
    }));
    list.hidden=false;list.scrollTop=0;input.setAttribute('aria-expanded','true');
    input.removeAttribute('aria-activedescendant');
  }
  input.onfocus=open;input.onclick=open;
  input.oninput=()=>{
    if(input===$('who'))choose(identify(input.value));
    open();
  };
  input.onblur=hide;
  input.onkeydown=e=>{
    if(e.key==='Escape'){hide();return;}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      if(list.hidden)open();
      if(!rows.length)return;
      const step=e.key==='ArrowUp'?-1:1;
      active=active<0?(step>0?0:rows.length-1):(active+step+rows.length)%rows.length;
      [...list.children].forEach((n,i)=>n.setAttribute('aria-selected',String(i===active)));
      const option=list.children[active];option.scrollIntoView({block:'nearest'});
      input.setAttribute('aria-activedescendant',option.id);
    }
    if(e.key==='Enter'&&!list.hidden){
      e.preventDefault();const v=rows[active<0?0:active];hide();pick(v);
    }
  };
  return {open,hide};
}
picker($('who'),()=>Object.values(names),value=>{
  choose(identify(value));$('skin').focus({preventScroll:true});
});
const skinPicker=picker($('skin'),()=>options,value=>{
  $('skin').value=value;$('skin').blur();
});
$('guess').onsubmit=e=>{
  e.preventDefault();
  if(game.end)return;
  if(!champId){message('Choose a champion from the list.');$('who').focus();return;}
  const raw=$('skin').value.trim(),key=keyOf(raw);
  const match=options.find(v=>keyOf(v)===key||keyOf(v)===key+keyOf(names[champId]));
  if(!key||(!match&&options.length)){
    message('Choose a skin from the list.');$('skin').focus();return;
  }
  const status=guess(game,champId,match||raw);
  if(status==='repeat'){message('Already tried. Choose another skin.');return;}
  if(status==='miss'){
    message('Different champion. Try another.');$('who').value='';choose('');
  } else if(status==='champion'){
    message('Champion correct! Try another skin.');$('skin').value='';
  }
  sound(status==='won'?[392,523,659,784,1047]:status==='champion'?[440,554]:[294,220]);
  draw();
};
showSound();loadCatalog();start();
