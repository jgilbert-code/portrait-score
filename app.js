const el = id => document.getElementById(id);
const fileInput=el('file'), preview=el('preview'), rate=el('rate'), consent=el('consent'), drop=el('drop');
let imageURL=null, selected=null, busy=false, engine=null, token=0;
const labels=['very unattractive person','somewhat unattractive person','person of average physical attractiveness','somewhat attractive person','very attractive person'];
const scores=[0,2.5,5,7.5,10];
function status(msg,error=false){el('status').textContent=msg;el('status').classList.toggle('error',error)}
function enable(){rate.disabled=busy||!selected||!consent.checked}
function resetResult(){el('value').textContent='—';el('dial').style.setProperty('--amount','0%');el('result-title').textContent='Ready when you are';el('result-desc').textContent='Your result will appear here.';el('marker').hidden=true;el('again').hidden=true}
function clear(){token++;if(imageURL)URL.revokeObjectURL(imageURL);imageURL=null;selected=null;preview.removeAttribute('src');preview.hidden=true;el('empty').hidden=false;el('file-info').hidden=true;fileInput.value='';el('progress').hidden=true;resetResult();status('Choose an image to begin.');enable()}
async function select(f){if(busy)return;if(!f)return;if(!['image/jpeg','image/png','image/webp','image/avif'].includes(f.type)||f.size>20*1024*1024){status('Choose a supported image under 20 MB.',true);return;}clear();const url=URL.createObjectURL(f);try{const img=new Image();img.src=url;await img.decode();if(img.width<100||img.height<100)throw Error('Choose an image at least 100 × 100 pixels.');selected=f;imageURL=url;preview.src=url;preview.hidden=false;el('empty').hidden=true;el('file-name').textContent=f.name;el('file-info').hidden=false;status('Ready to analyze.');}catch(err){URL.revokeObjectURL(url);status(err.message||'Unable to read that image.',true);}enable()}
fileInput.addEventListener('change',()=>select(fileInput.files[0]));drop.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fileInput.click()}});for(const evt of ['dragenter','dragover'])drop.addEventListener(evt,e=>{e.preventDefault();drop.classList.add('active')});for(const evt of ['dragleave','drop'])drop.addEventListener(evt,e=>{e.preventDefault();drop.classList.remove('active')});drop.addEventListener('drop',e=>select(e.dataTransfer.files[0]));consent.addEventListener('change',enable);el('remove').addEventListener('click',()=>{if(!busy)clear()});el('again').addEventListener('click',()=>{clear();fileInput.click()});
async function getEngine(){
 if(engine)return engine;
 status('Loading AI model for the first time. This may take a minute.');
 const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2');
 env.allowLocalModels=false;
 env.useBrowserCache=true;
 // Limit threads for broad support in hosted browsers without cross-origin isolation.
 env.backends.onnx.wasm.numThreads=1;
 engine=await pipeline('zero-shot-image-classification','Xenova/clip-vit-base-patch32',{quantized:true,progress_callback:p=>{
 if(p.status==='progress'&&Number.isFinite(p.progress)){el('bar').style.width=Math.max(8,Math.min(90,p.progress*.9))+'%';status('Downloading model: '+Math.round(p.progress)+'%');}
 }});
 return engine;
}
async function analyze(){
 if(busy||!selected||!consent.checked)return;
 busy=true;let current=++token;rate.textContent='Analyzing…';enable();el('progress').hidden=false;el('bar').style.width='8%';resetResult();el('result-title').textContent='Analyzing your portrait';
 try{const classify=await getEngine();status('Analyzing photo on your device…');el('bar').style.width='95%';
 // Resize in browser to keep image decode/inference bounded, without uploading.
 const im=preview, canvas=document.createElement('canvas');let factor=Math.min(1,1024/Math.max(im.naturalWidth,im.naturalHeight));canvas.width=Math.round(im.naturalWidth*factor);canvas.height=Math.round(im.naturalHeight*factor);canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);
 const outputs=await classify(canvas.toDataURL('image/jpeg',.92),labels,{hypothesis_template:'A portrait photograph of a {}.'});
 if(current!==token)return;
 let denominator=0,numerator=0; for(const o of outputs){const i=labels.indexOf(o.label);if(i>=0&&Number.isFinite(o.score)){denominator+=o.score;numerator+=o.score*scores[i]}}
 if(denominator<=0)throw Error('The AI did not return a valid score.');
 const value=Math.max(0,Math.min(10,numerator/denominator));
 el('value').textContent=value.toFixed(1);el('dial').style.setProperty('--amount',value*10+'%');el('marker').style.left='calc('+value*10+'% - 2px)';el('marker').hidden=false;el('result-title').textContent='Your AI score';el('result-desc').textContent='Based on the model’s visual comparison of this photo.';el('again').hidden=false;status('Analysis complete.');el('bar').style.width='100%';
 }catch(e){engine=null;resetResult();status('Unable to load or run the AI model. Check your connection and try again.',true);console.error(e);}finally{busy=false;rate.textContent='Analyze photo';el('progress').hidden=true;enable()}
}
rate.addEventListener('click',analyze);
