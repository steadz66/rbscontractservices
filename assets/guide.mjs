import {enquiry} from './enquiry.mjs';
import {callout,pricing} from './reception.mjs';
// Handle bookings, fees, safety and structured actions before general conversation.
import {services} from './catalogue.mjs';

const clean = s => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const servicePatterns = {
  'fit-out': /\b(?:fit ?outs?|cat(?:egory)? [ab]|refurb\w*|tenant works|office layout|office refit|office renovation|shell and core|partitions?)\b/,
  'fire-security': /\b(?:fire|security|alarms?|cctv|access control|smoke|intruder|aovs?|extinguishers?|cameras?|door entry)\b/,
  energy: /\b(?:energy|solar|pv|ev|vehicle charg\w*|car charg\w*|leds?|bms|sustainab\w*|renewables?|carbon|electricity bills?)\b/,
  electrical: /\b(?:electric\w*|rewir\w*|cables?|lighting|lights?|lutron|switchgear|consumer units?|distribution boards?|sockets?|fuse ?box\w*|power|tripping|wiring|containment|eicr|pat testing)\b/,
  mechanical: /\b(?:mechanic\w*|hvac|air ?con\w*|ac|ventilation|duct\w*|boilers?|heating|cooling|pumps?|chillers?|vrf|vrv|radiators?|plant rooms?|heat pumps?|overheating|too hot|too cold)\b/,
  maintenance: /\b(?:ppm|maint\w*|servicing|asset\w*|sfg ?20|facilities|fm|upkeep|service contracts?)\b/
};
const summaries = {
  mechanical:'Our mechanical team installs and maintains commercial heating, air conditioning and ventilation. We also handle boiler repairs, chillers, pumps, ductwork and selected domestic heating work.',
  electrical:'RBS designs, installs and maintains power and lighting systems. Our work includes low-voltage distribution, switchgear, emergency lighting tests and Lutron controls. We also take on selected domestic electrical work.',
  maintenance:'We offer planned preventative maintenance (PPM), from asset registers and condition reports to scheduled visits based on SFG20 guidance. Emergency call-out support is also available.',
  'fire-security':'Our team installs and maintains fire alarms, CCTV, access controls and intruder alarms. We also look after automatic opening vents and fire extinguishers.',
  energy:'We carry out energy audits, LED and controls upgrades, solar PV installations and EV charging work. An audit can help you decide where to start.',
  'fit-out':'We coordinate heating, ventilation, lighting and power for London office fit-outs, from Cat A landlord works to Cat B tenant layouts.'
};
const county = /\b(london|greater london|kent|essex|surrey|hertfordshire|herts|m25|city of london|canary wharf|stratford london|chelmsford|colchester|brentwood|basildon|maidstone|dartford|seven oaks|sevenoaks|guildford|woking|watford|st albans|stevenage|croydon|westminster|camden|hackney|islington|tooting|fulham|kensington|chelsea|shoreditch|soho|brixton|greenwich|bromley|barking|dagenham|barnet|bexley|brent|ealing|enfield|hammersmith|haringey|harrow|havering|hillingdon|hounslow|kingston upon thames|lambeth|lewisham|merton|newham|redbridge|richmond upon thames|southwark|sutton|tower hamlets|waltham forest|wandsworth|wembley|ilford|wimbledon|romford)\b/;
const londonPost = /\b(?:ec|wc|sw|se|nw|e|w|n)\d{1,2}[a-z]?(?: ?\d[a-z]{2})?\b/;
const postcode = /\b[a-z]{1,2}\d{1,2}[a-z]?(?: ?\d[a-z]{2})?\b/;
const residential = /\b(domestic|residential|homes?(?! counties)|houses?|flats?|apartments?|bungalows?|homeowners?|households?|private property)\b/;
const commercialOnly = /\b(only|just|exclusively)\b.*\b(commercial|industrial|businesses|offices)\b|\b(commercial|industrial|businesses|offices)(?: work| properties| buildings| jobs| projects)? (only|exclusively)\b/;
const coverage = 'RBS covers London and the M25, plus Essex, Kent, Surrey and Hertfordshire.';
const phone = ['Call 07762 014724','tel:+447762014724'];
const mail = ['Email RBS','mailto:enquiries@rbscontractservices.co.uk'];
const human = ['Contact the team','/contact/'];
const start = ['Get a quote','quote'];
const explore = ['Explore services','services'];
const area = ['Check my area','area'];
const urgent = ['Urgent call-out','urgent'];
const again = ['Other questions','home'];
const list = Object.entries(services).map(([id,s])=>[s.name,'pick:'+id]);
const out = (text,options=[])=>({text,options});
const handoff = ['Open quote form','handoff'];
const details = id => [services[id].name,'/services/'+id+'/'];
const fallback = 'I can’t confirm that from our service information. The RBS team can check it for you on 07762 014724 or at enquiries@rbscontractservices.co.uk.';
export function newChat(path='') {
  const id = Object.keys(services).find(k=>path==='/services/'+k+'/'||path==='/services/'+k+'/emergency/') || '';
  return {service:id,step:'',location:'',brief:''};
}
export function greeting(state){
  const topic=Object.hasOwn(services,state.service)?state.service:null;
  return topic ? out('Hi, I’m the RBS assistant. What would you like to know about '+services[topic].name.toLowerCase()+'?',[['What’s included?','scope'],area,start,urgent,pricing])
    :out('Hi, welcome to RBS. What’s happening at your property?',[explore,area,start,urgent,pricing]);
}
function showService(state,id){
  if(id!==state.service)state.brief='';
  state.service=id;
  state.step='';
  const s=services[id];
  return {...out(summaries[id], [details(id),start,[s.question,'faq']]),converse:true};
}
function quote(state){
  if(!state.service){
    state.step='service';
    return out('Which service do you need a quote for?', [...list,['Several or unsure','pick:other']]);
  }
  if(!state.location){
    state.step='site';
    return out('Where is the project? A town or postcode district is enough. Please leave out the street address.',[['Skip location','skip'],['Change service','change']]);
  }
  return brief(state);
}
function brief(state,prefix=''){
  state.step='brief';
  const s=services[state.service];
  return out(prefix+'What work do you need? '+ (s?s.brief.split('. ')[0]+'.':'Describe the building and your preferred timing.')+' You can edit this before sending.',[handoff]);
}
function coverageResult(state,place){
  const known=county.test(place)||londonPost.test(place);
  return out((known?'That looks within our usual service area. ':'Please check that location with our team before making plans. ')+coverage+' The team confirms availability for each site.',[known?start:phone,['View coverage','/about/#coverage'],known?phone:mail]);
}
function select(state,id){
  if(state.step==='service'){
    state.service=id;
    return quote(state);
  }
  return showService(state,id);
}
export function respond(state,message,action=''){
  const raw=message.trim();
  const q=clean(raw);
  const lead=enquiry(state,raw,q,action);
  if(lead)return lead;
  const known=Object.hasOwn(services,state.service)?state.service:'';
  const topic=Object.keys(servicePatterns).find(k=>servicePatterns[k].test(q));
  const id=topic||known;
  const found=county.test(q)||londonPost.test(q);
  const place=q.match(postcode)?.[0]||q.match(county)?.[0];
  const previous=state.step;
  const priority=callout(state,raw,q,action,place,topic);
  if(priority)return priority;
  if(!action && previous!=='brief' && /\b(book|arrange|schedule|request|need|looking for|come out|send someone|send an? (engineer|electrician))\b/.test(q) &&
     /\b(visit|appointment|electrician|engineer|come out|send someone)\b/.test(q)){
    state.service=topic||known;
    state.location=place?.toUpperCase()||state.location;
    state.step='visit';
    return out('Is this an urgent fault or would you like a quote for planned work? The team confirms attendance.',[urgent,start,pricing,phone]);
  }
  if(previous==='visit'&&!action&&/\b(planned|routine|not urgent|not an emergency|can wait)\b/.test(q))return quote(state);
  if(action==='home'||/^(hi|hello|hey|good (morning|afternoon|evening)|start over|menu|help|other questions)( there| rbs)?$/.test(q)){
    state.step='';return greeting(state);
  }
  if(action==='change'){state.service='';state.brief='';state.step='service';return quote(state);}
  if(action==='skip')return brief(state);
  if(action==='quote')return quote(state);
  if(action==='faq'&&known)return out(services[known].answer,[details(known),start,again]);
  if(action==='scope'&&known)return showService(state,known);
  if(action.startsWith('pick:'))return select(state,action.slice(5));
  if(action==='area'||(!place&&/^(?:which|what) areas|^where do you (work|cover|operate)|^coverage$|^check my area$/.test(q))){
    state.step='area';return out(coverage+' Which town or postcode district should I check?',[['View coverage','/about/#coverage'],start]);
  }
  if(action==='services'||/^(?:what |what kind of |what type of |what types of |which |your |all |explore |show me )?(?:services?|what do you do|what can you do|how can you help)(?: do you (offer|provide|cover|have))?$/.test(q)){
    state.step='';return out('We look after six areas of building services. Which would you like to explore?',list);
  }
  if(/\b(diy|step by step|how (do|can|should) i (?:fix|repair|reset|install|wire|bypass|replace|test|disable|isolate|connect)|which wire|bypass|wire a|live electrics?)\b/.test(q))return out('I can help arrange an enquiry, but I can’t guide you through electrical or gas work. Please contact a qualified engineer. If there’s immediate danger, move away and call 999.',[phone,human]);
  if(/\b(phone|telephone|number to call|contact|email|e mail|call me|call back|callback|speak|human|talk to|real person|someone|whatsapp)\b/.test(q)){
    state.step='';return out('Call RBS on 07762 014724 or email enquiries@rbscontractservices.co.uk. For a callback, include your number and a suitable time in your email. This chat can’t notify the team.',[phone,mail,human]);
  }
  if(/\b(office address|where are you (?:based|located)|where is rbs|address|where are you$|head office|location of rbs)\b/.test(q)){
    state.step='';return out('Our London office is at 86–90 Paul Street, London EC2A 4NE. '+coverage,[area,human]);
  }
  if(/\b(book\w*|availability|available|when can|how soon|how long (?:will|does|to|until)|tomorrow|today|weekends?|hours|opening times?)\b/.test(q)&&previous!=='brief'){
    state.step='';return out('The team confirms dates and lead times directly. Call 07762 014724 with your location and the work you need. Emergency support is available 24/7.',[phone,start]);
  }
  const asksAboutHomes=residential.test(q)||commercialOnly.test(q);
  if(((!asksAboutHomes&&/\bjobs\b/.test(q))||/\b(insurance|insured|certificate number|registration number|references|reviews|warrant\w*|hiring|apprentice\w*|pat testing|eicr|finance|discount|guarantee\w*)\b/.test(q))&&previous!=='brief')return out(fallback,[phone,mail]);
  if(/\b(accredit\w*|niceic|gas safe|iso|qualifi\w*|certified|certification|registered)\b/.test(q)){
    state.step='';return out('RBS lists NICEIC approved contractor status, Gas Safe registration, Lutron accreditation and ISO 9001 quality management. Ask our team for current certificates or registration details for your project.',[mail,['About RBS','/about/']]);
  }
  if(/\b(how much|price\w*|pricing|cost\w*|rates?|charge|charges|free quote|free estimate|ballpark|day rate)\b/.test(q)){
    state.step='';if(topic)state.service=topic;
    return out('The team prices each job based on the scope, site access and timing. I don’t have a confirmed rate or a price list. '+(id?services[id].brief:'A short description and a town or postcode will help them quote.'),[start,phone]);
  }
  if(/\b(quote|quotation|estimate|enquiry|proposal|tender)\b/.test(q)&&previous!=='brief'){
    if(topic)state.service=topic;
    if(place)state.location=place.toUpperCase();
    if(id&&/\b(need|information|details|what to send)\b/.test(q)&&/\b(what|which|information|details)\b/.test(q))return out(services[id].brief,[start,phone]);
    return quote(state);
  }
  if(previous==='brief'&&!raw.includes('?')){
    state.brief=raw;state.step='';
    return out('Your project notes are ready. Open the quote form to review them, add your name and send the draft through your email app. Nothing has been sent yet.',[handoff,['Change details','skip']]);
  }
  if(previous==='site'&&!topic&&!raw.includes('?')){
    if(raw.length>70)return out('Please use a town or short postcode district only.',[['Skip location','skip']]);
    state.location=raw;
    return brief(state,found?'That looks within our usual service area. ':'Our team will need to confirm coverage. ');
  }
  if(previous==='service'&&topic)return select(state,topic);
  if(asksAboutHomes){
    state.step='';
    if(place)state.location=place.toUpperCase();
    if(topic)state.service=topic;
    const intro='Most of our work is commercial and industrial. We also take on selected domestic heating and electrical jobs.';
    const check=place&&postcode.test(place)
      ? 'Please include a short description so the office can check the job at '+place.toUpperCase()+'.'
      : 'Give the office your postcode and a short description so they can confirm whether we can help.';
    return out(intro+' '+check,[start,phone]);
  }
  if(previous==='area'||place||/\b(cover\w*|area|operate in|work in(?! homes| houses| offices| flats)|travel to|come to|service in|based in|visit)\b/.test(q)){
    state.step='';
    if(place)state.location=place.toUpperCase();
    if(topic){state.service=topic;const r=coverageResult(state,q);r.text=summaries[topic]+' '+r.text;return r;}
    return coverageResult(state,q);
  }
  if(/\b(about rbs|who are you|how long (?:in business|have you)|experience|company history|about your company)\b/.test(q))return out('RBS Contract Services Ltd is a London mechanical and electrical contractor. Its engineers bring over 25 years of hands-on experience. I’m an automated guide to the services on this site.',[['About RBS','/about/'],explore]);
  if(/^(thanks|thank you|cheers|great|perfect|bye|goodbye|ok|okay)( so much| mate| very much)?$/.test(q))return out('You’re welcome. If you need anything else, ask here or contact the RBS team.',[again,human]);
  if(previous==='service'&&/unsure|several|multiple|not sure|other/.test(q))return select(state,'other');
  const faqTerms={
    electrical:/new layout|new floor|reprogram|partition/,
    mechanical:/in use|occupied|still open|while open/,
    maintenance:/without an? (?:up to date )?asset register|no asset register/,
    'fit-out':/cat a|cat b|difference/,
    energy:/data for|energy audit data|readings/,
    'fire-security':/existing alarm|existing panel/
  };
  if(id&&(faqTerms[id].test(q)||q===clean(services[id].question))){
    state.service=id;state.step='';
    return out(services[id].answer,[details(id),start]);
  }
  if(/\b(m e|m and e|mechanical and electrical)\b/.test(q))return out('M&E means mechanical and electrical. RBS coordinates both, from heating and ventilation to power distribution and lighting.',[...list.slice(0,2),start]);
  if(topic)return showService(state,topic);
  if(/\b(industria\w*|commercial|offices?|warehouses?|property managers?|facilities managers?)\b/.test(q))
    return {text:'We mainly work on commercial and industrial buildings. We also take on selected domestic heating and electrical jobs. Which service do you need?',options:[explore,area,start],converse:true};
  if(known&&/\b(include\w*|scope|what else|tell me more|types|examples|more details)\b/.test(q))return out('Our '+services[known].name.toLowerCase()+' work includes\n• '+services[known].scope.join('\n• '),[details(known),start]);
  return {...out(fallback,[human,explore,area]),converse:true};
}
