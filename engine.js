// Puzzle logic is independent of the DOM and the network.
const realms = {
  Ahri:    {1:'Spirit Blossom Ahri', 3:'Star Guardian Ahri'},
  Lucian:  {2:'High Noon Lucian', 4:'PROJECT: Lucian'},
  Lux:     {3:'Star Guardian Lux', 7:'Dark Cosmic Lux'},
  Vayne:   {4:'PROJECT: Vayne', 1:'Spirit Blossom Vayne'},
  Ashe:    {5:'Queen Ashe', 2:'High Noon Ashe', 4:'PROJECT: Ashe', 1:'Spirit Blossom Ashe'},
  Taliyah: {6:'Pool Party Taliyah', 3:'Star Guardian Taliyah'},
  Thresh:  {7:'Dark Star Thresh', 1:'Spirit Blossom Thresh', 2:'High Noon Thresh'},
  Braum:   {8:'Santa Braum', 6:'Pool Party Braum'}
};
const keyOf = name => name.toLowerCase().replace(/[^a-z0-9]/g,'');
// Match files supplied by the player using the Data Dragon 16.24.1 skin
// number, which is independent of the position in the skin list.
const fileAliases = {
  Ahri_27: realms.Ahri[1],
  Ahri_14: realms.Ahri[3],
  Lucian_8: realms.Lucian[2],
  Lucian_6: realms.Lucian[4],
  Lux_6: realms.Lux[3],
  Lux_17: realms.Lux[7],
  Vayne_14: realms.Vayne[1],
  Vayne_11: realms.Vayne[4],
  Ashe_76: realms.Ashe[1],
  Ashe_17: realms.Ashe[2],
  Ashe_8: realms.Ashe[4],
  Ashe_4: realms.Ashe[5],
  Taliyah_11: realms.Taliyah[3],
  Taliyah_3: realms.Taliyah[6],
  Thresh_17: realms.Thresh[1],
  Thresh_6: realms.Thresh[2],
  Thresh_5: realms.Thresh[7],
  Braum_33: realms.Braum[6],
  Braum_10: realms.Braum[8]
};
const artworkKeys = new Map();
for(const [alias,name] of Object.entries(fileAliases)){
  artworkKeys.set(keyOf(alias),keyOf(name));
  artworkKeys.set(keyOf(name),keyOf(name));
}
function artworkKey(filename){
  return artworkKeys.get(keyOf(filename.replace(/\.[^.]+$/,'')));
}

// Keep the same fraction of the width and height covered. Squaring that
// fraction gives the remaining area, so each answer reveals an equal share.
function revealProgress(solved,total,finished=false){
  const fraction=finished?1:solved/total;
  const scale=Math.sqrt(1-fraction);
  return {inset:50*(1-scale),scale,percent:Math.round(100*fraction)};
}
const tries = 5;
function shuffle(arr) {
  const copy = [...arr];
  for (let i=copy.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
function newRound(previous) {
  const turn = (previous?.turn || 0) + 1;
  let deck = previous?.deck.slice() || [];
  if (!deck.length) {
    deck = shuffle(Object.keys(realms));
    if (deck.at(-1) === previous?.champ) deck.reverse();
  }
  const champ = deck.pop();
  const last = {...previous?.last};
  const options = Object.keys(realms[champ]).filter(k=>k!==last[champ]);
  const art = shuffle(options)[0];
  last[champ]=art;
  return {turn, deck, champ, art, last, letters:{}, hints:[], guesses:[], end:'', streak:previous?.streak || 0,
    wins:previous?.wins || 0, best:previous?.best || 0};
}
function boardFor(champ) {
  const tiles = {}, numbers = new Map();
  const words = puzzles[champ].map(([x,y,dir,answer,clue],i)=>{
    const origin = x+','+y;
    if(!numbers.has(origin)) numbers.set(origin,numbers.size+1);
    const cells = [...answer].map((letter,j)=>{
      const cx = x + (dir==='Across'?j:0), cy = y + (dir==='Down'?j:0);
      const key = cx+','+cy;
      const tile = tiles[key] ||= {x:cx,y:cy,letter,ids:[]};
      if (letter!==tile.letter) throw Error('Bad crossing in '+champ);
      tile.ids.push(i);
      if (!j) tile.num = numbers.get(origin);
      return key;
    });
    return {num:numbers.get(origin),i,dir,answer,clue,cells};
  });
  return {tiles,words};
}
function inspect(game,board) {
  const locked = new Set(game.hints), solved = new Set(), wrong = new Set();
  for (const w of board.words) {
    const value = w.cells.map(k=>game.letters[k]||'').join('');
    if (value===w.answer) {
      solved.add(w.i);
      w.cells.forEach(k=>locked.add(k));
    } else if (value.length===w.answer.length) wrong.add(w.i);
  }
  return {locked,solved,wrong};
}
function finish(game,outcome) {
  if(game.end) return;
  game.end=outcome;
  if(outcome==='won') {
    game.wins++; game.streak++;
    game.best=Math.max(game.best,game.streak);
  } else game.streak=0;
}
function guess(game,id,skin) {
  if(game.end) return;
  const right=id===game.champ;
  const match=keyOf(skin)===keyOf(realms[game.champ][game.art]);
  if(game.guesses.some(g=>g.id===id && keyOf(g.skin)===keyOf(skin))) return 'repeat';
  game.guesses.push({id,skin,right});
  if(right && match) finish(game,'won');
  else if(game.guesses.length===tries) finish(game,'lost');
  return game.end || (right?'champion':'miss');
}
