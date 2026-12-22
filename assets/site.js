'use strict';
document.documentElement.classList.add('js');
const el = id => document.getElementById(id);
const toggle = el('toggle'), nav = el('nav'), serviceToggle = el('service-toggle'), dropdown = el('dropdown');

const masthead=document.querySelector('header');
function updateHeader(){
  masthead.classList.toggle('scrolled',window.scrollY>12);
}
updateHeader();
window.addEventListener('scroll',updateHeader,{passive:true});
window.addEventListener('pageshow',updateHeader);

function setServices(open) {
  serviceToggle.setAttribute('aria-expanded', String(open));
  dropdown.hidden = !open;
}
function setNav(open) {
  toggle.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
  if (!open) setServices(false);
}
toggle.onclick = () => {
  const open = !nav.classList.contains('open');
  setNav(open);
  if (open) nav.querySelector('a').focus({preventScroll:true});
};
serviceToggle.onclick = () => setServices(dropdown.hidden);
document.addEventListener('click', e => {
  if (!e.target.closest('.has-sub')) setServices(false);
  if (!e.target.closest('header') || e.target.closest('a')) setNav(false);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!dropdown.hidden) {setServices(false); serviceToggle.focus();}
  else if (nav.classList.contains('open')) {setNav(false); toggle.focus();}
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('.has-sub')) setServices(false);
  if (!e.target.closest('header')) setNav(false);
});
window.matchMedia('(max-width:800px)').addEventListener('change', () => setNav(false));

if (el('motion')) {
  const motion = el('motion');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const format = new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',timeZoneName:'short'});
  const clock = () => {el('local').textContent = format.format(new Date());};
  clock();
  setInterval(clock, 30000);
  let paused = false;
  try {paused = localStorage.getItem('rbs-paused') === 'true';} catch {}
  function setMotion() {
    document.body.classList.toggle('paused',paused);
    motion.hidden = reduced.matches;
    motion.title = paused ? 'Play animation' : 'Pause animation';
    motion.setAttribute('aria-label',motion.title);
  }
  setMotion();
  reduced.addEventListener('change',setMotion);
  motion.onclick = () => {
    paused = !paused;
    setMotion();
    try {localStorage.setItem('rbs-paused',String(paused));} catch {}
  };
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (!paused && !reduced.matches) entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    },{threshold:0.06});
    document.querySelectorAll('.reveal').forEach(item => observer.observe(item));
  }
}

const form = el('brief');
if (form) {
  const fields = form.elements, feedback = el('feedback'), prepared = el('prepared');
  const requested = new URLSearchParams(location.search).get('service');
  if (Array.from(fields.service.options).some(option => option.value === requested)) fields.service.value = requested;
  const result = el('quote-result');
  const mailto = result.querySelector('a').href;
  const hint = el('service-hint');
  const count = el('detail-count');
  function updateGuidance(){
    const suggestion = fields.service.selectedOptions[0].dataset.hint ||
      'Describe your building, the work you need and your preferred dates.';
    if (hint.textContent !== suggestion) hint.textContent = suggestion;
    count.textContent = fields.details.value.length + ' / ' + fields.details.maxLength;
  }
  updateGuidance();
  window.addEventListener('pageshow', updateGuidance);
  function showResult(text){
    result.hidden = false;
    feedback.textContent = text;
    const target = prepared.hidden ? result : prepared;
    target.scrollIntoView({block:'nearest'});
  }
  function message(){
    const service = fields.service.selectedOptions[0].textContent;
    const subject = 'Quote request – ' + service;
    const body = ['Hello RBS,','','I would like a quote for the following work.','Service: '+service,'Site: '+fields.site.value.trim(),'',fields.details.value.trim(),'','Thank you,',fields.customer.value.trim()].join('\r\n');
    return {subject,body};
  }
  function validate(){
    fields.details.setCustomValidity(fields.details.value.trim() ? '' : 'Please describe the work.');
    return form.reportValidity();
  }
  form.oninput = () => {
    fields.details.setCustomValidity('');
    updateGuidance();
    result.hidden = true;
    feedback.textContent = '';
    prepared.hidden = true;
  };
  form.onsubmit = e => {
    e.preventDefault();
    if (!validate()) return;
    const {subject,body} = message();
    showResult('Send the draft in your email app. If it didn’t open, copy your brief and email it to');
    location.href = mailto+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  };
  form.querySelector('.copy-btn').onclick = async () => {
    if (!validate()) return;
    const {body} = message();
    try {
      await navigator.clipboard.writeText(body);
      prepared.hidden = true;
      showResult('Brief copied. Paste it into an email and send it to');
    } catch {
      prepared.value = body;
      prepared.hidden = false;
      prepared.focus({preventScroll:true});
      prepared.select();
      showResult('Copy the selected brief and email it to');
    }
  };
  form.hidden = false;
}
