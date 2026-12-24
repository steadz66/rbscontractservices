// Agreed rates in pence, excluding VAT. Never infer out-of-hours prices.
// Also read as JSON by the static page generator.
export const rates={
  "electrical": {"name":"Electrical","first":14000,"hour":9000},
  "plumbing": {"name":"Plumbing","first":13500,"hour":8500},
  "domestic-heating": {"name":"Domestic heating & gas","first":15000,"hour":10000},
  "commercial-heating": {"name":"Commercial heating & gas","first":17000,"hour":12000},
  "domestic-ac": {"name":"Domestic air conditioning","first":14500,"hour":9500},
  "commercial-ac": {"name":"Commercial air conditioning","first":16500,"hour":11500},
  "ventilation": {"name":"Ventilation & extraction","first":15500,"hour":10500},
  "pumps": {"name":"Pumps & mechanical plant","first":15500,"hour":10500}
};
export const withVAT=pence=>pence+Math.round(pence*20/100);
export const prices=Object.fromEntries(Object.entries(rates).map(([id,item])=>[id,{
  ...item,total:withVAT(item.first),subsequent:withVAT(item.hour)
}]));
const gbp=new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'});
export const money=p=>gbp.format(p/100).replace(/\.00$/,'');
// Use the same booking terms in the assistant, payment request and Stripe.
export const arrivalNotice='We cannot guarantee your requested time slot. A message, purchase order (PO) or advance payment alone does not reserve a particular time. Our office confirms attendance separately.';
export const hours='Monday to Friday, 8am–5pm UK time';
export const extras='We bill materials and extra time separately. We only add parking and congestion charges where they apply at your site.';
export const outOfHours='Out of hours, please contact the office on 07762 014724 for the rate.';
export function priceAnswer(service){
  if(typeof service!=='string'||!Object.hasOwn(prices,service))return 'Please call the office to confirm the price for this visit.';
  const r=prices[service];
  return r.name+' call-outs, '+hours+'.\nFirst hour '+money(r.total)+' including VAT ('+money(r.first)+' + '+money(r.total-r.first)+' VAT). Each additional hour is '+money(r.subsequent)+' including VAT ('+money(r.hour)+' + VAT). '+extras+' '+outOfHours;
}
