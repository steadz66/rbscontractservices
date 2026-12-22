// Keep survey answers on the visitor's device until they choose to send the email.
import {safety,postcodeIn,needsCallout} from './reception.mjs';
const requests={
 maintenance:['a maintenance survey','Which systems need cover?',['All building services','Heating and cooling','Electrical systems']],
 electrical:['electrical fault finding','Which part of the installation needs attention?',['Power','Lighting','Distribution board']],
 mechanical:['a heating and cooling visit','What would you like us to look at?',['Heating','Cooling','Ventilation']],
 energy:['an energy review','Where have you noticed high usage?',['After hours','Heating and cooling','Lighting','Not sure yet']],
 'fire-security':['a fire safety review','What needs checking? Please leave out access codes.',['Fire alarm','Smoke vents','Service records']],
 'fit-out':['an office fit-out','What stage is your project at?',['Planning','Ready for pricing','Work under way']]
};
const form=['Open quote form','handoff'];
const skip=['Skip','lead-skip'];
const call=['Call RBS now','tel:+447762014724'];
const step=(key,label,text,options=[])=>({key,label,text,options});
function questions(id,issue){
 const [,question,choices]=requests[id];
 return [
  step('building','Building','What type of building is it?',['Office','Retail','Industrial','Residential','Mixed use']),
  step('location','Location','Which town or postcode is the site in? No street address needed.'),
  ...(issue&&['mechanical','fire-security'].includes(id)?[]:[step('scope','Scope',question,choices)]),
  ...(id==='maintenance'?[step('cover','Current cover','Do you already have a maintenance provider?',['Yes','No','In-house team','Not sure']),
  step('renewal','Contract ends','When does your current contract end? An approximate date is fine.',['Within 3 months','3–6 months','More than 6 months','Not sure'])]:[]),
  step('time','Preferred timing',id==='maintenance'?'When would you like us to visit for a survey?':'When would you like the team to follow up?',['This week','Next week','Flexible'])
 ];
}
function next(s){
 const lead=s.enquiry;
 s.location=lead.answers.location||'';
 const notes=lead.steps.filter(q=>q.key!=='location'&&lead.answers[q.key]).map(q=>q.label+': '+lead.answers[q.key]);
 s.brief=['Please contact me about '+requests[s.service][0]+'.',lead.issue?'Issue: '+lead.issue:'',...notes].filter(Boolean).join('\n');
 const question=lead.steps[lead.index];
 if(!question){
  s.step='review';
  return {review:true,text:[s.brief,s.location?'Site: '+s.location:'','\nOpen the form to review and email your request. Nothing has been sent or booked.'].filter(Boolean).join('\n'),
   options:[form,['Change answers','lead-again'],call]};
 }
 const first=!lead.index;
 const intro=first?'I’ll help you request '+requests[s.service][0]+'. '+(['electrical','mechanical'].includes(s.service)?'If this is urgent, call now. ':'')+'\n\n':'';
 const options=question.options.map(label=>[label,'lead-answer']);
 if(first&&['electrical','mechanical'].includes(s.service))options.unshift(call,['Urgent call-out','urgent']);
 return {text:intro+question.text,options:[...options,skip,form],site:question.key==='location'};
}
export function beginEnquiry(s,id,issue=''){
 if(!Object.hasOwn(requests,id))return;
 s.step='enquiry';s.service=id;s.location=s.brief='';
 delete s.call;delete s.feeChoice;
 s.enquiry={issue,steps:questions(id,issue),index:0,answers:{}};
 return next(s);
}
export function enquiry(s,raw,q,action){
 if(!s.enquiry)return;
 const warning=safety(q);
 if(warning){
  delete s.enquiry;s.location=s.step=s.brief='';
  return warning;
 }
 if(action==='lead-again')return beginEnquiry(s,s.service,s.enquiry.issue);
 if(!action&&/^(cancel|stop|start over|menu|never mind)$/.test(q)){
  delete s.enquiry;s.location=s.step=s.brief='';
  return {text:'I’ve cleared your enquiry. Nothing was sent.',options:[['Main menu','home']]};
 }
 if(s.step!=='enquiry'||(action&& !action.startsWith('lead-'))||
    (!action&&needsCallout(q))){
  delete s.enquiry;s.step=s.brief='';return;
 }
 const lead=s.enquiry,field=lead.steps[lead.index];
 if(!action&&(/\?$/.test(raw)||/^(how (much|soon)|can i|are you|do you|what is)\b/.test(q))){
  return {text:'The office can answer that on 07762 014724. You can also add your question in the quote form.\n\n'+field.text,options:[form,call,skip]};
 }
 if(action!=='lead-skip'){
  const max=field.key==='location'?70:95;
  if(raw.length>max||!raw||/@|(?:\d[\s+-]*){7}/.test(raw))return {text:'Please keep it to '+max+' characters and leave out contact or payment details. '+field.text,options:[skip,form]};
  const code=postcodeIn(raw);
  lead.answers[field.key]=field.key==='location'&&code&&q.replaceAll(' ','')===code.toLowerCase().replace(' ','')?code:raw;
 }
 lead.index++;
 if(field.key==='cover'&&!/^(yes|we do|we have|external|yep)\b/.test(q))lead.index++;
 return next(s);
}
