const fs=require('node:fs');
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const src=['catalog','puzzles','engine','data'].map(x=>fs.readFileSync(x+'.js','utf8')).join('\n');
const {puzzles,realms,roster,fallbackSkins,boardFor,inspect,newRound,guess,pieces,finish,loadSkins}=
  vm.runInNewContext(src+';({puzzles,realms,roster,fallbackSkins,boardFor,inspect,newRound,guess,pieces,finish,loadSkins})',
    {fetch:async()=>{throw Error('offline')},AbortController,setTimeout,clearTimeout});
for(const champ of Object.keys(realms)){
  test(champ+' has connected, numbered entries with no stray words',()=>{
    const {tiles,words}=boardFor(champ);
    assert.equal(words.length,8);
    const connected=new Set([0]);
    for(const id of connected) for(const k of words[id].cells) for(const m of tiles[k].ids) connected.add(m);
    assert.equal(connected.size,words.length);
    for(const [k,t] of Object.entries(tiles)){
      assert.ok(t.ids.length<=2);
      for(const [dx,dy] of [[0,1],[1,0]]){
        const other=tiles[[t.x+dx,t.y+dy]];
        if(other) assert.ok(other.ids.some(i=>t.ids.includes(i)),k+' has a stray neighbor');
      }
    }
    for(const w of words)assert.equal(tiles[w.cells[0]].num,w.num);
    const g={letters:{},hints:[]};
    for(const w of words){
      for(const k of w.cells)g.letters[k]=tiles[k].letter;
      assert.ok(inspect(g,{words}).solved.has(w.i));
    }
    assert.equal(inspect(g,{words}).locked.size,Object.keys(tiles).length);
  });
  test(champ+' skins are playable offline',async()=>{
    assert.ok(roster[champ]);
    const options=await loadSkins(champ);
    for(const [art,skin] of Object.entries(realms[champ])){
      assert.ok(options.includes(skin));assert.ok(+art>=1 && +art<=8);
      const g={...newRound(),champ,art};
      const wrong=fallbackSkins[champ].find(s=>s!==skin);
      assert.equal(guess(g,champ,wrong),'champion');
      assert.equal(guess(g,champ,wrong),'repeat');
      assert.equal(g.guesses.length,1);
      assert.equal(guess(g,champ,skin),'won');
      assert.equal(g.streak,1);
      finish(g,'lost');assert.equal(g.end,'won');
    }
  });
}
test('first six reveals are all peripheral',()=>{
  assert.equal(new Set(pieces.flat()).size,16);
  for(const i of pieces.slice(0,6).flat())assert.ok(i<4||i>=12||i%4===0||i%4===3);
});
test('no champion repeats before deck is empty, next round changes champion',()=>{
  let g;
  for(let n=0;n<5;n++){
    const champs=new Set();
    for(let i=0;i<8;i++){
      const old=g; g=newRound(g);champs.add(g.champ);
      assert.notEqual(g.champ,old?.champ);
      assert.notEqual(g.art,old?.last[g.champ]);
    }
    assert.equal(champs.size,8);
  }
});
test('five misses lose the game and reset the streak',()=>{
  const g=newRound();g.streak=2;
  for(let i=0;i<5;i++) guess(g,'Teemo','test'+i);
  assert.equal(g.end,'lost');assert.equal(g.streak,0);
});
