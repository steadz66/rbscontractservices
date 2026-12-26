import {services} from './catalogue.mjs';
import {smsLink,safety,mobile} from './reception.mjs';
import {privatePaymentText} from './assistant-payment.mjs';

const inbox='enquiries@rbscontractservices.co.uk';
const endpoint='https://pay.rbscontractservices.co.uk/assistant/enquiries';
const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const sensitive=text=>privatePaymentText(text)||/(?:\d[ .-]*){13,}|\b(?:cvv2?|cvc2?|password|passcode|(?:access|entry|door|gate|security|payment) (?:pin|code)|pin number|sort code|card number)\b\s*(?:is\s*)?[:=#-]?\s*\S+/i.test(text);
const normal=text=>text.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const trade=id=>id==='electrical'||id==='mechanical';
const optional=text=>text&&!sensitive(text)?text.trim():'';

export function installEnquiry({dialog,input,form,directEnabled,readState}){
  const sheet=document.createElement('link');
  sheet.rel='stylesheet';
  sheet.href=new URL('./send-rbs.css',import.meta.url).href;
  document.head.append(sheet);
  const panel=dialog.querySelector('.ask-panel');
  const launch=document.createElement('button');
  launch.id='send-rbs';
  launch.type='button';
  launch.textContent='Send to RBS';
  launch.setAttribute('aria-controls','rbs-enquiry');
  const row=document.createElement('div');
  row.className='rbs-contact-row';
  const phoneLink=dialog.querySelector('.ask-phone');
  form.after(row);
  row.append(launch,phoneLink);
  const disclosure=document.getElementById('ask-disclosure');
  disclosure.textContent='The arrow asks the assistant only. Keep personal and payment details out of chat.';
  form.querySelector('button').setAttribute('aria-label','Ask the assistant');
  const direct=directEnabled&&typeof crypto.randomUUID==='function';
  const box=document.createElement('section');
  box.className='rbs-send';
  box.hidden=true;
  box.innerHTML=`
    <div class="rbs-send-head">
      <button type="button" data-back><span aria-hidden="true">‹</span> Chat</button>
      <h2 id="rbs-send-title" tabindex="-1">Send to RBS</h2>
      <button type="button" data-close aria-label="Close enquiry">×</button>
    </div>
    <form id="rbs-enquiry" method="post" novalidate>
      <div class="rbs-send-body">
        <p id="rbs-send-intro">${direct?'Review your enquiry before sending it to our office.':'Add any details you want to share, then choose text or email.'} Only the details below are shared.</p>
        <a class="rbs-send-phone" href="tel:${mobile}">Urgent fault? Call 07762 014724 now</a>
        <fieldset>
          <label>Service<select name="service"><option value="other">General enquiry / unsure</option></select></label>
          <label class="rbs-send-check"><input name="urgent" type="checkbox">Urgent electrical or mechanical fault</label>
          <label>Job description<textarea name="details" rows="3" placeholder="What do you need help with?" minlength="3" maxlength="650"></textarea></label>
          <label>Site postcode or town<input name="site" autocomplete="postal-code" minlength="2" maxlength="70"></label>
          <label>Your name<input name="customer" autocomplete="name" maxlength="65"></label>
          <label>Phone number<input name="phone" type="tel" autocomplete="tel" maxlength="32"></label>
          <label>Email address<input name="email" type="email" autocapitalize="none" autocomplete="email" maxlength="254"></label>
          <label hidden>Leave blank<input name="website" tabindex="-1" autocomplete="off"></label>
        </fieldset>
        <p>Leave out card details, passwords and entry codes. RBS will use these details to respond. The office confirms visits separately. <a href="/privacy/#enquiries" target="_blank" rel="noopener noreferrer">Privacy policy</a></p>
      </div>
      <div class="rbs-send-actions">
        <div role="alert" tabindex="-1" hidden></div>
        <button type="submit" ${direct?'':'hidden disabled'}>Send enquiry</button>
        <div class="rbs-send-choices">
          <a href="sms:${mobile}" data-text>Text RBS</a>
          <a href="mailto:${inbox}" data-email>Email RBS</a>
        </div>
        <p>${direct?'For text or email, press Send in your app.':'Review and press Send in your app.'}</p>
      </div>
    </form>
    <div class="rbs-send-result" hidden tabindex="-1">
      <h3>Enquiry received</h3><p>Your reference is <strong></strong>.</p>
      <p>Our team will review your enquiry. No visit has been booked.</p>
      <a class="rbs-send-phone" href="tel:${mobile}">Urgent? Call 07762 014724 now</a>
      <button type="button" data-back>Back to chat</button>
    </div>`;
  dialog.append(box);
  const query=selector=>box.querySelector(selector);
  const enquiry=query('form');
  const fields=enquiry.elements;
  const body=query('.rbs-send-body');
  const error=query('[role="alert"]');
  const submit=query('[type="submit"]');
  const choices=query('.rbs-send-choices');
  const result=query('.rbs-send-result');
  const buttons=box.querySelectorAll('[data-back]');
  for(const [id,item] of Object.entries(services))fields.service.add(new Option(item.name,id));
  if(direct)for(const name of ['customer','phone','email','site','details'])fields[name].required=true;
  let recent='',lastPayload='',requestId='',sending=false,initial='';
  function clearLinks(){
    query('[data-text]').href='sms:'+mobile;
    query('[data-email]').href='mailto:'+inbox;
  }
  function reset(){
    if(sending)return;
    recent=initial=lastPayload=requestId='';
    enquiry.reset();
    clearLinks();
    result.hidden=true;
    enquiry.hidden=false;
    error.hidden=true;
  }
  function showChat(){
    clearLinks();
    box.hidden=true;
    panel.hidden=false;
    dialog.setAttribute('aria-labelledby','ask-title');
    dialog.setAttribute('aria-describedby','ask-notice');
    if(dialog.open)launch.focus({preventScroll:true});
  }
  function back(){
    if(!result.hidden)reset();
    showChat();
  }
  buttons.forEach(button=>button.onclick=back);
  query('[data-close]').onclick=()=>dialog.close();
  dialog.addEventListener('cancel',e=>{
    if(!box.hidden){e.preventDefault();back()}
  });
  dialog.addEventListener('close',()=>{
    showChat();
    if(!sending)reset();
  });
  function warn(text,options=[]){
    error.replaceChildren(document.createTextNode(text));
    for(const [label,href] of options){
      const link=document.createElement('a');
      link.href=href;link.textContent=label;error.append(' ',link);
    }
    error.hidden=false;
  }
  function values(){
    const {service,urgent,customer,site,email,phone,details,website}=fields;
    return {service:service.value,urgent:urgent.checked,customer:customer.value.trim(),
      email:email.value.trim(),phone:phone.value.trim(),site:site.value.trim(),details:details.value.trim(),website:website.value};
  }
  function safe(){
    const v=values();
    const hazard=safety(normal(v.details))||safety(normal(v.site));
    if(hazard)warn(hazard.text,hazard.options);
    else if([v.customer,v.site,v.details,v.email].some(sensitive)||privatePaymentText(v.phone)||v.phone.replace(/\D/g,'').length>15)
      warn('Remove payment details, passwords and access codes before sharing.');
    else if(v.urgent&&!trade(v.service))warn('Choose electrical or mechanical for an urgent fault, or phone our team now.',[['Call RBS','tel:'+mobile]]);
    else {error.hidden=true;return true}
    return false;
  }
  function check(){
    clearLinks();
    const valid=safe();
    enquiry.classList.toggle('rbs-blocked',!valid);
    submit.disabled=!direct||!valid||sending;
    choices.hidden=!valid||sending;
    return valid;
  }
  enquiry.oninput=e=>{
    e.target.setCustomValidity('');
    check();
  };
  launch.onclick=()=>{
    if(dialog.classList.contains('safety')||launch.hidden)return;
    const state=readState(),call=state.call;
    const id=call?.service||state.service;
    const details=input.value.trim()||call?.problem||state.brief||recent;
    const site=[call?.site,call?.postcode].filter(Boolean).join(', ')||state.location;
    const signature=JSON.stringify([id,Boolean(call),site,details]);
    if(!sending&&result.hidden&&signature!==initial){
      initial=signature;
      fields.service.value=Object.hasOwn(services,id)?id:'other';
      fields.urgent.checked=Boolean(call)&&trade(id);
      fields.details.value=optional(details).slice(0,650);
      fields.site.value=optional(site).slice(0,70);
      for(const f of enquiry.querySelectorAll('input,textarea'))f.setCustomValidity('');
      check();
    }
    panel.hidden=true;
    box.hidden=false;
    dialog.setAttribute('aria-labelledby','rbs-send-title');
    dialog.setAttribute('aria-describedby','rbs-send-intro');
    enquiry.scrollTop=0;
    body.scrollTop=0;
    query('#rbs-send-title').focus({preventScroll:true});
  };
  function draft(event){
    if(!check()||sending){event.preventDefault();return}
    const v=values();
    const subject=(v.urgent?'Urgent fault':'Enquiry')+' · '+(services[v.service]?.name||'General');
    const text=[subject,v.details,v.site&&'Site: '+v.site,v.customer,v.phone,v.email].filter(Boolean).join('\n');
    event.currentTarget.href=event.currentTarget.hasAttribute('data-text')?smsLink(text,apple)
      :'mailto:'+inbox+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(text);
    setTimeout(clearLinks,0);
  }
  query('[data-text]').onclick=draft;
  query('[data-email]').onclick=draft;
  function validForm(){
    const v=values();
    const digits=v.phone.replace(/\D/g,'').length;
    fields.phone.setCustomValidity(/^\+?[\d ().-]+$/.test(v.phone)&&digits>=7&&digits<=15?'':'Enter a phone number with 7–15 digits.');
    fields.customer.setCustomValidity(v.customer?'':'Enter your name.');
    fields.email.setCustomValidity(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)?'':'Enter a valid email address.');
    fields.site.setCustomValidity(v.site.length>=2?'':'Enter the site postcode or town.');
    fields.details.setCustomValidity(v.details.length>=3?'':'Please describe the work.');
    return enquiry.reportValidity();
  }
  enquiry.onsubmit=async event=>{
    event.preventDefault();
    if(!direct||sending||!check()||!validForm())return;
    const data=values(),payload=JSON.stringify(data);
    if(payload!==lastPayload){
      lastPayload=payload;
      requestId=crypto.randomUUID();
    }
    sending=true;
    query('fieldset').disabled=true;
    submit.textContent='Sending…';
    check();
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',
        redirect:'error',cache:'no-store',signal:controller.signal,headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...data,id:requestId})});
      if(response.status!==202){
        if(response.status===400)warn('Check your details or contact us by text or email.');
        else if(response.status===429)warn('Please wait before trying again, or use text or email.');
        else throw Error('Unconfirmed');
        return;
      }
      const receipt=await response.json();
      if(receipt?.accepted!==true||!/^RBS-[A-Z0-9-]{3,60}$/i.test(receipt.reference))throw Error('Unconfirmed');
      result.querySelector('strong').textContent=receipt.reference;
      clearLinks();
      enquiry.reset();
      recent=initial=lastPayload=requestId='';
      enquiry.hidden=true;
      result.hidden=false;
      if(!box.hidden)result.focus();
    }catch{
      warn('We couldn’t confirm receipt. Retry here or call 07762 014724 to check.');
    }finally{
      clearTimeout(timeout);
      sending=false;
      query('fieldset').disabled=false;
      submit.disabled=false;
      choices.hidden=false;
      submit.textContent='Send enquiry';
      if(!error.hidden&&!box.hidden)error.focus({preventScroll:true});
    }
  };
  return {reset, payment:active=>{launch.hidden=active},get open(){return !box.hidden},
    remember(text){if(text.length>3&&!sensitive(text)&&!safety(normal(text)))recent=text}};
}
