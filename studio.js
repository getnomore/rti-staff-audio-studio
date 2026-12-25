'use strict'
const $=id=>document.getElementById(id),s=window.speechSynthesis,txt=$('script'),lang=$('lang'),model=$('model')
const voices={hi:['hf_alpha','hm_omega','hf_beta','hm_psi'],en:['af_heart','am_michael','af_bella','am_adam'],fr:['ff_siwis'],es:['ef_dora','em_alex']}
const examples={hi:['आज सुबह दिल्ली में हल्की बारिश हुई।','क्या आप चाय पीना चाहेंगे?'],en:['It rained in Delhi this morning.','Would you like a cup of tea?'],fr:['Il pleut ce matin.','Un peu de thé ?'],es:['Hoy llueve.','¿Quieres un té?'],de:['Heute regnet es.','Möchtest du Tee?'],ja:['今日は雨です。','お茶はいかがですか？']}
let mode='Natural',run=0,list=[],url
for(let n=0;n<81;n++){let bar=document.createElement('b');bar.style.height=4+88*Math.abs(Math.sin(n*.177)*Math.cos(n*.075)*(.75+.25*Math.sin(n*5)))+'%';bar.style.animationDelay=-n*.09+'s';$('wave').append(bar)}
function fill(id,options){
 let el=$(id),old=el.value
 el.replaceChildren(...options.map(([v,name])=>new Option(name,v)))
 if(options.some(x=>x[0]===old))el.value=old
 else if(['b','vb'].includes(id)&&options.length>1)el.selectedIndex=1
}
function devices(){
 list=(s?.getVoices()||[]).filter(v=>v.lang.toLowerCase().split(/[-_]/)[0]===lang.value)
 for(let id of ['a','b'])fill(id,list.length?list.map((v,i)=>[String(i),v.name+' · '+v.lang]):[['','System default']])
}
function options(){
 let lib=voices[lang.value],pod=mode==='Podcast'
 model.options[0].disabled=!lib
 if(!lib)model.value='chatter'
 if(pod&&lib?.length>1)model.value='kokoro'
 let k=model.value==='kokoro'
 for(let id of ['va','vb'])fill(id,k?lib.map(v=>[v,v.slice(3)+' · '+(v[1]==='f'?'Female':'Male')]):[['default','Default voice']])
 $('info').textContent=k?'Kokoro 82M · Named voices vary by language.':'Chatterbox · One built-in speaker. Personal voice access stays in the private studio.'
 $('second').hidden=$('vbLabel').hidden=!pod
 $('tip').textContent={Natural:'Use punctuation for pauses. For Hindi, write in देवनागरी.',Story:'Slower pacing and longer pauses. Chatterbox adds expression.',Intimate:'Soft, slower delivery approximates a whisper. Neither model guarantees whispered speech.',Podcast:'Start each line with A: or B: and choose two different voices. Use Hindi, English or Spanish for two-speaker WAVs.'}[mode]
 for(let x of $('modes').children)x.setAttribute('aria-pressed',x.textContent===mode)
 devices()
}
function example(){let [a,b]=examples[lang.value];txt.value=mode==='Podcast'?'A: '+a+'\nB: '+b:a+' '+b;txt.oninput()}
txt.oninput=()=>$('count').textContent=txt.value.length+' / 1200'
$('example').onclick=example
function stop(){run++;s?.cancel();document.body.classList.remove('playing');$('status').textContent=''}
for(let x of $('modes').children)x.onclick=()=>{
 stop();let [a,b]=examples[lang.value],sample=[a+' '+b,'A: '+a+'\nB: '+b].includes(txt.value)
 mode=x.textContent;$('rate').value={Story:92,Intimate:85,Natural:100,Podcast:100}[mode];$('rate').oninput();options();if(sample)example()
}
lang.onchange=()=>{stop();options();if(Object.values(examples).some(([a,b])=>[a+' '+b,'A: '+a+'\nB: '+b].includes(txt.value)))example()}
model.onchange=()=>{if(mode==='Podcast'&&model.value==='chatter'){$('message').textContent='Podcast requires two voices. Select Kokoro in Hindi, English or Spanish.'}options()}
$('rate').oninput=()=>$('value').textContent=+$('rate').value/100+'×'
function lines(){
 let rows=txt.value.trim().split(/\n+/).filter(x=>x.trim()).map(x=>mode==='Podcast'?x.trim().match(/^([AB]):\s*(.+)$/):[null,'A',x.trim()])
 if(!rows.length||rows.some(x=>!x||!x[2].trim()))throw Error('Enter a script. Podcast lines need A: or B: followed by words.')
 return rows.map(x=>({speaker:x[1],text:x[2]}))
}
$('stop').onclick=stop
$('play').onclick=()=>{
 stop();let token=run,rows
 try{rows=lines();if(!s)throw Error('Speech unavailable. Use the Colab notebook.')}catch(e){$('status').textContent=e.message;return}
 let next=()=>{
 if(token!==run)return
 if(!rows.length){stop();$('status').textContent='Preview finished.';return}
 let row=rows.shift(),u=new SpeechSynthesisUtterance(row.text),v=list[$(row.speaker.toLowerCase()).value]
 if(v)u.voice=v
 u.lang=v?.lang||({hi:'hi-IN',en:'en-US'}[lang.value]||lang.value)
 u.rate=+$('rate').value/100;u.volume=mode==='Intimate'?.58:1;u.pitch=mode==='Intimate'?.9:1
 u.onend=()=>setTimeout(next,mode==='Story'?550:220)
 u.onerror=()=>{if(token===run){stop();$('status').textContent='Voice unavailable. Try another voice or use Colab.'}}
 $('status').textContent='Playing speaker '+row.speaker+(v?'':' · Default voice may lack this language')
 document.body.classList.add('playing');s.speak(u)
 };next()
}
$('save').onclick=()=>{
 try{
 const job={mode,lang:lang.value,model:model.value,A:$('va').value,B:$('vb').value,speed:+$('rate').value/100,lines:lines()}
 if(mode==='Podcast'&&job.A===job.B)throw Error('Choose different A and B voices in Hindi, English or Spanish.')
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(job)],{type:'application/json'}));link.download='RTI-voice.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
 $('message').textContent='Job prepared. Keep the JSON private. It contains your script.'
 }catch(e){$('message').textContent=e.message}
}
$('file').onchange=()=>{if(!$('file').files.length)return;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL($('file').files[0]);$('result').src=url;$('result').hidden=false}
function review(){return [$('heard').value,lang.value,mode,$('rating').value,$('notes').value].join(' · ')}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(review());$('copied').textContent='Copied.'}catch{$('copied').textContent=review()}}
$('issue').href='https://github.com/getnomore/rti-staff-audio-studio/issues/new'
$('issue').onclick=e=>e.currentTarget.href='https://github.com/getnomore/rti-staff-audio-studio/issues/new?title=Voice%20feedback&body='+encodeURIComponent(review())
if(s)s.onvoiceschanged=devices
$('rate').oninput();options();example()
