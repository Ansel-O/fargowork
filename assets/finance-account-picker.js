// Shared by the expense and payment tables. The caller supplies only the legal
// pairs of this draft. Keep the full bilingual labels, including account codes.
function categoryPicker(row,index){
  const choices=legalCandidates(row,'expense_category'),current=categoryFor(row);
  const wrap=el('span',undefined,'select-wrap'),select=el('select');
  select.dataset.key='expense_category';select.setAttribute('aria-label','第'+(index+1)+'行费用类别');
  const valid=choices.some(option=>option.value===current);
  if(!valid){const empty=el('option','请选择费用类别');empty.value='';select.append(empty);}
  for(const choice of choices){const option=el('option',choice.label);option.value=choice.value;select.append(option);}
  select.value=valid?current:'';select.title=valid?current:'请选择费用类别';
  select.addEventListener('change',()=>{
    if(select.value===categoryFor(row))return;
    row.values.expense_category=select.value;row.values.classification_reason='';
    if(!legalCandidates(row,'account').some(choice=>choice.value===rowValue(row,'account')))row.values.account='';
    dirty();renderRows();
    $('rows').children[index].querySelector('[data-key="expense_category"]').focus();
  });
  wrap.append(select,el('span',select.title,'selected'));return wrap;
}

function renderAccount(cell,row,index){
  const current=rowValue(row,'account'),suggestion=recommendationFor(row);
  const legal=legalCandidates(row,'account'),rank=new Map();
  if(suggestion){
    rank.set(suggestion.primary,{tag:'推荐',reason:suggestion.reason});
    for(const item of suggestion.alternatives)rank.set(item.account,{tag:'备选',reason:item.reason});
  }
  const ordered=[...rank.keys(),...legal.map(item=>item.value).filter(value=>!rank.has(value))];
  const valid=ordered.includes(current),tag=rank.get(current)?.tag;
  const label=current?current+(tag?'（'+tag+'）':valid?'':'（待核对）'):'请选择会计科目';
  const opener=el('button',undefined,'select-wrap account-opener');
  opener.type='button';opener.dataset.key='account';opener.disabled=!ordered.length;
  opener.setAttribute('aria-label','第'+(index+1)+'行会计科目，'+label);
  opener.setAttribute('aria-expanded','false');opener.setAttribute('aria-haspopup','dialog');
  const selected=el('span',current&&valid?current:label,'selected');
  if(tag)selected.append(el('span',tag,'choice-tag'));
  opener.append(selected);
  opener.addEventListener('keydown',event=>{
    if(event.key==='ArrowDown'){event.preventDefault();opener.click();}
  });
  opener.addEventListener('click',()=>openAccountPicker(opener,categoryFor(row),ordered,current,rank,value=>{
    if(value===current)return;
    row.values.account=value;row.values.classification_reason='';
    dirty();renderAccount(cell,row,index);cell.querySelector('[data-key="account"]').focus();
  }));
  cell.replaceChildren(opener);
  if(suggestion?.reason){
    const prefix=current===suggestion.primary?'推荐理由：':'推荐 '+suggestion.primary+'：';
    cell.append(el('p',prefix+suggestion.reason,'suggestion'));
  }else if(!ordered.length)cell.append(el('p','请先选择费用类别','selection-note'));
}

let closeAccountPicker;
function openAccountPicker(opener,category,ordered,current,rank,choose){
  if(opener.getAttribute('aria-expanded')==='true'){closeAccountPicker();return;}
  closeAccountPicker?.();
  const popup=el('div',undefined,'account-popup'),search=el('input'),list=el('div',undefined,'account-list');
  popup.setAttribute('role','dialog');popup.setAttribute('aria-label','选择会计科目');
  search.type='search';search.autocomplete='off';search.placeholder='搜索科目编号、中文或英文';
  search.setAttribute('aria-label','搜索会计科目');search.setAttribute('role','combobox');
  search.setAttribute('aria-expanded','true');search.setAttribute('aria-autocomplete','list');
  list.id='account-results';list.setAttribute('role','listbox');list.setAttribute('aria-label',category);
  search.setAttribute('aria-controls',list.id);
  popup.append(el('style',`.account-popup{position:fixed;z-index:5;display:flex;flex-direction:column;padding:10px;background:white;border:1px solid #bfced9;border-radius:8px;box-shadow:0 8px 28px #15374d29;overflow:hidden}
.account-popup input{flex:none;text-align:left;margin:6px 0 8px}.account-heading{color:var(--navy);font-size:12px;font-weight:600}
.account-list{overflow-y:auto;overscroll-behavior:contain}.account-group,.account-empty{padding:5px 8px;color:var(--muted);font-size:12px}.account-group{background:#f3f6f8}
.account-option{padding:8px;border-radius:4px;cursor:pointer;overflow-wrap:anywhere}.account-option:hover,.account-option[data-active=true]{background:#eaf3f5}.account-option[data-active=true]{box-shadow:inset 3px 0 var(--accent)}
.account-option small{display:block;margin-top:3px;color:var(--muted);font-size:12px}.account-tag,.account-check{display:inline-block;color:var(--accent);font-size:11px;font-weight:600}.account-tag{background:#e2f3f5;padding:1px 5px;border-radius:4px;margin-right:6px}.account-check{margin-left:6px}`));
  popup.append(el('div',category+' · '+ordered.length+' 项','account-heading'),search,list);
  document.body.append(popup);opener.setAttribute('aria-expanded','true');
  const rect=opener.getBoundingClientRect(),width=Math.min(460,window.innerWidth-24);
  const below=window.innerHeight-rect.bottom,above=rect.top,up=below<310&&above>below;
  const room=Math.max(190,(up?above:below)-18);
  popup.style.width=width+'px';popup.style.left=Math.max(12,Math.min(rect.left,window.innerWidth-width-12))+'px';
  popup.style.maxHeight=Math.min(396,room,window.innerHeight-24)+'px';
  popup.style[up?'bottom':'top']=Math.max(12,Math.min(window.innerHeight-202,(up?window.innerHeight-rect.top:rect.bottom)+5))+'px';
  const events=new AbortController(),options={signal:events.signal};
  function close(focus=false){
    events.abort();popup.remove();opener.setAttribute('aria-expanded','false');closeAccountPicker=undefined;
    if(focus)opener.focus();
  }
  closeAccountPicker=close;
  const outside=event=>{if(!popup.contains(event.target)&&!opener.contains(event.target))close();};
  document.addEventListener('pointerdown',outside,{...options,capture:true});
  document.addEventListener('focusin',outside,options);
  document.addEventListener('scroll',event=>{if(!popup.contains(event.target))close();},{...options,capture:true});
  window.addEventListener('resize',()=>close(),options);
  let matches=[],active=-1,items=[];
  function highlight(next){
    if(active>=0)items[active].dataset.active='false';
    active=next;
    if(active<0){search.removeAttribute('aria-activedescendant');return;}
    items[active].dataset.active='true';search.setAttribute('aria-activedescendant',items[active].id);
    items[active].scrollIntoView({block:'nearest'});
  }
  function commit(value){close(true);choose(value);}
  const fold=value=>value.normalize('NFKC').toLowerCase();
  function filter(){
    const terms=fold(search.value).trim().split(/\s+/);
    matches=ordered.filter(value=>terms.every(term=>fold(value).includes(term)));
    list.replaceChildren();active=-1;items=[];list.scrollTop=0;
    let section;
    for(const value of matches){
      const info=rank.get(value),group=info?(rank.size>1?'推荐与备选':'推荐科目'):rank.size?'其他科目':'可选科目';
      if(section!==group){list.append(el('div',group,'account-group'));section=group;}
      const item=el('div',undefined,'account-option');
      item.id='account-option-'+items.length;item.setAttribute('role','option');
      item.setAttribute('aria-selected',String(value===current));
      if(info)item.append(el('span',info.tag,'account-tag'));
      item.append(el('span',value));
      if(value===current)item.append(el('span','✓ 已选','account-check'));
      if(info?.reason)item.append(el('small',info.reason));
      item.addEventListener('click',()=>commit(value));
      list.append(item);items.push(item);
    }
    if(!matches.length)list.append(el('div','本类别中没有匹配的科目，请换个关键词。','account-empty'));
    highlight(search.value.trim()&&matches.length?0:-1);
  }
  search.value='';search.addEventListener('input',filter);
  search.addEventListener('keydown',event=>{
    if(event.isComposing)return;
    if(event.key==='Escape'){event.preventDefault();close(true);}
    else if(event.key==='Tab')close(true);
    else if(event.key==='Enter'&&active>=0){event.preventDefault();commit(matches[active]);}
    else if(matches.length&&['ArrowDown','ArrowUp'].includes(event.key)){
      event.preventDefault();
      highlight(event.key==='ArrowDown'?(active+1)%matches.length:active<=0?matches.length-1:active-1);
    }
  });
  filter();search.focus({preventScroll:true});
}
