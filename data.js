// Keep the sibling game's id -> name contract. Only metadata is requested.
const dragon='https://ddragon.leagueoflegends.com';
const source='https://raw.githubusercontent.com/flogert/syllable-league/main/data.json';
const names = {...roster};
const skinsById = new Map();
async function readJSON(url) {
  const controller = new AbortController();
  const timer=setTimeout(()=>controller.abort(),4500);
  try {
    const response=await fetch(url,{signal:controller.signal,credentials:'omit'});
    if(!response.ok) throw Error('Metadata unavailable');
    return await response.json();
  } finally { clearTimeout(timer); }
}
function addRoster(data) {
  for(const {id,name} of Object.values(data)){
    if(typeof name==='string' && /^[a-zA-Z0-9]+$/.test(id)) names[id]=name;
  }
}
let version;
async function loadCatalog() {
  readJSON(source).then(addRoster).catch(()=>{ /* bundled roster stays available */ });
  try {
    const [latest]=await readJSON(dragon+'/api/versions.json');
    if(!/^\d+\.\d+\.\d+$/.test(latest))return;
    version=latest;
    const result=await readJSON(dragon+'/cdn/'+version+'/data/en_US/champion.json');
    addRoster(result.data);
  } catch { /* use the local snapshot */ }
}
function localSkins(id) {
  return skinsById.get(id) || fallbackSkins[id] || [];
}
async function loadSkins(id) {
  if(skinsById.has(id))return skinsById.get(id);
  try {
    const result=await readJSON(dragon+'/cdn/'+(version||'16.24.1')+'/data/en_US/champion/'+id+'.json');
    // Keep the official number with each name, including nonconsecutive IDs.
    const byName=new Map(localSkins(id).map(s=>[s.name,s]));
    for(const {name,num,parentSkin} of result.data[id].skins){
      if(parentSkin==null && Number.isSafeInteger(num) && num>0 && typeof name==='string' && name.trim()){
        byName.set(name,{name,num});
      }
    }
    const list=[...byName.values()];
    skinsById.set(id,list);
    return list;
  } catch { return localSkins(id); }
}
