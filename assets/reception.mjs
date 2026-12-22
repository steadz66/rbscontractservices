import {priceAnswer,outOfHours,prices,extras} from './rates.mjs';
// Urgent conversations always stay on the device. Only the visitor can send a text.
export const pricing=['Prices & payment','pricing'];
export const mobile = '+447762014724';
const call = ['Call RBS now','tel:'+mobile];
const cancel = ['Cancel request','cancel-call'];
const offer = ['Prepare a text','prepare-call'];
const reply = (text, options, extra={}) => ({text,options,...extra});
const urgent = /\b(urgent\w*|emergenc(?:y|ies)|call ?outs?|asap|24 7|out of hours|(?:no|lost|without|losing) (?:all |our |the |any )?(?:power|electricity|heating|hot water|lights)|power (?:cut|outage|failure|is out|has gone|went off|is off|gone)|blackout|flooding|burst pipe|pipe (?:has )?burst|right now|fault now|(?:boiler|heating|air con|ac|electrics|lift|lights) (?:has |have |is |are )?(?:failed|down|not working|broken|stopped|packed up|gone off)|send (?:an? )?(?:engineer|electrician|someone) (?:out|now))\b/;
const hazard = /\b(on fire|there s a fire|theres a fire|smoke (?:pouring|coming|from|in|everywhere)|smoking|flames?|sparks?|sparking|burning smell|smell (?:of )?burning|electroc\w*|electric(?:al)? shock|exposed live|live wire|explosion|fire has started|have a fire(?! alarm| extinguisher| door| safety)|building is burning|fuse box is burning|immediate danger|someone is hurt|water (?:in|on) (?:the )?(?:electrics|sockets|fuse box))\b/;
const gas = /\b(gas (?:leak\w*|smell|escaping|odour)|leak\w* gas|smell\w* (?:of |like )?(?:natural )?gas|carbon monoxide|co (?:detector|alarm)|fumes from|gas is leaking|gas escaping|leaking boiler gas)\b/;
export function safety(q){
  if(hazard.test(q)||/^(fire|smoke|help fire)$/.test(q))
    return reply('Move away from danger and call 999 now. Don’t touch equipment or wait for a reply. This chat cannot dispatch help.',[['Call 999','tel:999']],{alert:true});
  if(gas.test(q))
    return reply('Leave the area. Avoid electrical switches and flames. From a safe place outside, call the National Gas Emergency Service on 0800 111 999. If anyone is in immediate danger, call 999.',[['Gas emergency line','tel:0800111999'],['Call 999','tel:999']],{alert:true});
}
export function smsLink(draft,apple){
  return 'sms:'+mobile+(apple?'&':'?')+'body='+encodeURIComponent(draft);
}
// UK formatting check only. RBS still confirms the address and coverage.
const fullPostcode=/\b([a-z][a-z]?\d[\da-z]?)\s*(\d[a-z]{2})\b/i;
export function postcodeIn(text){
  const match=text.match(fullPostcode);
  return match?(match[1]+' '+match[2]).toUpperCase():'';
}
function setSite(call,text){
  const code=postcodeIn(text);
  call.site=code?text.replace(fullPostcode,'').replace(/[ ,]+$/,'').trim():text;
  call.postcode=code;
}
const payment=/\b(pay|paying|payments?|checkout|check out|stripe|card|deposit|payable)\b/;
// Time preferences go in the customer's text only. They never reserve a slot.
function outsideHours(text){
  if(/\b(ooh|out of hours|weekends?|saturday|sunday|bank holidays?|evenings?|tonight|overnight|at night|midnight|after 5 ?pm)\b/i.test(text))return true;
  for(const m of text.matchAll(/\b(\d{1,2})(?:[:.]([0-5]\d))?\s*(am|pm)?\b/gi)){
    if(!m[2]&&!m[3])continue;
    const hour=m[3]?Number(m[1])%12+(m[3].toLowerCase()==='pm'?12:0):Number(m[1]);
    if(hour<8||hour>=17)return true;
  }
  return false;
}
const faultTerms=/\b(trips?|tripp\w*|broken|stopped|leak\w*|fail\w*|down|flood\w*|burst|blackout|fault\w*|cut|outage|lost|without|no (?:power|lighting|electricity|lights?|heat\w*|hot water)|(?:not|isnt|arent|wont|doesnt|dont) (?:work\w*|switch on|turn on|start)|gone off|gone out|went off|out of action|packed up|off again)\b/;
const valid=id=>typeof id==='string'&&Object.hasOwn(prices,id);
const family=id=>id==='heating'||id==='ac';
const trade=id=>id==='electrical'?'electrical':'mechanical';
const unrelated=topic=>topic&&topic!=='electrical'&&topic!=='mechanical';
function property(q){
  const domestic=/\b(domestic|residential|home|house|flat|apartment|bungalow)\b/.test(q);
  const commercial=/\b(commercial|industrial|business|office|warehouse|school|hotel|shop|restaurant|factory)\b/.test(q);
  return domestic===commercial?'':commercial?'commercial':'domestic';
}
function identify(q){
  const ids=[];
  if(/\b(electrical|electrics?|electricians?|electricity|power|lighting|lights?|sockets?|consumer units?|fuse ?box|rcd|breaker|blackout|switchgear|distribution boards?|wiring)\b/.test(q))ids.push('electrical');
  if(/\b(plumb\w*|water leaks?|leaking pipe|pipes?|taps?|toilets?|flood\w*)\b/.test(q))ids.push('plumbing');
  if(/\b(heating|boilers?|gas|radiators?|hot water|no heat)\b/.test(q))ids.push('heating');
  if(/\b(air ?con(?:dition(?:er|ing)?)?|a c|ac|cooling)\b/.test(q))ids.push('ac');
  if(/\b(ventilation|extract(?:ion|ors?)?|ductwork|air handling|ahu)\b/.test(q))ids.push('ventilation');
  if(/\b(pumps?|mechanical plant|plant room)\b/.test(q))ids.push('pumps');
  if(ids.length>1||/\b(heat pumps?|hvac)\b/.test(q))return 'unclear';
  if(!ids.length)return /\b(tripping|fuses?)\b/.test(q)?'electrical':'';
  const id=ids[0],type=property(q);
  return family(id)&&type?type+'-'+id:id;
}
function menu(state,group='',draft=false){
  state.feeChoice=group||'all';
  const kind=group==='ac'?'air conditioning':'heating and gas';
  const options=Object.entries(prices).filter(([id])=>!group||id.endsWith('-'+group))
    .map(([id,r])=>[r.name,(draft?'fault-rate:':'rate:')+id]);
  const question=group?'Is the '+kind+' fault at a home or a commercial property?':
    draft?'Which service do you need for this fault?':'Select a service to see the VAT breakdown.';
  return reply(question+'\nMon–Fri 8am–5pm, including VAT. '+extras,
    [...options,['Out of hours','outside'],call,...(state.call?[cancel]:[['Main menu','home']])],{rateMenu:true});
}
function fees(state,q,action,topic,place,outside){
  const active=state.call;
  const resume=active?[['Continue request','prepare-call'],cancel]:[['Request a call-out','urgent']];
  const selected=action.startsWith('rate:')?action.slice(5):'';
  const previous=state.feeChoice;
  if(action&&!selected&&!['pricing','outside'].includes(action))return;
  const cost=/\b(price\w*|rates?|pricing|cost\w*|how much|how expensive|fees?|charges?|vat|hourly|charging for)\b/.test(q);
  const query=identify(q);
  const type=property(q);
  const materials=/\b(materials?|parts|parking|congestion)\b/.test(q);
  const planned=/\b(planned|install\w*|maintenance|servicing|projects?|renovation|refurb\w*|fit out|rewir\w*|quotes?|replacement|new boiler)\b/.test(q);
  if(!action&&!active&&planned&&!/call ?out/.test(q))return;
  if(!action&&materials&&(cost||/\b(included?|extra|separate|what about|do i pay)\b/.test(q)||/^(materials|parts|parking|congestion charge)$/.test(q))){
    return reply('The first-hour payment covers labour only. '+extras,[pricing,call,...(active?resume:[])]);
  }
  const timeQuestion=outside&&(!active||!['time','review'].includes(active.phase))&&
    (previous||state.rate||/^(?:ooh|out of hours|what about|how about|on (?:saturday|sunday))\b/.test(q));
  if(!action&&!cost&&!payment.test(q)&&!(previous&&(query||type))&&!timeQuestion)return;
  if(!active&&place)state.location=place.toUpperCase();
  state.feeChoice='';
  if(action==='outside'||outside||active?.outside||outsideHours(active?.preference||'')){
    if(active&&(outside||action==='outside'))active.outside=true;
    return reply(outOfHours+' '+extras,[call,...(active?resume:[pricing,['Main menu','home']])]);
  }
  if(action==='pricing'&&!active)return menu(state);
  if(!action&&unrelated(topic)){
    if(!active&&!payment.test(q)&&!/call ?out/.test(q))return;
    return reply('Please contact the office for this service. These rates cover electrical and mechanical call-outs only.',[call,...(active?resume:[['Get a quote','quote']])]);
  }
  const group=family(previous)?previous:active?.rate;
  const inferred=type&&family(group)?type+'-'+group:'';
  const context=active?active.rate:state.rate||(state.service==='electrical'?'electrical':'');
  const id=selected||query||inferred||(topic==='mechanical'?'':context);
  if(active&&valid(active.rate)&&id&&id!==active.rate){
    return reply('That’s a different service from your draft. Would you like to change the fault?',[['Edit fault','change-fault'],...resume,call]);
  }
  if(!valid(id))return menu(state,family(id)?id:'');
  if(active){active.rate=id;active.service=trade(id)}
  else {state.rate=id;state.service=trade(id)}
  return reply(priceAnswer(id),[...resume,call,...(active?[]:[['See all rates','pricing']])],{checkout:true,service:id});
}
export function needsCallout(q,topic){
  const query=q.replace(/emergency lighting|emergency lights|not urgent|not an emergency/g,'');
  return urgent.test(query)||faultTerms.test(query)&&(!!identify(query)||topic==='electrical'||/\b(water|leak\w*|flood\w*)\b/.test(query));
}
// The visitor already chose a fault and explicitly asked to draft a text.
export function beginProblemCall(state,service,problem){
  state.service=service;
  state.call={phase:'site',service,rate:identify(problem.toLowerCase()),problem,site:'',postcode:'',outside:false};
  const prompt=callout(state,'','','prepare-call');
  prompt.text='I’ll draft a call-out text for you to review. For urgent help, call RBS now. If anyone is in immediate danger, call 999.\n\n'+prompt.text;
  return prompt;
}
// Policy questions use the published terms. A reply cannot change an order or take money.
function policyAnswer(q){
  if(/\b(cancell?ations?|refund\w*|no access|aborted visit|cooling off|cancel (?:my |a |an |the |our )?(?:po|purchase order|appointment|order|booking|call ?out|visit|job))\b/.test(q)){
    return reply('Please call the office to change a booking. This chat hasn’t cancelled anything. An agreed charge may cover reasonable, unavoidable costs for a cancellation, no access or an aborted visit. We credit any advance and refund the balance. Your statutory rights apply.',[call,['Cancellations & refunds','/terms/#cancellation'],['Consumer rights','/terms/#consumer']]);
  }
  if(/\b(privacy|personal data|data protection|how long (?:do you |will you )?(?:keep|store|retain)|cookies?)\b/.test(q)){
    return reply('We keep unsuccessful quotes and enquiries for six months after our last contact, unless a legal obligation, dispute or claim requires longer. You can ask the office about your details at any time.',[['Privacy policy','/privacy/'],['Your rights','/privacy/#rights'],call]);
  }
  if(/\b(terms and conditions|terms of service|your terms|booking terms|t and cs)\b/.test(q))
    return reply('Here are our terms for quotes, call-outs and cancellations. The office can explain how they apply to a specific job.',[['Terms & conditions','/terms/'],call]);
  if(/\b(guarantee\w*|promis\w*|reserved?|secure\w*|confirm\w*)\b/.test(q)&&/\b(slot|time|arrival|attendance|appointment|booking)\b/.test(q))
    return reply('We can’t guarantee a requested slot. Existing bookings and overruns can affect arrival. The office checks availability with you. A purchase order or payment alone doesn’t reserve a time.',[call,['Booking terms','/terms/#availability']]);
  if(/\b(fixed quote|binding estimate|is (?:an?|the|your) estimate|estimate (?:change|go up)|quote (?:change|fixed))\b/.test(q))
    return reply('An estimate can change after inspection. A fixed quote covers the agreed work. We’ll explain changes and get your agreement before extra work or costs.',[['Quotes & estimates','/terms/#quotes'],call]);
}
export function callout(state,raw,q,action,place,topic){
  const alert=safety(q);
  if(alert){
    delete state.call;
    state.rate=state.feeChoice='';
    state.step=state.brief=state.location='';
    return alert;
  }
  const active=state.call;
  const code=postcodeIn(raw);
  const outside=outsideHours(raw)||/\b(out of hours|after hours)\b/.test(q);
  const query=q.replace(/emergency lighting|emergency lights|not urgent|not an emergency/g,'');
  const detected=action?'':identify(query);
  const picking=active?.phase==='trade';
  const type=property(q);
  const chosen=action.startsWith('fault-rate:')?action.slice('fault-rate:'.length):
    picking&&!action&&(detected||(type&&family(active.rate)?type+'-'+active.rate:''));
  if(picking&&valid(chosen)){
    active.rate=chosen;
    active.service=trade(chosen);
    action='prepare-call';
  }
  const fault=faultTerms.test(query)&&!action;
  const urgentFault=fault&&needsCallout(q,topic);
  if(!action&&!active&&!urgentFault&&state.step!=='brief'){
    const policy=policyAnswer(q);
    if(policy)return policy;
  }
  if(!urgentFault||active){
    const answer=fees(state,q,action,topic,place,outside);
    if(answer)return answer;
  }
  state.feeChoice='';
  if(!active&&action!=='urgent'&&!urgentFault&&!urgent.test(query)){
    if(action==='home'||action==='quote'||topic)state.rate='';
    return;
  }
  if(unrelated(topic)&&!action&&(urgentFault||urgent.test(query)||active?.phase==='fault')){
    return reply('We take urgent electrical and mechanical requests here. Please call the office about this issue.',[call,...(active?[cancel]:[['Get a quote','quote']])]);
  }
  if(active&&(action==='cancel-call'||/^(?:no(?: thanks)?|cancel|stop|never mind|start over|menu)$/.test(q))){
    delete state.call;
    state.rate='';
    return reply('I’ve cleared the draft. Nothing was sent from this chat. What else can I help with?',[call,['Main menu','home']]);
  }
  if(!active){
    state.step='';
    const site=code||place?.toUpperCase()||state.location||'';
    // The location already has its own editable field in the text.
    const summary=place ? raw.replace(new RegExp('\\s+(?:at|in|near)\\s+'+place+'[.!?]*$','i'),'') : raw;
    const rate=detected||(action==='urgent'?state.rate:'')||'';
    state.call={phase:'offer',problem:fault&&summary.length<=240?summary:'',site,rate,service:rate?trade(rate):topic||state.service,outside};
    setSite(state.call,site);
    const ack=site?'I’ve got the location as '+site+'. ':'';
    return reply(ack+'For urgent help, call our 24/7 team now on 07762 014724. If anyone is in danger, call 999.\n\nWould you like me to draft a text asking RBS to confirm a call-out?',[call,offer,pricing,['No thanks','cancel-call']]);
  }
  const postcodePrompt=message=>reply(message,[['Keep current location','keep-site'],call,cancel],{postcode:true});
  if(action==='postcode'){
    active.phase='postcode';
    return postcodePrompt('What’s the full UK postcode for the site? No street address needed.');
  }
  const timePrompt=()=>reply('When would you prefer us to attend? For example, Monday at 10am. I’ll add your preference to the text. Existing bookings and overruns mean we can’t guarantee a slot. Our office will confirm availability.',[['No preference','clear-time'],call,cancel],{time:true});
  if(action==='time'){
    active.phase='time';
    return timePrompt();
  }
  if(action==='clear-time')active.preference='';
  else if(!action&&(active.phase==='time'||(active.phase==='review'&&/\b(tomorrow|today|monday|tuesday|wednesday|thursday|friday|saturday|sunday|tonight|\d{1,2} ?[ap]m)\b/.test(q)))){
    if(raw.length>70||/\b(booked|confirmed|sent yet|available|availability)\b/.test(q))return timePrompt();
    active.preference=raw;
  }
  else if(action==='change-fault'){
    active.problem=active.rate=active.service=state.rate='';
  }
  else if(picking&&!action){
    if(detected)active.rate=detected;
    return menu(state,family(active.rate)?active.rate:'',true);
  }
  else if(action==='change-site')setSite(active,'');
  else if(active.phase==='postcode'&&action!=='keep-site'){
    if(!code)return postcodePrompt('Please enter the full site postcode or keep the location you already gave me.');
    if(/^[a-z]{1,2}\d[\da-z]?$/i.test(active.site))active.site='';
    active.postcode=code;
  }
  else if(active.phase==='review'&&code){
    setSite(active,code);
  }
  else if(/\b(?:when can|how long|booked|confirmed|sent yet)\b/.test(q)){
    return reply('Only the team can confirm a time and price. This chat hasn’t sent a request or booked a visit. For urgent help, call now. Shall we continue with the text?',[call,['Continue','prepare-call'],cancel]);
  }else if(!action&&!/^(yes|please|ok|okay|yeah|sure|yep|go ahead|yes please|please do|send it|text me)$/.test(q)){
    if(active.phase==='site'||(place&&q===place)||(active.phase==='offer'&&!fault&&place)){
      if(raw.length>70)return reply('Just a town or postcode is enough. Please leave out the full address.',[call,cancel]);
      setSite(active,place&&!code?place.toUpperCase():raw);
    }else if(active.phase==='review'){
      return reply('You can change the fault or location below. Open the draft in Messages and tap Send yourself. Only RBS can confirm attendance.',[call,['Review text','prepare-call'],cancel]);
    }else{
      if(raw.length>240)return reply('Can you sum up the fault in one short sentence?',[call,cancel]);
      active.problem=raw;
      if(detected){
        const retain=family(detected)&&active.rate?.endsWith('-'+detected);
        if(!retain)active.rate=detected;
        active.service=trade(active.rate);
      }
      if(outside)active.outside=true;
      if(place)setSite(active,place.toUpperCase());
    }
  }
  if(!active.problem){
    active.phase='fault';
    return reply('What’s happened at the property? Please give a brief job description, including where the fault is and any access or safety concerns. Please don’t investigate it yourself or share entry codes.',[call,pricing,cancel]);
  }
  if(!active.site&&!active.postcode){
    active.phase='site';
    return reply('Where do you need the engineer? Enter the site postcode or town, please.',[call,pricing,cancel],{site:true});
  }
  const outOfHoursVisit=active.outside||outsideHours(active.preference||'');
  if(!valid(active.rate)&&!(outOfHoursVisit&&family(active.rate))){
    if(outOfHoursVisit)return reply(outOfHours+' '+extras,[call,cancel]);
    active.phase='trade';
    return menu(state,family(active.rate)?active.rate:'',true);
  }
  active.phase='review';
  const location=[active.site,active.postcode].filter(Boolean).join(', ');
  const when=active.preference?'\nPreferred time (please confirm): '+active.preference:'';
  const serviceName=prices[active.rate]?.name||(active.rate==='heating'?'Heating & gas':'Air conditioning');
  const draft='Hi RBS, I need an urgent call-out.\nService: '+serviceName+'\nSite: '+location+'\nIssue: '+active.problem+when+'\nPlease call me on this number to confirm availability and the fee.';
  return reply('Review your text in Messages and tap Send. No visit is booked yet. For urgent help, call now.',
    [['Open Messages','sms'],call,[active.postcode?'Edit postcode':'Add postcode','postcode'],[when?'Edit time':'Add preferred time','time'],['Copy text','copy-sms'],['Edit fault','change-fault'],['Edit location','change-site'],cancel],{draft,service:active.rate,outside:outOfHoursVisit});
}
