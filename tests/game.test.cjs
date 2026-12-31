const fs=require('node:fs');
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const src=['catalog','puzzles','engine','data'].map(x=>fs.readFileSync(x+'.js','utf8')).join('\n');
const {puzzles,realms,roster,fallbackSkins,boardFor,inspect,newRound,withRoundSkin,guess,revealProgress,artworkKey,fileAliases,keyOf,finish,loadSkins}=
  vm.runInNewContext(src+';({puzzles,realms,roster,fallbackSkins,boardFor,inspect,newRound,withRoundSkin,guess,revealProgress,artworkKey,fileAliases,keyOf,finish,loadSkins})',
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
      const target=options.find(s=>s.name===skin);
      assert.ok(target && Number.isInteger(target.num) && target.num>0);
      assert.ok(+art>=1 && +art<=8);
      const g=withRoundSkin({...newRound(),champ,art});
      assert.equal(g.skinName,skin);
      assert.equal(g.skinNum,target.num);
      const wrong=fallbackSkins[champ].find(s=>s.name!==skin).name;
      assert.equal(guess(g,champ,wrong),'champion');
      assert.equal(guess(g,champ,wrong),'repeat');
      assert.equal(g.guesses.length,1);
      assert.equal(guess(g,champ,skin),'won');
      assert.equal(g.streak,1);
      finish(g,'lost');assert.equal(g.end,'won');
    }
  });
}
test('every word uncovers an equal area from all four sides, with the center last',()=>{
  let previous=-1;
  for(let step=0;step<=8;step++){
    const {inset,scale,percent}=revealProgress(step,8);
    assert.ok(inset>previous && inset<=50);
    assert.ok(Math.abs(1-(1-2*inset/100)**2-step/8)<1e-9);
    assert.equal(percent,Math.round(step*12.5));
    assert.ok(Math.abs(scale-(1-2*inset/100))<1e-9);
    assert.equal(scale>0,step<8);
    previous=inset;
  }
  assert.equal(revealProgress(0,8).inset,0);
  assert.equal(revealProgress(8,8).inset,50);
});
test('finishing a round uncovers everything regardless of progress',()=>{
  for(let step=0;step<=8;step++)assert.equal(revealProgress(step,8,true).scale,0);
});
test('local artwork matches the name or numbered alias for each possible skin',()=>{
  const names=Object.values(realms).flatMap(Object.values);
  assert.deepEqual(Object.values(fileAliases).sort(),names.sort());
  for(const [alias,name] of Object.entries(fileAliases)){
    assert.equal(artworkKey(alias+'.jpg'),keyOf(name));
    assert.equal(artworkKey(name.replace(':','')+'.WEBP'),keyOf(name));
  }
  assert.equal(artworkKey('Lucian_8.jpg'),keyOf('High Noon Lucian'));
  assert.equal(artworkKey('Lucian_99999.png'),undefined);
});
test('no champion repeats before deck is empty, next round changes champion',()=>{
  let g;
  for(let n=0;n<5;n++){
    const champs=new Set();
    for(let i=0;i<8;i++){
      const old=g; g=newRound(g);champs.add(g.champ);
      assert.equal(g.skinName,realms[g.champ][g.art]);
      assert.equal(g.skinNum,fallbackSkins[g.champ].find(s=>s.name===g.skinName).num);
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

test('a saved round gains its Data Dragon number without changing progress',()=>{
  const old={champ:'Ashe',art:'1',turn:4,letters:{'0,0':'A'},hints:['0,0'],streak:3};
  const restored=withRoundSkin(old);
  assert.equal(restored.skinNum,76);
  assert.equal(restored.skinName,'Spirit Blossom Ashe');
  for(const [key,value] of Object.entries(old))assert.deepEqual(restored[key],value);
  assert.equal(withRoundSkin({...restored,skinNum:1}).skinNum,76);
});
test('live skin records keep num, skip chromas and merge with the offline catalog',async()=>{
  let requests=0;
  const skins=[
    {num:0,name:'default'}, {num:77,name:'New skin'},
    {num:78,name:'Chroma',parentSkin:77}, {num:8,name:'High Noon Lucian'},
    {num:null,name:'Invalid'}
  ];
  const fetch=async()=>{requests++;return {ok:true,json:async()=>({data:{Lucian:{skins}}})}};
  const load=vm.runInNewContext(src+';loadSkins',{fetch,AbortController,setTimeout,clearTimeout});
  const result=await load('Lucian');
  assert.equal(result.find(s=>s.name==='New skin').num,77);
  assert.equal(result.filter(s=>s.name==='High Noon Lucian').length,1);
  assert.equal(result.find(s=>s.name==='High Noon Lucian').num,8);
  assert.ok(result.some(s=>s.name==='PROJECT: Lucian' && s.num===6));
  assert.ok(!result.some(s=>['default','Chroma','Invalid'].includes(s.name)));
  assert.equal(await load('Lucian'),result);
  assert.equal(requests,1);
});
