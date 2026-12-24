import {prices,money,arrivalNotice} from './rates.mjs?payment=1';

const codeEntryEnabled=false;
const endpoint='https://pay.rbscontractservices.co.uk/assistant/payment';
const approvedHosts=['https://www.rbscontractservices.co.uk','https://rbscontractservices.co.uk'];
const prefix=approvedHosts[0]+'/#pay=';
export const privatePaymentText=text=>/RBS-[a-f0-9]{12,}|[a-f0-9]{32}|#pay=|checkout\.stripe\.com/i.test(text);
const valid=token=>/^RBS-[a-f0-9]{32}$/.test(token);
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit'});

// Keep the bearer code in this view only. It never becomes a chat turn or a draft.
export function paymentPanel(container,token,back){
  const panel=document.createElement('section');
  panel.className='visit-payment';
  panel.setAttribute('aria-label','First-hour payment');
  container.replaceChildren(panel);
  const controller=new AbortController();
  let timer;
  const current=()=>panel.isConnected&&!controller.signal.aborted&&panel.closest('dialog')?.open;
  function show(content){
    panel.innerHTML=content;
    const button=document.createElement('button');
    button.type='button';
    button.className='visit-back';
    button.textContent='Back to chat';
    button.onclick=back;
    panel.append(button);
    panel.closest('.ask-scroll').scrollTop=0;
    panel.querySelector('h3')?.focus({preventScroll:true});
  }
  function unavailable(){
    if(!current())return;
    clearTimeout(timer);
    show(`<h3 tabindex="-1">Please contact our office</h3>
      <p>We could not verify an outstanding payment. The request may have expired or payment may already be in progress.</p>
      <p>Please check with RBS before making another payment.</p>
      <a class="primary" href="tel:+447762014724">Call 07762 014724</a>`);
  }
  async function lookup(action){
    if(!approvedHosts.includes(location.origin))throw Error('Unavailable');
    const response=await fetch(endpoint,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
      referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,action}),
      signal:AbortSignal.any([controller.signal,AbortSignal.timeout(action==='availability'?3500:15000)])});
    if(!response.ok)throw Error('Unavailable');
    return response.json();
  }
  async function request(action){
    const data=await lookup(action);
    if(!Object.hasOwn(prices,data.service)||prices[data.service].total!==data.total||
       typeof data.window!=='string'||!Number.isSafeInteger(data.expires)||data.expires<=Date.now())throw Error('Unavailable');
    return data;
  }
  async function review(){
    if(!approvedHosts.includes(location.origin)||!valid(token))return unavailable();
    show('<h3 tabindex="-1" role="status">Checking your payment request…</h3>');
    try{
      const details=await request('review');
      if(!current())return;
      const {service,total,window:slot,expires}=details;
      const rate=prices[service];
      show(`<header><span>First-hour payment</span><h3 tabindex="-1"></h3></header>
        <p class="visit-window">Requested arrival window<strong></strong></p>
        <dl><dt>First hour of labour</dt><dd></dd><dt>VAT (20%)</dt><dd></dd>
        <dt>Total including VAT</dt><dd></dd></dl>
        <p class="visit-extra"></p>
        <p id="visit-terms">${arrivalNotice} <a href="/terms/#availability" target="_blank" rel="noopener noreferrer">Booking terms</a></p>
        <button class="primary" type="button" aria-describedby="visit-terms"></button>
        <p class="visit-expiry" role="status"></p>`);
      panel.querySelector('h3').textContent=rate.name+' call-out';
      panel.querySelector('.visit-window strong').textContent=slot;
      [rate.first,total-rate.first,total].forEach((amount,i)=>panel.querySelectorAll('dd')[i].textContent=money(amount));
      panel.querySelector('.visit-extra').textContent='Additional labour is '+money(rate.subsequent)+' per hour including VAT. Materials, parking and congestion charges are extra where applicable.';
      const button=panel.querySelector('button.primary');
      button.textContent='Pay Now · '+money(total);
      const status=panel.querySelector('.visit-expiry');
      status.textContent='Secure checkout with Stripe · Expires at '+clock.format(expires)+' UK time';
      timer=setTimeout(unavailable,Math.max(0,expires-Date.now()));
      button.onclick=async()=>{
        if(!current()||button.disabled)return;
        if(expires<=Date.now())return unavailable();
        button.disabled=true;
        status.textContent='Checking your request with Stripe…';
        try{
          const fresh=await request('checkout');
          if(!current()||!button.isConnected)return;
          if(fresh.service!==service||fresh.window!==slot||fresh.total!==total||fresh.expires!==expires||
            !/^https:\/\/checkout\.stripe\.com\/(?:[a-z]\/)?pay\/[\w-]+(?:[?#][^\s\\]*)?$/.test(fresh.url))
            return unavailable();
          location.assign(fresh.url);
        }catch{unavailable()}
      };
    }catch{unavailable()}
  }
  // Keep the existing office route during deployment or a service interruption.
  // A supplied code always has to pass the server's full session check.
  async function entry(){
    show(`<header><span>First-hour payment</span><h3 tabindex="-1">Pay for a visit</h3></header>
      <p>Once our office has agreed the visit and fee with you, please use the private payment link sent by RBS.</p>
      <p>Check the amount and business name before paying. Enter card details only on Stripe.</p>
      <p id="visit-terms">${arrivalNotice} <a href="/terms/#availability" target="_blank" rel="noopener noreferrer">Booking terms</a></p>
      <p>Missing your link or unsure whether a payment went through? Please contact the office before paying again.</p>
      <a class="primary" href="tel:+447762014724">Call 07762 014724</a>
      <a class="visit-email" href="mailto:enquiries@rbscontractservices.co.uk?subject=First-hour%20payment%20enquiry">Email the office</a>`);
    if(!codeEntryEnabled)return;
    let available=false;
    try{available=(await lookup('availability')).available===true}catch{}
    if(!available||!current()||panel.querySelector('a:focus,button:focus'))return;
    show(`<h3 tabindex="-1">Pay for a visit</h3>
      <p>Once our office has agreed the visit and first-hour fee with you, we will email a private link. Open it or enter the code from that email below.</p>
      <form autocomplete="off">
        <label>Private payment code<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100" required placeholder="RBS-…"></label>
        <p role="alert"></p><button type="submit" class="primary">Review payment</button>
      </form>
      <p>Enter card details only on Stripe. If you have already paid, please call our office before proceeding.</p>`);
    const field=panel.querySelector('input');
    panel.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const value=field.value.trim();
      field.value='';
      token=value.startsWith(prefix)?value.slice(prefix.length):value;
      if(!valid(token)){
        panel.querySelector('[role=alert]').textContent='Please use the private code in your RBS email. Do not enter card details.';
        field.focus();
        token=undefined;
        return;
      }
      field.blur();
      review();
    };
  }
  if(token!==undefined)review();else entry();
  return ()=>{
    controller.abort();
    clearTimeout(timer);
    token=undefined;
    panel.remove();
  };
}
