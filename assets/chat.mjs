import {paymentPanel,privatePaymentText} from './assistant-payment.mjs';
import {beginEnquiry} from './enquiry.mjs';
import {safety,smsLink,beginProblemCall} from './reception.mjs';
import {pricePanel} from './checkout.mjs';
import {prices,money} from './rates.mjs';
import {newChat, greeting, respond} from './guide.mjs';
import {installEnquiry} from './send-rbs.mjs';
export const directEnabled=false;
const get = id => document.getElementById(id);
const launch=get('ask-rbs'), dialog=get('rbs-chat'), form=get('ask-form'), input=get('ask-text');
const log=get('ask-log'), options=get('ask-options'), send=form.querySelector('button');
const scroll=dialog.querySelector('.ask-scroll');
const quoteForm=get('brief');
const draftKey='rbs-quote-handoff';
let state=newChat(location.pathname);
const paths={
  services:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  pricing:'M2 5h20v14H2zM2 10h20M6 15h4',
  scope:'M4 5h16M4 12h16M4 19h16',
  area:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  quote:'M6 4H3v18h16V4h-3M8 2h7v4H8zM7 11h8M7 16h5',
  urgent:'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0ZM12 6v6l4 2',
  link:'M5 19 19 5M5 5h14v14'
};
function symbol(name) {
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'), path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',paths[name]);
  svg.append(path);
  return svg;
}
function line(text,visitor=false){
  const div=document.createElement('div');
  if(visitor)div.className='visitor';
  const speaker=document.createElement('span');
  speaker.className='sr';
  speaker.textContent=visitor?'You: ':'RBS assistant: ';
  div.append(speaker,document.createTextNode(text));
  log.append(div);
  if(log.childElementCount>60)log.firstElementChild.remove();
  return div;
}
function rateRows(choices){
  const group=document.createElement('div');
  group.className='rate-menu';
  group.setAttribute('role','group');
  group.setAttribute('aria-label','Call-out rates including VAT');
  const header=document.createElement('div');
  header.className='rate-head';
  header.innerHTML='<span>Service</span><span>First hour</span><span>Extra hour</span>';
  group.append(header);
  const other=[];
  for(const [label,action] of choices){
    const id=action.match(/^(?:fault-)?rate:(.+)$/)?.[1];
    if(!id||!Object.hasOwn(prices,id)){other.push([label,action]);continue}
    const {name,total,subsequent}=prices[id];
    const row=document.createElement('button');
    row.type='button';
    row.setAttribute('aria-label',[name,money(total),money(subsequent)].join(' ')+' — first hour and extra hour including VAT');
    for(const value of [name,money(total),money(subsequent)]){
      const cell=document.createElement('span');
      cell.textContent=value;
      row.append(cell);
    }
    row.onclick=()=>ask(label,action);
    group.append(row);
  }
  if(group.childElementCount>1)options.append(group);
  return other;
}
let clearPayment;
const contact=installEnquiry({dialog,input,form,directEnabled,readState:()=>state});
function busy(){
  return contact.open||input.value.trim()||state.call||state.enquiry||state.step||state.brief||dialog.classList.contains('safety');
}
function endPayment(){
  if(!clearPayment)return;
  clearPayment();
  clearPayment=null;
  contact.payment(false);
  options.replaceChildren();
  if(!dialog.open)log.replaceChildren();
  else draw(greeting(state),true);
}
function openPayment(token){
  if(busy())return;
  clearPayment?.();
  input.blur();
  contact.payment(true);
  options.classList.remove('welcome');
  clearPayment=paymentPanel(options,token,endPayment);
}
dialog.addEventListener('close',endPayment);
addEventListener('pagehide',endPayment);
function draw(reply,welcome=false) {
  clearPayment?.();
  clearPayment=null;
  contact.payment(false);
  const latest=line(reply.text);
  input.placeholder=reply.postcode?'Site postcode':reply.site?'Site postcode or town':reply.time?'Preferred day and time':'Ask the assistant…';
  input.setAttribute('aria-label',input.placeholder);
  input.autocapitalize=reply.postcode?'characters':'sentences';
  input.autocomplete=reply.postcode?'postal-code':'off';
  options.replaceChildren();
  const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  get('rbs-chat').classList.toggle('safety',!!reply.alert);
  if(reply.alert)contact.reset();
  if(reply.alert)input.blur();
  if(reply.draft){
    const draft=document.createElement('div');
    draft.className='sms-preview';
    draft.textContent=reply.draft;
    latest.append(draft);
  }
  options.classList.toggle('welcome',welcome);
  if(reply.checkout)pricePanel(options,reply.service,false);
  const mainMenu=reply.options.some(([,a])=>a==='urgent')&&reply.options.some(([,a])=>a==='pricing');
  if((welcome||reply.rateMenu||reply.checkout||mainMenu)&&!busy()){
    const pay=document.createElement('button');
    pay.type='button';
    pay.className='visit-start';
    pay.append(symbol('pricing'),'Pay for a visit');
    pay.onclick=()=>{if(input.value.trim())input.focus();else openPayment()};
    options.append(pay);
  }
  const choices=reply.rateMenu?rateRows(reply.options):reply.options;
  for(const [label,action] of choices) {
    const external=action==='sms'||/^(\/|tel:|mailto:)/.test(action);
    const b=document.createElement(external?'a':'button');
    b.textContent=label;
    if(action==='pricing')b.classList.add('pricing');
    if(welcome)b.prepend(symbol(action));
    if(external){
      b.href=action==='sms'?smsLink(reply.draft,apple):action;
      if(action==='sms')b.className='primary';
      b.append(symbol('link'));
      if(action.startsWith('tel:'))b.className='primary';
    }else{
      b.type='button';
      if(action==='copy-sms'){
        b.onclick=async()=>{
          try{await navigator.clipboard.writeText(reply.draft);b.textContent='Text copied'}
          catch{const range=document.createRange();range.selectNodeContents(latest.querySelector('.sms-preview'));getSelection().removeAllRanges();getSelection().addRange(range);b.textContent='Select Copy'}
        };
      }else if(action==='handoff'){
        b.className='primary';b.append(symbol('link'));
        b.onclick=transfer;
      }else b.onclick=()=>ask(label,action);
    }
    options.append(b);
  }
  if(reply.draft)pricePanel(options,reply.service,reply.outside);
  // Keep the beginning of longer answers visible on small screens.
  scroll.scrollTop=welcome?0:reply.review?scroll.scrollHeight:Math.min(scroll.scrollHeight,latest.offsetTop-scroll.offsetTop-12);
}
function ask(text,action='') {
  if(!text.trim())return;
  input.value='';
  send.disabled=true;
  if(privatePaymentText(text)){
    const alert=safety(text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim());
    if(alert)delete state.call;
    draw(alert||{text:'Please use the private payment form in Ask RBS. Leave payment codes and card details out of the conversation.',options:[['Prices & payment','pricing'],['Call RBS','tel:+447762014724']]});
    return;
  }
  // Keep likely card numbers out of the chat log, model and SMS draft.
  if(/(?:\d[ -]*){13,}/.test(text)){
    const alert=safety(text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim());
    if(alert)delete state.call;
    draw(alert||{text:'Please leave card details out of chat. Can you send your question again without the number?',options:[['Call RBS','tel:+447762014724']]});
    return;
  }
  if(!action&&!busy()&&/^(?:please |i (?:want|need) to |how (?:can|do) i )?(?:pay(?: now| for (?:my |a )?(?:visit|appointment|call.out|booking|first hour))?|payment (?:link|code)|open checkout)[.!?]?$/i.test(text)){
    openPayment();
    return;
  }
  line(text,true);
  if(!action)contact.remember(text);
  const reply=respond(state,text,action);
  if(!action||reply.postcode||reply.time||matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
  else input.blur();
  draw(reply);
}
function applyDraft(data){
  const fields=quoteForm.elements;
  if([...fields.service.options].some(o=>o.value===data.service))fields.service.value=data.service;
  if(data.location)fields.site.value=data.location.slice(0,70);
  if(data.brief)fields.details.value=data.brief.slice(0,650);
  fields.details.dispatchEvent(new Event('input',{bubbles:true}));
}
function transfer(){
  if(quoteForm){
    const fields=quoteForm.elements;
    if((fields.details.value&&state.brief&&fields.details.value!==state.brief)||
       (fields.site.value&&state.location&&fields.site.value!==state.location)){
      if(!confirm('Replace the project details already in your quote form with your chat notes?'))return;
    }
    applyDraft(state);
    // Close before focusing so the dialog’s focus restoration runs first.
    dialog.close();
    get('quote').scrollIntoView();
    fields.customer.focus({preventScroll:true});
    return;
  }
  const draft={service:state.service,location:state.location,brief:state.brief};
  try{
    sessionStorage.setItem(draftKey,JSON.stringify(draft));
  }catch{
    if((draft.brief||draft.location)&&!confirm('Your browser blocked the transfer. Open a blank quote form instead?'))return;
  }
  location.assign('/contact/?service='+encodeURIComponent(state.service||'other')+'#quote');
}
if(quoteForm){
  get('quote-help').append(launch);
  try{
    const temp=sessionStorage.getItem(draftKey);
    if(temp){
      sessionStorage.removeItem(draftKey);
      applyDraft(JSON.parse(temp));
    }
  }catch{}
}
function restart(){
  contact.reset();
  state=newChat(location.pathname);
  log.replaceChildren();
  input.value='';
  send.disabled=true;
  draw(greeting(state),true);
}
function sizePanel(){
  if(!window.visualViewport||!dialog.open)return;
  const vp=window.visualViewport;
  const keyboard=window.innerHeight-vp.height>100&&vp.scale===1;
  dialog.classList.toggle('keyboard-open',keyboard);
  dialog.classList.toggle('short-viewport',keyboard&&vp.height<245);
  dialog.style.height=keyboard?vp.height+'px':'';
  dialog.style.top=keyboard?vp.offsetTop+'px':'';
  dialog.style.bottom=keyboard?'auto':'';
  if(keyboard&&!contact.open)scroll.scrollTop=scroll.scrollHeight;
}
window.visualViewport?.addEventListener('resize',sizePanel);
window.visualViewport?.addEventListener('scroll',sizePanel);
launch.onclick=()=>{
  dialog.showModal();
  if(!log.children.length)restart();
  sizePanel();
  if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
  else get('ask-close').focus({preventScroll:true});
};
for(const button of document.querySelectorAll('[data-callout-rate]')){
  const id=button.dataset.calloutRate;
  if(!Object.hasOwn(prices,id))continue;
  button.hidden=false;
  button.onclick=()=>{
    launch.click();
    // Leave an open enquiry, unsent text or safety advice intact.
    if(state.call||state.step||state.enquiry||state.brief||input.value.trim()||dialog.classList.contains('safety'))return;
    ask(prices[id].name,'rate:'+id);
  };
}
for(const link of document.querySelectorAll('[data-enquire]')){
  link.hidden=false;
  link.setAttribute('aria-haspopup','dialog');
  link.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    const {enquire:id,issue=''}=link.dataset;
    const urgent=link.hasAttribute('data-callout');
    if(urgent&&dialog.classList.contains('safety')){launch.click();return}
    const sameDraft=urgent ? state.call?.problem===issue : state.enquiry?.issue===issue;
    if(sameDraft&&state.service===id){launch.click();return}
    if((state.call||state.brief||input.value.trim())&&!confirm('Start a new enquiry? This will replace your current draft.'))return;
    contact.reset();
    state=newChat();log.replaceChildren();input.value='';send.disabled=true;
    dialog.showModal();sizePanel();
    if(issue)line(issue,true);
    draw(urgent?beginProblemCall(state,id,issue):beginEnquiry(state,id,issue));
    get('ask-close').focus({preventScroll:true});
  };
}
get('ask-close').onclick=()=>dialog.close();
get('ask-reset').onclick=()=>{restart();get('ask-close').focus({preventScroll:true});};
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
form.onsubmit=e=>{e.preventDefault();ask(input.value.trim());};
input.oninput=()=>{send.disabled=!input.value.trim();};
// Dock at the top of the site without obscuring the skyline controls or credentials.
const hero=document.querySelector('.hero-content');
if(hero){
  const dock=()=>{
    // Tall tablets show the top of the building at the same time as the hero.
    const {bottom,height}=hero.getBoundingClientRect();
    // On short phones the skyline may extend beyond the screen. Keep the
    // launcher beside the motion control until the visitor scrolls past it.
    const attached=bottom>Math.min(height,window.innerHeight)-170&&
      (window.innerWidth<=670||bottom<=window.innerHeight+36);
    if(attached===launch.classList.contains('at-hero'))return;
    launch.classList.toggle('at-hero',attached);
    if(attached)hero.append(launch);else dialog.before(launch);
  };
  dock();
  addEventListener('scroll',dock,{passive:true});
  addEventListener('resize',dock);
}
// Keep the call-out rates visible while scrolling, including on small phones.
if(document.querySelector('.em-hero,.policy-head,.service-hero .buttons .ghost'))document.querySelector('.actions .btn')?.before(launch);
document.body.classList.add('chat-on');
launch.hidden=false;

function openChatLink(){
  if(location.hash==='#pay'||location.hash.startsWith('#pay=')){
    const token=location.hash==='#pay'?undefined:location.hash.slice(5);
    history.replaceState(history.state,'',location.pathname+location.search);
    if(!dialog.open)launch.click();
    openPayment(token);
    return;
  }
  if(location.hash!=='#ask'&&location.hash!=='#prices')return;
  if(!dialog.open)launch.click();
  // A bookmarked link should never replace a draft or hazard warning.
  if(location.hash!=='#prices'||clearPayment||busy()||options.querySelector('.rate-menu')||log.lastElementChild?.querySelector('.sms-preview'))return;
  ask('Prices & payment','pricing');
}
addEventListener('hashchange',openChatLink);
openChatLink();
