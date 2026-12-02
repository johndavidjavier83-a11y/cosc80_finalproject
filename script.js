const SAMPLE=[[0,15,3],[1,8,2],[2,6,1],[3,10,4],[4,12,5],[6,7,2]];
const rows=document.getElementById('rows');
const $=id=>document.getElementById(id);
const NAMES={FCFS:'FCFS',SJF:'SJF',PRIORITY:'Priority',RR:'Round Robin'};

function renum(){[...rows.children].forEach((tr,i)=>tr.querySelector('.pid').textContent='P'+(i+1));}
function addRow(at=0,bt=5,pr=1){
  const tr=document.createElement('tr');
  tr.innerHTML='<td class="pid"></td>'+
    '<td><input type="number" min="0" step="any" value="'+at+'" aria-label="Arrival time in ms"></td>'+
    '<td><input type="number" min="0" step="any" value="'+bt+'" aria-label="Burst time in ms"></td>'+
    '<td><input type="number" min="1" step="1" value="'+pr+'" aria-label="Priority"></td>'+
    '<td><button type="button">Remove</button></td>';
  tr.querySelector('button').onclick=()=>{
    if(rows.children.length<=1){$('err').textContent='Keep at least one process.';return;}
    tr.remove();renum();
  };
  rows.appendChild(tr);renum();
}
function loadSample(){rows.innerHTML='';SAMPLE.forEach(r=>addRow(...r));}

function readInputs(){
  const errs=[],ps=[];
  [...rows.children].forEach((tr,i)=>{
    const [a,b,p]=[...tr.querySelectorAll('input')];
    [a,b,p].forEach(x=>x.classList.remove('bad'));
    const at=a.value===''?NaN:Number(a.value), bt=b.value===''?NaN:Number(b.value), pr=p.value===''?NaN:Number(p.value);
    if(!(at>=0)){errs.push('P'+(i+1)+': arrival time must be 0 or more.');a.classList.add('bad');}
    if(!(bt>0)){errs.push('P'+(i+1)+': burst time must be greater than 0.');b.classList.add('bad');}
    if(!(Number.isInteger(pr)&&pr>0)){errs.push('P'+(i+1)+': priority must be a positive whole number.');p.classList.add('bad');}
    ps.push({id:'P'+(i+1),at,bt,pr});
  });
  return {ps,errs};
}

// Returns Gantt segments (id -1 = idle) and completion times
function simulate(ps,algo,tq){
  const n=ps.length,rem=ps.map(p=>p.bt),ct=Array(n).fill(0),segs=[];
  let t=0;
  const push=(id,s,e)=>{if(e>s)segs.push({id,s,e});};
  if(algo==='RR'){
    const order=ps.map((_,i)=>i).sort((a,b)=>ps[a].at-ps[b].at||a-b);
    let nx=0,done=0;const q=[];
    // arrivals up to time t join the queue before the preempted process is requeued
    const admit=()=>{while(nx<n&&ps[order[nx]].at<=t)q.push(order[nx++]);};
    while(done<n){
      admit();
      if(!q.length){const na=ps[order[nx]].at;push(-1,t,na);t=na;continue;}
      const i=q.shift(),r=Math.min(tq,rem[i]);
      push(i,t,t+r);t+=r;rem[i]-=r;admit();
      if(rem[i]>0)q.push(i);else{ct[i]=t;done++;}
    }
  }else{
    const fin=Array(n).fill(false);let done=0;
    const key=i=>algo==='SJF'?ps[i].bt:algo==='PRIORITY'?ps[i].pr:0;
    while(done<n){
      const av=[...Array(n).keys()].filter(i=>!fin[i]&&ps[i].at<=t);
      if(!av.length){
        const na=Math.min(...ps.filter((_,i)=>!fin[i]).map(p=>p.at));
        push(-1,t,na);t=na;continue;
      }
      av.sort((a,b)=>key(a)-key(b)||ps[a].at-ps[b].at||a-b);
      const i=av[0];push(i,t,t+ps[i].bt);t+=ps[i].bt;ct[i]=t;fin[i]=true;done++;
    }
  }
  return {segs,ct};
}

const f2=x=>Number.isInteger(x)?String(x):x.toFixed(2);
const clr=i=>'hsl('+((i*57+205)%360)+',55%,38%)';

function run(){
  const {ps,errs}=readInputs();
  const algo=$('algo').value,tq=Number($('tq').value);
  if(algo==='RR'&&!(Number.isInteger(tq)&&tq>0)){errs.push('Time quantum must be a positive whole number.');$('tq').classList.add('bad');}
  else $('tq').classList.remove('bad');
  $('err').textContent=errs.join(' ');
  if(errs.length){$('out').classList.add('hidden');return;}

  const {segs,ct}=simulate(ps,algo,tq);
  $('ganttTitle').textContent='Gantt chart: '+NAMES[algo]+(algo==='RR'?' (TQ = '+tq+' ms)':'');
  const g=$('gantt');g.innerHTML='';
  segs.forEach((s,k)=>{
    const d=document.createElement('div');
    d.className='seg'+(s.id<0?' idle':'');
    d.style.flexGrow=s.e-s.s;
    d.innerHTML='<div class="box"'+(s.id>=0?' style="background:'+clr(s.id)+'"':'')+'>'+(s.id<0?'Idle':ps[s.id].id)+'</div>'+
      '<span class="tick">'+f2(s.s)+'</span>'+(k===segs.length-1?'<span class="tick end">'+f2(s.e)+' ms</span>':'');
    d.title=(s.id<0?'Idle':ps[s.id].id)+': '+f2(s.s)+' to '+f2(s.e)+' ms';
    g.appendChild(d);
  });

  let twt=0,ttat=0,html='';
  ps.forEach((p,i)=>{
    const tat=ct[i]-p.at,wt=tat-p.bt;twt+=wt;ttat+=tat;
    html+='<tr><td class="pid">'+p.id+'</td><td>'+f2(p.at)+'</td><td>'+f2(p.bt)+'</td><td>'+f2(ct[i])+'</td><td>'+f2(tat)+'</td><td>'+f2(wt)+'</td></tr>';
  });
  $('res').innerHTML=html;
  const n=ps.length;
  $('sum').innerHTML=
    '<dt>TWT (ms)</dt><dd>'+twt.toFixed(2)+'</dd>'+
    '<dt>AWT (ms)</dt><dd>'+(twt/n).toFixed(2)+'</dd>'+
    '<dt>TTAT (ms)</dt><dd>'+ttat.toFixed(2)+'</dd>'+
    '<dt>ATAT (ms)</dt><dd>'+(ttat/n).toFixed(2)+'</dd>';
  $('out').classList.remove('hidden');
}

$('add').onclick=()=>{addRow();$('err').textContent='';};
$('run').onclick=run;
$('reset').onclick=()=>{loadSample();$('algo').value='FCFS';$('tq').value=4;$('tqWrap').classList.add('hidden');$('err').textContent='';$('out').classList.add('hidden');};
$('algo').onchange=()=>$('tqWrap').classList.toggle('hidden',$('algo').value!=='RR');
loadSample();


