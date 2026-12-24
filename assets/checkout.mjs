import {prices,money,extras,outOfHours,priceAnswer,arrivalNotice} from './rates.mjs?payment=1';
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
  note.textContent='Please contact RBS to agree the visit and first-hour fee. If advance payment is required, our office will provide a private link to pay the first hour via Stripe ('+money(rate.total)+' including VAT). '+arrivalNotice;
  container.append(note);
}
