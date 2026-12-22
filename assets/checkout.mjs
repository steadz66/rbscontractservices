import {prices,money,extras,outOfHours,priceAnswer} from './rates.mjs';
export function pricePanel(container,service,outside){
  if(outside||typeof service!=='string'||!Object.hasOwn(prices,service)){
    const note=document.createElement('p');
    note.className='fee-note';
    note.textContent=outside?outOfHours+' '+extras:priceAnswer(service);
    container.append(note);
    return;
  }
  const rate=prices[service];
  // The public website takes requests. Only the office can issue a live Checkout Session.
    const note=document.createElement('p');
    note.className='fee-note';
    note.textContent='Call or text RBS to check availability. If we agree an advance payment, the office will send a secure Stripe link for the first hour ('+money(rate.total)+' including VAT). '+extras;
    container.append(note);
  }
