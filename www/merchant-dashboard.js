/* Native merchant controls for the packaged Windows app. No website mutation. */
(()=>{'use strict';
const bridge=window.chrome?.webview,send=(action,data={})=>bridge?.postMessage({action,...data});
function setup(){
 const extras=document.getElementById('extras');if(!extras)return;
 const pane=document.createElement('article');pane.id='merchantPanel';pane.className='card';
 const heading=document.createElement('h3');heading.textContent='Black Cloud Merchant';
 const help=document.createElement('p');help.className='merchant-note';help.textContent='Open Pets, Skins or Special in game on your character. The compact desktop popup follows each received tab immediately.';
 const status=document.createElement('p');status.id='merchantNativeStatus';status.className='app-merchant-native-status';status.textContent='Waiting for a confirmed shop reading';
 const actions=document.createElement('div');actions.className='app-merchant-actions';
 for(const [name,action]of [['View last offers','merchant-open'],['Test popup','merchant-test']]){
  const button=document.createElement('button');button.type='button';button.className='btn';button.textContent=name;button.onclick=()=>send(action);actions.append(button);
 }
 const options=document.createElement('div');options.className='app-merchant-options';
 for(const [key,text]of [['enabled','Show desktop merchant popup'],['hideOwned','Hide owned items'],['hideMaxed','Hide max-level pets']]){
  const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.className='app-switch';input.checked=true;input.dataset.merchantOption=key;input.onchange=()=>send('merchant-options',{[key]:input.checked});label.append(input,document.createTextNode(text));options.append(label);
 }
 const size=document.createElement('label');size.className='app-merchant-size';size.append(document.createTextNode('Popup size '));const slider=document.createElement('input');slider.type='range';slider.min='100';slider.max='200';slider.step='5';slider.value='100';slider.dataset.merchantScale='';slider.setAttribute('aria-label','Merchant popup size');const output=document.createElement('output');output.textContent='100%';size.append(slider,output);slider.oninput=()=>{output.textContent=slider.value+'%';send('merchant-options',{scale:Number(slider.value)});};
 const skins=document.createElement('p');skins.className='merchant-note';skins.dataset.merchantSkins='';skins.textContent='Skin ownership: waiting for your account collection. Open the skin collection/wardrobe; if necessary log in with Companion running.';
 const note=document.createElement('p');note.className='merchant-note';note.textContent='Drag the popup to place it. Item images are included locally. Unknown ownership stays unknown; TEST offers are synthetic.';
 pane.append(heading,help,status,actions,options,size,skins,note);(extras.querySelector('.extra-sync-grid')?.parentElement||extras).append(pane);
 const settings=pane.cloneNode(true);settings.id='merchantSettings';settings.className='settings-panel';settings.dataset.settingsKind='merchant';settings.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));settings.querySelector('h3').textContent='Black Cloud Merchant popup';document.querySelector('#hubSettingsDialog .hub-settings-grid')?.append(settings);
 for(const b of settings.querySelectorAll('button'))b.onclick=()=>send(b.textContent==='Test popup'?'merchant-test':'merchant-open');
 for(const i of settings.querySelectorAll('[data-merchant-option]'))i.onchange=()=>send('merchant-options',{[i.dataset.merchantOption]:i.checked});
 const second=settings.querySelector('[data-merchant-scale]');second.oninput=()=>{second.nextElementSibling.textContent=second.value+'%';send('merchant-options',{scale:Number(second.value)});};
 bridge?.addEventListener('message',event=>{const m=event.data;if(m?.type!=='merchant-native')return;status.textContent=m.status;settings.querySelector('.app-merchant-native-status').textContent=m.status;for(const size of document.querySelectorAll('[data-merchant-scale]')){if(Number.isFinite(m.scale)){size.value=m.scale;size.nextElementSibling.textContent=m.scale+'%';}}for(const info of document.querySelectorAll('[data-merchant-skins]'))if(m.skinStatus)info.textContent=m.skinStatus;for(const input of document.querySelectorAll('[data-merchant-option]'))if(typeof m[input.dataset.merchantOption]==='boolean')input.checked=m[input.dataset.merchantOption];});
 send('merchant-status');
}
document.addEventListener('DOMContentLoaded',setup);
})();
