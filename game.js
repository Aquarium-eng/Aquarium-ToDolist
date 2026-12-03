(()=>{
const $=id=>document.getElementById(id);
const species=[
{id:'clown',name:'カクレクマノミ',emoji:'🐠',food:'plankton',foodname:'プランクトン'},
{id:'tang',name:'ナンヨウハギ',emoji:'🐟',food:'seaweed',foodname:'海藻'},
{id:'puffer',name:'ハコフグ',emoji:'🐡',food:'shrimp',foodname:'エビ'},
{id:'gold',name:'金魚',emoji:'🐠',food:'flakes',foodname:'フレーク'},
{id:'shark',name:'サメ',emoji:'🦈',food:'shrimp',foodname:'エビ'},
{id:'turtle',name:'ウミガメ',emoji:'🐢',food:'seaweed',foodname:'海藻'},
{id:'jelly',name:'クラゲ',emoji:'🪼',food:'plankton',foodname:'プランクトン'}];
const foods=[{id:'plankton',name:'プランクトン',emoji:'🫧'},{id:'seaweed',name:'海藻',emoji:'🌿'},{id:'shrimp',name:'エビ',emoji:'🦐'},{id:'flakes',name:'フレーク',emoji:'🥣'}];
const decors=[{id:'coral',name:'サンゴ',emoji:'🪸'},{id:'castle',name:'海のお城',emoji:'🏰'},{id:'shell',name:'貝殻',emoji:'🐚'},{id:'rock',name:'岩',emoji:'🪨'},{id:'treasure',name:'宝箱',emoji:'💎'},{id:'plant',name:'水草',emoji:'🌿'}];

const fresh=()=>({coins:0,foods:{plankton:2,seaweed:1,shrimp:1,flakes:2},tasks:[],history:[],total:0,claimed:0,fish:[],decor:[],placedDecors:[]});
let state=fresh();
try{
  const s=JSON.parse(localStorage.getItem('aqualife-save'));
  if(s&&Array.isArray(s.tasks)&&Array.isArray(s.fish)){
    state={...fresh(),...s};
    if(!Array.isArray(state.placedDecors)) state.placedDecors=[];
    if(!Array.isArray(state.history)) state.history=[];
    // すでにtasks内にdone:trueのものがあればhistoryにも補完する
    state.tasks.filter(t=>t.done).forEach(t=>{
      if(!state.history.some(h=>String(h.id)===String(t.id))){
        state.history.push({id:t.id,name:t.name,type:t.type,completedAt:t.completedAt||today(),expired:!!t.expired});
      }
    });
  }
}catch(e){}

const save=()=>localStorage.setItem('aqualife-save',JSON.stringify(state));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const isExpired=t=>!!t.deadline&&t.deadline<today()&&!t.done;
let editingTaskId=null;
let toastTimer;

function toast(s){
  $('toast').textContent=s;
  $('toast').classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').classList.add('hidden'),2200);
}

function openEditor(t){
  editingTaskId=t.id;
  $('editname').value=t.name;
  $('edittype').value=t.type;
  $('editdeadline').value=t.deadline||'';
  $('editmodal').classList.remove('hidden');
  $('editname').focus();
}

function closeEditor(){
  $('editmodal').classList.add('hidden');
  editingTaskId=null;
}

function openHistory(){
  const list=$('historylist');
  if(!state.history.length){
    list.innerHTML='<p class="muted center" style="padding:16px 0">まだ達成したタスクの履歴がないよ。</p>';
  }else{
    list.innerHTML=[...state.history].reverse().map(h=>{
      const dateStr=h.completedAt?esc(h.completedAt.replaceAll('-','/')):'';
      const badge=h.expired?'期限切れ達成':'期限内達成';
      return `<div class="task"><div class="grow"><div class="taskname">${esc(h.name)}</div><div class="task-status">${esc(h.type)} · ${badge}${dateStr?' · 達成日：'+dateStr:''}</div></div><span>🎉</span></div>`;
    }).join('');
  }
  $('historymodal').classList.remove('hidden');
}

function closeHistory(){
  $('historymodal').classList.add('hidden');
}

function render(){
  $('coins').textContent=state.coins;
  $('gachacoin').textContent=state.coins;
  $('foodtotal').textContent=Object.values(state.foods).reduce((a,b)=>a+b,0);
  $('total').textContent=state.total;
  $('level').textContent='LEVEL '+(1+Math.floor(state.total/10));
  $('fishcount').textContent='🐟 魚 '+state.fish.length+'匹';

  // 魚の描画
  $('swimmers').innerHTML=state.fish.map((f,i)=>{
    const s=species.find(x=>x.id===f.id);
    return `<span class="fish" style="left:${8+(i*29)%78}%;top:${25+(i*23)%53}%;animation-delay:${-i*1.4}s;animation-duration:${5+i%4}s">${s.emoji}</span>`;
  }).join('');

  // 配置された装飾の描画
  $('tankdecors').innerHTML=state.placedDecors.map(pd=>{
    const d=decors.find(x=>x.id===pd.id);
    if(!d)return '';
    return `<div class="placed-decor" data-decor-id="${pd.id}" data-decor-uid="${pd.uid}" style="left:${pd.x}%;top:${pd.y}%">${d.emoji}</div>`;
  }).join('');

  // 魚リスト
  $('fishlist').innerHTML=state.fish.map((f,i)=>{
    const s=species.find(x=>x.id===f.id),food=foods.find(x=>x.id===s.food);
    return `<div class="fishcard"><div class="row" style="justify-content:space-between"><b>${s.emoji} ${s.name}</b><span class="tag">Lv.${f.level}</span></div><p class="muted">好物：${s.foodname}</p><div class="muted">満腹度 ${f.hunger}%</div><div class="meter" style="margin:5px 0 9px"><span style="width:${f.hunger}%"></span></div><button class="primary" data-feed="${i}" ${!state.foods[s.food]?'disabled':''}>${food.emoji} 好物をあげる</button> <button class="soft" data-other="${i}">別のエサ</button></div>`;
  }).join('');
  $('nofish').classList.toggle('hidden',state.fish.length>0);
  $('foodstock').innerHTML=foods.map(f=>`<span class="tag">${f.emoji} ${f.name} × ${state.foods[f.id]||0}</span>`).join('');

  // 装飾タブの所持品一覧
  const unplacedDecorCount=state.decor.length;
  $('decorlist').innerHTML=decors.map(d=>{
    const ownedCount=state.decor.filter(id=>id===d.id).length;
    const placedCount=state.placedDecors.filter(pd=>pd.id===d.id).length;
    const availableCount=ownedCount-placedCount;
    if(ownedCount===0) return `<div class="fishcard">❔ <b>${d.name}</b><div class="muted">未所持</div></div>`;
    return `<div class="fishcard"><div class="row" style="justify-content:space-between"><b>${d.emoji} ${d.name}</b><span class="tag">所持:${ownedCount}</span></div><div class="muted" style="margin:6px 0">配置中:${placedCount} / 控え:${availableCount}</div><button class="primary" data-place="${d.id}" ${availableCount<=0?'disabled':''}>水槽に置く</button></div>`;
  }).join('');
  $('nodecor').classList.toggle('hidden',unplacedDecorCount>0);

  // ToDoリスト
  const done=state.tasks.filter(t=>t.done).length;
  $('progress').textContent=`${done} / ${state.tasks.length} 達成`;
  $('bar').style.width=(state.tasks.length?done/state.tasks.length*100:0)+'%';
  
  $('tasks').innerHTML=state.tasks.length?state.tasks.map(t=>{
    const expired=isExpired(t),deadlineText=t.deadline?`期限：${esc(t.deadline.replaceAll('-','/'))}`:'期限なし';
    const status=t.done?'達成済み':expired?'期限切れ · エサ獲得なし(達成数カウント)':`🥣 エサ1個 · ${deadlineText}`;
    return `<div class="task ${expired?'expired':''}"><button class="soft" data-check="${t.id}" ${t.done?'disabled':''}>${t.done?'✓':expired?'!':'○'}</button><div class="grow"><div class="taskname ${t.done?'done':''}">${esc(t.name)}</div><div class="task-status">${esc(t.type)} · ${status}</div></div><div class="task-actions"><button class="soft" data-edit="${t.id}">編集</button>${t.done?'<span>🎉</span>':`<button class="primary" data-check="${t.id}">完了</button>`}<button class="soft" data-del="${t.id}">×</button></div></div>`;
  }).join(''):'<p class="muted center">ToDoを追加してみよう！</p>';

  // 図鑑
  $('fishbook').innerHTML=species.map(s=>{let n=state.fish.filter(f=>f.id===s.id).length;return `<div class="fishcard">${n?s.emoji:'❔'} <b>${n?s.name:'？？？'}</b><div class="muted">${n?'発見済み × '+n:'未発見'}</div></div>`;}).join('');
  $('decorbook').innerHTML=decors.map(d=>`<div class="fishcard">${state.decor.includes(d.id)?d.emoji:'❔'} <b>${state.decor.includes(d.id)?d.name:'？？？'}</b></div>`).join('');
}

// タスク追加
$('add').onclick=()=>{
  let name=$('taskinput').value.trim();
  if(!name)return toast('タスクを入力してね');
  const deadline=$('taskdeadline').value;
  state.tasks.push({id:Date.now()+Math.random(),name,type:$('tasktype').value,done:false,deadline});
  $('taskinput').value='';
  $('taskdeadline').value='';
  save();
  render();
};
$('taskinput').addEventListener('keydown',e=>{if(e.key==='Enter')$('add').click()});

// タスク操作（完了・削除・編集）
$('tasks').addEventListener('click',e=>{
  let b=e.target.closest('[data-check],[data-del],[data-edit]');
  if(!b)return;
  if(b.dataset.del){
    state.tasks=state.tasks.filter(t=>String(t.id)!==b.dataset.del);
    save();render();return;
  }
  if(b.dataset.edit){
    const t=state.tasks.find(t=>String(t.id)===b.dataset.edit);
    if(t)openEditor(t);return;
  }
  let t=state.tasks.find(t=>String(t.id)===b.dataset.check);
  if(!t||t.done)return;

  const expired=isExpired(t);
  t.done=true;
  t.expired=expired;
  t.completedAt=today();
  state.total++;
  state.history.push({id:t.id,name:t.name,type:t.type,completedAt:t.completedAt,expired});
  let msg='';

  if(expired){
    msg='期限切れのためエサは獲得できませんでしたが、達成数にカウントされました！';
  }else{
    let food=foods[Math.floor(Math.random()*foods.length)];
    state.foods[food.id]=(state.foods[food.id]||0)+1;
    msg=food.name+'を獲得！';
  }

  if(Math.floor(state.total/5)>state.claimed){
    state.claimed=Math.floor(state.total/5);
    state.coins++;
    msg+=' 🪙 ガチャコインも獲得！';
  }
  save();render();toast('✨ '+msg);
});

$('save-edit').onclick=()=>{
  const t=state.tasks.find(t=>t.id===editingTaskId);
  if(!t)return closeEditor();
  const name=$('editname').value.trim(),deadline=$('editdeadline').value;
  if(!name)return toast('タスク名を入力してね');
  t.name=name;t.type=$('edittype').value;t.deadline=deadline;
  save();closeEditor();render();toast('タスクを更新したよ');
};
$('cancel-edit').onclick=closeEditor;
$('editmodal').addEventListener('click',e=>{if(e.target===$('editmodal'))closeEditor()});

$('open-history').onclick=openHistory;
$('close-history').onclick=closeHistory;
$('close-history-btn').onclick=closeHistory;
$('historymodal').addEventListener('click',e=>{if(e.target===$('historymodal'))closeHistory()});

document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!$('editmodal').classList.contains('hidden'))closeEditor();
    if(!$('historymodal').classList.contains('hidden'))closeHistory();
  }
});

// 魚のエサやり
$('fishlist').addEventListener('click',e=>{
  let b=e.target.closest('[data-feed],[data-other]');
  if(!b)return;
  let i=Number(b.dataset.feed??b.dataset.other),f=state.fish[i],s=species.find(x=>x.id===f.id);
  let id=s.food;
  if(b.dataset.other!==undefined){
    let available=foods.filter(x=>(state.foods[x.id]||0)>0);
    if(!available.length)return toast('エサがないよ');
    id=available[0].id;
  }
  if(!state.foods[id])return toast('そのエサは持っていないよ');
  state.foods[id]--;
  let liked=id===s.food;
  f.hunger=Math.min(100,f.hunger+(liked?35:12));
  if(f.hunger>=100&&liked){
    f.level++;f.hunger=55;toast(s.name+'がレベルアップ！');
  }else{
    toast(liked?'大好物！ '+s.name+'が喜んでいるよ':'食べてくれたよ！');
  }
  save();render();
});

// 装飾の配置機能（「水槽に置く」ボタン）
$('decorlist').addEventListener('click',e=>{
  let b=e.target.closest('[data-place]');
  if(!b)return;
  let decorId=b.dataset.place;
  state.placedDecors.push({uid:Date.now()+Math.random(),id:decorId,x:50,y:70});
  save();render();toast('水槽に装飾を置いたよ！ドラッグして位置を調整できます');
  document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x.dataset.tab==='tank'));
  ['tank','decor','todo','gacha','book'].forEach(p=>$('page-'+p).classList.toggle('hidden',p!=='tank'));
});

// 水槽内でのドラッグ移動 ＆ タップで片付け
const tankEl=$('tank');
let activeDecor=null, startX=0, startY=0, hasMoved=false;

tankEl.addEventListener('pointerdown',e=>{
  let target=e.target.closest('[data-decor-uid]');
  if(!target)return;
  activeDecor=target;
  startX=e.clientX;
  startY=e.clientY;
  hasMoved=false;
  target.setPointerCapture(e.pointerId);
  e.preventDefault();
});

tankEl.addEventListener('pointermove',e=>{
  if(!activeDecor)return;
  let dx=e.clientX-startX, dy=e.clientY-startY;
  if(Math.abs(dx)>5 || Math.abs(dy)>5) hasMoved=true;
  
  let rect=tankEl.getBoundingClientRect();
  let x=((e.clientX-rect.left)/rect.width)*100;
  let y=((e.clientY-rect.top)/rect.height)*100;
  x=Math.max(5,Math.min(95,x));
  y=Math.max(15,Math.min(90,y));

  activeDecor.style.left=x+'%';
  activeDecor.style.top=y+'%';

  let uid=activeDecor.dataset.decorUid;
  let pd=state.placedDecors.find(p=>String(p.uid)===String(uid));
  if(pd){pd.x=x;pd.y=y;}
});

tankEl.addEventListener('pointerup',e=>{
  if(!activeDecor)return;
  let uid=activeDecor.dataset.decorUid;
  if(!hasMoved){
    state.placedDecors=state.placedDecors.filter(p=>String(p.uid)!==String(uid));
    toast('装飾を片付けたよ');
  }
  save();render();
  activeDecor=null;
});

// ガチャを回す
$('pull').onclick=()=>{
  if(state.coins<1)return toast('コインが足りないよ！ToDoを達成しよう');
  state.coins--;
  let isFish=Math.random()<.6,p;
  if(isFish){
    p=species[Math.floor(Math.random()*species.length)];
    state.fish.push({id:p.id,level:1,hunger:50});
  }else{
    p=decors[Math.floor(Math.random()*decors.length)];
    state.decor.push(p.id);
  }
  $('prize').classList.remove('hidden');
  $('prizeemoji').textContent=p.emoji;
  $('prizename').textContent=p.name;
  $('prizedesc').textContent=isFish?'新しい仲間が水槽にやってきた！':'水槽に飾れるアイテムを手に入れた！';
  save();render();
};

// タブ切り替え
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));
  ['tank','decor','todo','gacha','book'].forEach(p=>$('page-'+p).classList.toggle('hidden',p!==b.dataset.tab));
  render();
});

document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});

// 初期バブル生成
for(let i=0;i<8;i++){
  let x=document.createElement('i');
  x.className='bubble';
  x.style.left=(8+i*12)+'%';
  x.style.animationDelay=(i*.7)+'s';
  x.style.animationDuration=(4+i%4)+'s';
  $('tank').appendChild(x);
}

render();
})();