'use strict';
const plans = {
  map: {
    name:'Register map check', models:1, points:5,
    purpose:'Find gaps in a single register map.',
    limit:'One map revision · Up to 5 points',
    outputs:'Normalized CSV and an issue list for the supplied map.',
    acceptance:'Account for each input point with a normalized row or an explicit issue. Check offsets, widths and overlaps.',
    needed:'Sanitized map with point names, function codes, address convention, types, byte order, scale and units.'
  },
  profile: {
    name:'Device profile', models:1, points:5,
    purpose:'Trace decoded values to the device manual.',
    limit:'One model and configuration · Up to 5 points',
    outputs:'Reviewed map, cited evidence and worked examples with reference bytes and expected readings.',
    acceptance:'Decode each point using the documented order and scale. Match the independent expected reading and unit. Missing or conflicting evidence blocks release. Assumptions cannot replace evidence.',
    needed:'Map, matching manual revision and one configuration per model. For each point, cite the page or section and decoding basis. Before simulation, record the reference bytes, independent expected reading, unit and source.'
  },
  suite: {
    name:'RTU regression suite', models:1, points:10,
    purpose:'Check how a parser handles valid and faulty replies.',
    limit:'One model and configuration · Up to 10 points',
    outputs:'Sourced profile, reference evidence, positive and negative RTU cases and an offline verifier.',
    acceptance:'Replay every case. Match each independent expected reading or reject the reply for the agreed reason. Missing or conflicting evidence blocks release. Assumptions cannot replace evidence.',
    needed:'Map, matching manual revision and one configuration per model. For each point, cite the page or section and decoding basis. Before simulation, record the reference bytes, independent expected reading, unit and source. Specify expected parser behavior.'
  },
  fleet: {
    name:'Fleet comparison', models:3, points:5,
    purpose:'Compare equivalent points across models.',
    limit:'2–3 models · Up to 5 points per model',
    outputs:'Individual profiles with reference evidence and a cross-model comparison by point name.',
    acceptance:'Verify each reading against its independent reference. Flag missing points, different encodings and incompatible units. Missing or conflicting evidence blocks release. Assumptions cannot replace evidence.',
    needed:'Map, matching manual revision and one configuration per model. For each point, cite the page or section and decoding basis. Before simulation, record the reference bytes, independent expected reading, unit and source. Identify shared point names.'
  },
  custom: {
    name:'Custom feasibility review',
    purpose:'Define a milestone for a larger offline project.',
    limit:'One written feasibility milestone',
    outputs:'Feasibility note with assumptions, open questions and a proposed test plan.',
    acceptance:'Record a decision for each agreed question, the evidence still needed and a check for the next milestone.',
    needed:'Sanitized inventory, constraints and one decision to support. Implementation is outside this milestone.'
  }
};
const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const requested = query.get('plan');
let plan = Object.hasOwn(plans,requested) ? requested : 'map';
const slug = query.get('model') || '';
if (/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/.test(slug)) $('model').value = slug;
const sections = [...document.querySelectorAll('section')];
const steps = [...$('steps').children];
const exclusions = 'Offline only. No field writes, device access, commissioning, certification or hardware verification.';
const ready = 'Ready for discussion';
const radios = {};
let brief, content, step = 0;
function node(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
for (const [key, p] of Object.entries(plans)) {
  const label = node('label','');
  label.className = 'option';
  const input = radios[key] = document.createElement('input');
  input.type = 'radio';
  input.name = 'plan';
  input.value = key;
  input.checked = key === plan;
  input.onchange = () => { plan = key; render(); };
  const body = node('span','');
  body.append(node('strong',p.name),node('small',p.purpose));
  label.append(input,body,node('b',p.points ? '≤ '+p.points+' pts' : 'Open'));
  $('plans').append(label);
}
const services = {bench:'Offline bench setup',modbus:'Two-map review'};
const separateTerms = 'The original plan terms do not apply. Confirm scope and deliverables separately.';
const captureReasons = {
  tcp:'The regression suite covers synthetic RTU replies only. TCP or mixed captures need individual scoping.',
  fault:'Synthetic RTU tests cannot establish why a saved exchange failed. Troubleshooting needs individual scoping.'
};
function qualify(p, models, points) {
  const type = $('format').value;
  const source = $('source').value;
  if(type === 'live') return ['Outside scope','Live access, field writes and certification cannot be handled here.'];
  if(type === 'bench') return ['Separate review','Simulated writes need a separate bench test plan.',null,'bench'];
  if(type === 'compare') return ['Separate review','Compare two revisions separately, tracking added, removed and changed points.',null,'modbus'];
  if(!models || !points) return ['Incomplete','Enter integer counts from 1 to 999.'];
  if(plan !== 'custom' && captureReasons[type]) return ['Review scope',captureReasons[type],'custom'];
  if(plan === 'fleet' && models < 2) return ['Review scope','Comparison requires at least two models.',points <= 5 ? 'profile' : points <= 10 ? 'suite' : 'custom'];
  if(plan !== 'custom') {
    if(type === 'other') return ['Review scope','Nonstandard encoding or dynamic scaling needs a feasibility review.','custom'];
    if(models > p.models || points > p.points) {
      const route = models > 1 && models <= 3 && points <= 5 && plan !== 'suite' ? 'fleet' : 'custom';
      return ['Review scope','Counts exceed the selected limits. Check the alternative deliverables before switching.',route];
    }
  }
  const gaps = [];
  if(!$('rights').checked) gaps.push('Confirm permission to share sanitized inputs.');
  if(source === 'unknown') gaps.push('Prepare a sanitized map or inventory.');
  if(source === 'map' && !['map','custom'].includes(plan)) gaps.push('Identify the matching manual revision and page or section.');
  if(type === 'unknown' && plan !== 'custom') gaps.push('Confirm encoding and scale.');
  if(gaps.length) return ['Missing inputs',gaps.join(' ')];
  return plan === 'custom' ? ['Individual scoping','Agree on one decision and evidence requirements before starting.'] :
    [ready,'The selected scope fits the declared counts. Evidence still needs human review.'];
}
function count(id) {
  return $(id).validity.valid ? $(id).valueAsNumber : null;
}
function render() {
  const p = plans[plan];
  const models = count('models'), points = count('points');
  const [status,reason,route,service] = qualify(p,models,points);
  const destination = services[service];
  const showService = step > 0 && !!destination;
  const mismatch = plan !== 'custom' && !!captureReasons[$('format').value];
  const hideTerms = showService || (step > 0 && mismatch);
  $('mapExample').hidden = plan !== 'map' || showService;
  const hideReplay = ![ready,'Missing inputs'].includes(status);
  if ($('suiteExamples')) $('suiteExamples').hidden = plan !== 'suite' || hideReplay;
  $('sample').hidden = plan === 'suite' && hideReplay;
  $('name').textContent = showService ? destination : p.name;
  $('limit').textContent = hideTerms ? separateTerms : p.limit;
  if ($('planTerms')) $('planTerms').hidden = hideTerms;
  for(const id of ['outputs','acceptance','needed']) $(id).textContent = hideTerms ? '' : p[id];
  $('id').textContent = 'RB / '+(showService ? service : plan);
  $('state').textContent = step ? status : '';
  const explanation = destination ? destination+'. '+reason+' '+separateTerms : reason;
  const message = status+' — '+explanation;
  for(const id of ['guidance','outcome']) {
    $(id).textContent = message;

    if(route) {
      const button = node('button','Switch to '+plans[route].name+' →');
      button.onclick = () => {
        plan = route;
        radios[plan].checked = true;
        show(1);
      };
      $(id).append(' ',button);
    }
  }
  const sanitized = id => $(id).value.trim().replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g,'');
  const model = sanitized('model'), question = sanitized('question');
  const source = $('source').selectedOptions[0].textContent;
  const format = $('format').selectedOptions[0].textContent;
  const authorized = $('rights').checked;
  brief = {plan:destination ? null : plan,models,points,model,question,status,reason:explanation,source,format,authorized,
    recommendedPlan:route || null, separateReview:service || null,exclusions};
  const includeTerms = !destination && !mismatch;
  if (includeTerms) Object.assign(brief,{limit:p.limit,outputs:p.outputs,acceptance:p.acceptance,needed:p.needed});
  content = [
    'REGISTER BENCH / '+(destination || p.name), message, '',
    'Model or family: '+(model || 'Unspecified'),
    'Question: '+(question || (includeTerms ? p.purpose : 'Unspecified')),
    'Models: '+(models ?? 'Invalid')+' · Max points per model: '+(points ?? 'Invalid'),
    'Evidence: '+source,'Scope: '+format,
    'Authorized sanitized inputs: '+(authorized ? 'Confirmed' : 'Unconfirmed'),
    route ? 'Consider: '+plans[route].name : '', '',
    ...(!includeTerms ? [] : ['Requested scope: '+p.limit,'Required input: '+p.needed,
      'Outputs: '+p.outputs,'Acceptance: '+p.acceptance]), exclusions
  ].join('\n');
  if(typeof window.onScope === 'function') content = window.onScope(brief,content);
  const eligible = [ready,'Individual scoping'].includes(status);
  const link = $('reviewLink');
  if (link) {
    $('destination').textContent = destination || 'review form';
    const category = eligible && Object.hasOwn(plans,plan) ? plan :
      status === 'Separate review' && Object.hasOwn(services,service) ? service : null;
    if (category) link.href = link.dataset.root + '#desk-' + category;
    else link.removeAttribute('href');
    $('contact').hidden = !category;
  } else {
    $('contact').hidden = !eligible;
  }
  $('preview').textContent = content;
  $('feedback').textContent = '';
}
function show(index) {
  step = index;
  sections.forEach((section,i) => {
    section.hidden = i !== step;
    if(i === step) steps[i].setAttribute('aria-current','step');
    else steps[i].removeAttribute('aria-current');
  });
  render();
  const heading = sections[step].querySelector('h2');
  heading.focus({preventScroll:true});
  if($('steps').getBoundingClientRect().top < 0) $('steps').scrollIntoView();
}
steps.forEach((button,i) => button.onclick = () => show(i));
$('next').onclick = $('edit').onclick = () => show(1);
$('back').onclick = () => show(0);
$('review').onclick = () => show(2);
document.querySelector('.fields').oninput = render;
function jsonFile(data) { return JSON.stringify(data,null,2)+'\n'; }
function download(name,data) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([jsonFile(data)],{type:'application/json'}));
  a.download = name+'.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),30000);
}
$('download').onclick = () => download('brief',brief);
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(content);
    $('feedback').textContent = 'Brief copied.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('preview'));
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    $('feedback').textContent = 'Clipboard unavailable. Copy the selected text manually.';
  }
};
// Pinned output from the delivery simulator, checked separately against the
// Python generator. The example reader below sees only bytes and a fixed scale.
function setupRtuReplay() {
  const suite = {version:1,name:'Synthetic register reads',cases:[{
    id:'r001',name:'Temperature',unitId:1,fc:4,start:0,count:1,address:0,
    type:'uint16',order:'AB',scale:0.1,unit:'°C',expected:23.5,tolerance:2.35e-13,
    request:'01040000000131CA',reply:'01040200EBF97F'
  }]};
  const bad = [
    {id:'r001',reply:'01040200EBF97E',reason:'crc'},
    {id:'r001',reply:'018402C2C1',reason:'exception-2'},
    {id:'r001',reply:'02040200EBBD7F',reason:'unit'},
    {id:'r001',reply:'01040400EB197E',reason:'length'}
  ];
  const bytes = hex => Uint8Array.from(hex.match(/../g), pair => parseInt(pair,16));
  function valid(frame) {
    let crc=0xffff;
    for (const octet of frame) {
      crc ^= octet;
      for(let i=0;i<8;i++) crc = (crc & 1) ? (crc >>> 1) ^ 0xa001 : crc >>> 1;
    }
    return crc===0;
  }
  function read(request, reply, inject) {
    const q=bytes(request), r=bytes(reply);
    if(q.length!==8 || !valid(q) || q[1]!==4 || q[4]!==0 || q[5]!==1) throw Error('Invalid fixture');
    if(r.length<5) return 'length';
    if(!valid(r) && !inject) return 'crc';
    if(r[0]!==q[0]) return 'unit';
    if(r[1]===(q[1]|128) && r.length===5) return 'exception-'+r[2];
    if(r[1]!==q[1]) return 'function';
    if(r[2]!==2 || r.length!==7) return 'length';
    return ((r[3]<<8)|r[4])/10;
  }
  const point=suite.cases[0];
  const fileHash=async data=>{
    const raw=new TextEncoder().encode(jsonFile(data));
    const digest=await crypto.subtle.digest('SHA-256',raw);
    return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  };
  $('suiteFile').onclick=()=>download('suite',suite);
  $('faultFile').onclick=()=>download('negative',bad);
  let generation=0;
  async function replay() {
    const current=++generation;
    const inject=$('rtuInject').checked;
    const run=inject?'Synthetic CRC check omitted':'Synthetic reference reader';
    const value=read(point.request,point.reply,inject);
    const rejections=bad.map(({id,reason,reply})=>{
      const answer=read(point.request,reply,inject);
      return {id,variant:reason,observed:typeof answer==='number'?'accepted':answer};
    });
    const failures=rejections.filter(r=>r.variant!==r.observed);
    $('rtuResult').textContent=value+' °C · '+(bad.length-failures.length)+' of '+bad.length+' faults rejected correctly';
    $('rtuNotice').textContent=failures.length?'The reading still looks right, but the reader accepted a reply with a bad checksum.':'The reader checked the checksum, exception code, unit ID and length.';
    $('rtuResult').classList.toggle('warning',!!failures.length);
    $('runFiles').hidden=true;
    $('rtuError').hidden=true;
    try {
      const [suiteSha256,negativeSha256]=await Promise.all([fileHash(suite),fileHash(bad)]);
      if(current!==generation) return;
      $('readingsFile').onclick=()=>download('readings',{schema:'modbus-observations/1',suiteSha256,run,readings:[{id:point.id,unit:'°C',value}]});
      $('rejectionsFile').onclick=()=>download('rejections',{schema:'modbus-rejections/1',suiteSha256,negativeSha256,run,rejections});
      $('runFiles').hidden=false;
    } catch {
      if(current===generation) $('rtuError').hidden=false;
    }
  }
  $('rtuInject').onchange=replay;
  replay();
}
if ($('suiteExamples')) setupRtuReplay();
$('sample').onclick = () => {
  const point = {name:'Temperature',fc:4,offset:0,type:'uint16',order:'AB',scale:0.1,unit:'°C'};
  const fixture = (model,offset,page) => ({
    ...point,model,offset,revision:'R1',configuration:'RTU, tenths of a degree',
    document:'Synthetic specification '+model+' R1',locator:'page:'+page,
    source:'Synthetic specification '+model+' R1, p. '+page,
    basis:'FC04, zero-based offset '+offset+', unsigned big-endian tenths of a degree.',
    reference_source:'Fixed stimulus T1, 23.5 °C',kind:'synthetic',hex:'00EB',expected:23.5
  });
  const decoded = fixture('A',0,1);
  const examples = {
    map:{
      scope:'One of three findings from five synthetic points. Diagnostic only. Do not use as device configuration.',
      diagnosticRows:{
        url:$('pointRows').href,
        rows:[
          {location:'CSV row 2',status:'Blocked',model:'Demo-M5',revision:'R1',name:'Line voltage',fc:'4',address:'0',reference:'30001',type:'float32',order:'ABCD',scale:'1.0',unit:'V'},
          {location:'CSV row 3',status:'Blocked',model:'Demo-M5',revision:'R1',name:'Frequency',fc:'4',address:'1',reference:'30002',type:'uint16',order:'AB',scale:'0.01',unit:'Hz'}
        ]
      },
      issues:{
        url:$('issueRows').href,
        rows:[{
          severity:'block',location:'CSV row 3',field:'address',message:'Register 1 overlaps CSV row 2',
          impacted_points:'CSV row 3 (Frequency) · CSV row 2 (Line voltage)',
          next_evidence:'Show the zero-based offset, register count and address convention for each affected point.'
        }]
      },
      worksheet:{
        url:$('worksheet').href,
        instructions:'Use CSV row 2 as Point A and row 3 as Point B. Both use FC04. The address is the zero-based offset. Line voltage occupies two registers and Frequency occupies one.',
        checks:[
          {preset:'Original pair',expected:'Overlap at offset 1'},
          {preset:'Revised pair',assumption:'Frequency moves to offset 2 with reference 30003.',expected:'No overlap'}
        ]
      }
    },
    profile:decoded,
    suite:{point:decoded,cases:[
      {request:'01 04 00 00 00 01 31 CA',reply:'01 04 02 00 EB F9 7E',expected:'Reject invalid CRC'},
      {request:'01 04 00 00 00 01 31 CA',reply:'01 04 02 00 EB F9 7F',expected:'Decode 23.5 °C'}
    ]},
    fleet:{a:decoded,b:fixture('B',7,2),finding:'Same unit and scale, different offsets.'},
    custom:{question:'Can two exports share a scale?',decision:'Unresolved',evidenceNeeded:'Both scale definitions',nextCheck:'Compare the decoded value of a shared fixture.'}
  };
  download('synthetic-'+plan,{notice:'Synthetic excerpt only. No device evidence. Do not transmit.',plan,example:examples[plan]});
};
steps[0].setAttribute('aria-current','step');
render();
