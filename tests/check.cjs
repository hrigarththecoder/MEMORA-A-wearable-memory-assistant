const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = path => fs.readFileSync(__dirname+'/../app/'+path,'utf8');
const html = read('index.html');
const db = new Map();
let full = true;
const window = {localStorage:{
  getItem:key=>db.get(key)??null,
  setItem(key,value){if(full)throw Error('Quota exceeded');db.set(key,value)}
}};
for (const [,file] of html.matchAll(/script defer src="([^"]+)"/g)) {
  const script = new vm.Script(read(file));
  if (['js/ui.js','js/storage.js','js/search.js'].includes(file)) script.runInNewContext({window});
}
const Storage=window.MemoraStorage;
const app=read('js/app.js');
const state={memories:[],pendingAudio:{blob:{},duration:12},recorder:{reset(){}}};
const nodes={};
function $(id){
  assert(html.includes('id="'+id.slice(1)+'"'),id);
  return nodes[id]??={value:'Python deadline',classList:{add(){},remove(){}},
    setAttribute(){},reset(){},close(){this.closed=true}};
}
const messages=[];
const env={window,Storage,state,$,showToast:m=>messages.push(m),refreshMemories(){},
  clearPendingAudio(){state.pendingAudio=null}};
const form=app.split("$('#addMemoryForm').addEventListener('submit', e => {")[1].split('\n    });')[0];
const submit=vm.runInNewContext('(e=>{'+form+'})',env);
const event={preventDefault(){}};
submit(event);
assert.equal(messages.length,0);
assert.equal(state.memories.length,0);
assert.match(nodes['#addMemoryError'].textContent,/Could not save/);
full=false;
submit(event);
assert.equal(messages[0],'Memory saved');
assert.equal(Storage.loadMemories().length,1);
assert.equal(window.MemoraSearch.askMemories('python',Storage.loadMemories()).matches.length,1);
assert.equal(window.MemoraSearch.askMemories('astronomy',Storage.loadMemories()).matches.length,0);
const record=vm.runInNewContext('('+app.match(/async function handleSaveRecording[^]*?\n  }/)[0]+')',env);
const audio=new Set();
Storage.saveAudioBlob=async id=>audio.add(id);
Storage.deleteAudioRecord=async id=>audio.delete(id);
(async()=>{
  full=true;
  await record(event);
  assert(state.pendingAudio);
  assert.equal(audio.size,0);
  assert.equal(messages.length,1);
  assert.equal(nodes['#saveRecordingBtn'].disabled,false);
  full=false;
  await record(event);
  assert.equal(state.pendingAudio,null);
  assert.equal(audio.size,1);
  assert.equal(Storage.loadMemories().length,2);
  assert.match(messages[1],/Recording saved/);
  console.log('PASS note and audio failures, retry, cleanup, reload, search and no results');
})().catch(e=>{console.error(e);process.exitCode=1});
const css=read('css/styles.css');
assert.equal(css.split('{').length,css.split('}').length);
for (const [,key] of css.matchAll(/var\((--[\w-]+)/g))assert(css.includes(key+':'),key);
for (const hex of ['65e4ff','f4f8ff','a0b6dc']) {
  const luminance=h=>h.match(/../g).reduce((v,c,i)=>{
    const x=parseInt(c,16)/255;
    return v+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  },0);
  assert((luminance(hex)+.05)/(luminance('0b1636')+.05)>4.5);
}
console.log('PASS CSS references, braces and three palette checks');
