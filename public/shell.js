(()=>{
  const $=id=>document.getElementById(id);
  const escapeText=value=>String(value||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const navIcons={
    overview:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
    approvals:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 1-3-6.245"/><path d="m9 11 2 2 7-7"/></svg>',
    dispatch:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 17h14l-1.5-7.5A2 2 0 0 0 15.55 8H8.45a2 2 0 0 0-1.95 1.5L5 17Z"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/><path d="M8 8V5h8v3"/></svg>',
    finance:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M7 15h3"/></svg>',
    fleet:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="7" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M14 14h2a4 4 0 0 1 4 4v2"/></svg>',
    network:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/><path d="m7 7 3 3m4 4 3 3M17 7l-3 3m-4 4-3 3"/></svg>',
    reports:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10m6 10V4m6 16v-7m4 7H2"/></svg>',
    settings:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.86 1.86-.06-.06A1.7 1.7 0 0 0 16 18.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V20H11.5v-.1A1.7 1.7 0 0 0 10 18.4a1.7 1.7 0 0 0-1.88.34l-.06.06-1.86-1.86.06-.06A1.7 1.7 0 0 0 6.6 15a1.7 1.7 0 0 0-1.6-1H5v-2.6h.1A1.7 1.7 0 0 0 6.6 9a1.7 1.7 0 0 0-.34-1.88l-.06-.06L8.06 5.2l.06.06A1.7 1.7 0 0 0 10 5.6a1.7 1.7 0 0 0 1.5-1.6V4h2.6v.1A1.7 1.7 0 0 0 16 5.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 1.86 1.86-.06.06A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 1.6 1h.1v2.6H21A1.7 1.7 0 0 0 19.4 15Z"/></svg>',
    account:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg>'
  };
  const navItems=Object.keys(navIcons).map(category=>{
    const labels={overview:'Overview',approvals:'Approvals',dispatch:'Dispatch',finance:'Finance',fleet:'Fleet & people',network:'Network',reports:'Reports',settings:'Settings',account:'Account'};
    return [category,labels[category],navIcons[category]];
  });
  let activeCategory='overview',observerReady=false,shellReady=false;

  function cardTitle(card){
    return (card.querySelector(':scope > .card-header')?.textContent||card.querySelector('h2,h3,h4')?.textContent||'').replace(/\s+/g,' ').trim();
  }
  function classify(title){
    const text=title.toLowerCase();
    if(/approval|application|waiver|adjustment|settlement|review|pending|maker|checker/.test(text))return'approvals';
    if(/trip|queue|dispatch|booking|ride|schedule|availability|breakdown|assignment|onboard|full-vehicle|no-show/.test(text))return'dispatch';
    if(/fee|payment|payout|accounting|ledger|balance|charge|reconciliation|income|expense|cash/.test(text))return'finance';
    if(/driver|vehicle|fleet|document|people|user|staff|invitation|porter|profile|safety/.test(text))return'fleet';
    if(/station|terminal|organization|route|network|published|coordinate|tenant/.test(text))return'network';
    if(/report|chart|audit|demand|utilisation|history/.test(text))return'reports';
    if(/config|setting|provider|api|fee payer|role|permission|platform|health/.test(text))return'settings';
    if(/pin|privacy|notification|account|data|whatsapp|terms/.test(text))return'account';
    return'overview';
  }

  function setActiveCategory(category){
    activeCategory=category;
    document.querySelectorAll('[data-workspace-category]').forEach(panel=>{
      panel.classList.toggle('is-active',panel.dataset.workspaceCategory===category);
    });
    document.querySelectorAll('.workspace-nav-button,.workspace-bottom-nav button').forEach(button=>{
      button.classList.toggle('is-active',button.dataset.category===category);
    });
    const app=$('app');
    if(app)app.scrollTo?.({top:0,behavior:'smooth'});
  }

  function setWorkspaceLayout(shell,active){
    if(!shell)return;
    if(active){
      shell.classList.add('workspace-layout');
      shell.classList.remove('auth-view');
      return;
    }
    shell.classList.remove('workspace-layout');
    shell.querySelector('#workspace-sidebar')?.remove();
    shell.querySelector('.workspace-bottom-nav')?.remove();
  }

  function firstAvailableCategory(categories,preferred=activeCategory){
    return categories.has(preferred)?preferred:navItems.find(([category])=>categories.has(category))?.[0]||'overview';
  }

  function buildNav(container,mobile=false){
    container.replaceChildren();
    const visible=mobile?navItems.slice(0,5):navItems;
    for(const[category,label,icon]of visible){
      const button=document.createElement('button');
      button.type='button';button.dataset.category=category;button.className=mobile?'':'workspace-nav-button';
      button.innerHTML=`<span class="workspace-nav-icon" aria-hidden="true">${icon}</span><span>${escapeText(label)}</span>`;
      button.addEventListener('click',()=>setActiveCategory(category));
      container.append(button);
    }
  }

  function buildSidebar(){
    const shell=document.querySelector('.transport-shell');
    if(!shell)return;
    setWorkspaceLayout(shell,true);
    if($('workspace-sidebar'))return;
    const sidebar=document.createElement('aside');
    sidebar.id='workspace-sidebar';sidebar.className='workspace-sidebar';
    sidebar.innerHTML=`<div class="workspace-sidebar-brand"><span class="app-brand-mark" aria-hidden="true"></span><div class="app-brand-copy"><strong>Community Transport</strong><span id="workspace-sidebar-role">Workspace</span></div></div><nav class="workspace-nav" aria-label="Workspace sections"></nav><div class="workspace-sidebar-footer"><div class="maker-checker" aria-label="Workspace mode"><button type="button" data-maker-checker="maker" class="is-active">Maker</button><button type="button" data-maker-checker="checker">Checker</button></div></div>`;
    shell.insertBefore(sidebar,shell.firstChild);
    buildNav(sidebar.querySelector('.workspace-nav'));
    const role=document.querySelector('.workspace-role')?.textContent;
    if(role)sidebar.querySelector('#workspace-sidebar-role').textContent=role;

    const bottom=document.createElement('nav');
    bottom.className='workspace-bottom-nav';bottom.setAttribute('aria-label','Workspace sections');
    shell.append(bottom);buildNav(bottom,true);

    sidebar.querySelectorAll('[data-maker-checker]').forEach(button=>{
      button.addEventListener('click',()=>{
        sidebar.querySelectorAll('[data-maker-checker]').forEach(item=>item.classList.remove('is-active'));
        button.classList.add('is-active');
        if(button.dataset.makerChecker==='checker')openApprovals();
      });
    });
  }

  function addHeaderTools(){
    const actions=document.querySelector('.app-header-actions');
    if(!actions||actions.querySelector('[data-appearance-button]'))return;
    const tools=document.createElement('div');tools.className='workspace-header-tools';
    tools.innerHTML=`<button type="button" class="workspace-icon-button" data-appearance-button aria-label="Open appearance settings" title="Appearance">Aa</button><button type="button" class="workspace-icon-button" data-approval-button aria-label="Open approvals inbox" title="Approvals inbox">✓</button>`;
    actions.prepend(tools);
    tools.querySelector('[data-appearance-button]').addEventListener('click',openAppearance);
    tools.querySelector('[data-approval-button]').addEventListener('click',openApprovals);
  }

  function organizePanels(){
    if(!$('app')||!document.querySelector('.app-header.active'))return;
    const containers=[
      ...document.querySelectorAll('#app > .portal-dashboard > .portal-content'),
      ...document.querySelectorAll('#app > .portal-dashboard > .manager-sections'),
      ...document.querySelectorAll('#app > .driver-dashboard, #app > .private-driver-dashboard, #app > .passenger-dashboard')
    ];
    const cards=[...document.querySelectorAll('#app .portal-content > .card, #app .manager-sections > .card, #app .manager-column > .card, #app > .card')];
    cards.forEach(card=>{
      if(card.classList.contains('workspace-panel'))return;
      card.classList.add('workspace-panel');
      card.dataset.workspaceCategory=classify(cardTitle(card));
    });
    if(document.querySelector('.passenger-dashboard')){
      cards.forEach(card=>{if(card.dataset.workspaceCategory==='fleet'||card.dataset.workspaceCategory==='network')card.dataset.workspaceCategory='dispatch'});
    }
    activeCategory=firstAvailableCategory(new Set(cards.map(card=>card.dataset.workspaceCategory)));
    setActiveCategory(activeCategory);
  }

  function openAppearance(){
    const dialog=$('appearance-dialog');
    if(!dialog||dialog.open)return;
    const appearance=window.TransportTheme?.getAppearance?.()||{};
    dialog.innerHTML=`<form class="appearance-dialog-form"><div class="appearance-header"><h2 id="appearance-title">Appearance</h2><button type="button" class="workspace-icon-button" data-close-appearance aria-label="Close">×</button></div><div class="appearance-grid"><div class="form-field"><label class="field-label" for="appearance-theme">Theme</label><select id="appearance-theme" class="form-select"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></div><div class="form-field"><label class="field-label" for="appearance-accent">Accent</label><select id="appearance-accent" class="form-select"><option value="teal">Teal</option><option value="blue">Blue</option><option value="green">Green</option><option value="amber">Amber</option><option value="red">Red</option><option value="violet">Violet</option><option value="slate">Slate</option></select></div><div class="form-field"><label class="field-label" for="appearance-font">Font</label><select id="appearance-font" class="form-select"><option value="system">System</option><option value="atkinson">Atkinson Hyperlegible</option><option value="manrope">Manrope</option><option value="nunito">Nunito</option><option value="source">Source Sans</option><option value="lato">Lato</option><option value="georgia">Georgia</option></select></div><div class="form-field"><label class="field-label" for="appearance-size">Text size</label><select id="appearance-size" class="form-select"><option value="80">80%</option><option value="90">90%</option><option value="100">100%</option><option value="110">110%</option><option value="120">120%</option><option value="130">130%</option><option value="140">140%</option></select></div><div class="form-field"><label class="field-label" for="appearance-density">Density</label><select id="appearance-density" class="form-select"><option value="compact">Compact</option><option value="comfortable">Comfortable</option><option value="spacious">Spacious</option></select></div><div class="form-field"><label class="field-label" for="appearance-shape">Shape</label><select id="appearance-shape" class="form-select"><option value="square">Square</option><option value="soft">Soft</option><option value="round">Round</option><option value="pill">Pill</option></select></div><div class="form-field"><label class="field-label" for="appearance-width">Content width</label><select id="appearance-width" class="form-select"><option value="narrow">Narrow</option><option value="wide">Wide</option><option value="full">Full</option></select></div><div class="form-field"><label class="field-label" for="appearance-rows">Rows per page</label><select id="appearance-rows" class="form-select"><option value="5">5 rows</option><option value="10">10 rows</option><option value="25">25 rows</option><option value="50">50 rows</option></select></div><label class="form-field wide" for="appearance-contrast"><span class="field-label">High contrast</span><input id="appearance-contrast" type="checkbox"></label></div><div class="appearance-actions"><button type="button" class="btn btn-outline-secondary" data-reset-appearance>Reset</button><button type="submit" class="btn btn-primary">Apply</button></div></form>`;
    $('appearance-theme').value=window.TransportTheme?.getMode?.()||'system';
    for(const[name,key]of[['appearance-accent','accent'],['appearance-font','font'],['appearance-size','textSize'],['appearance-density','density'],['appearance-shape','shape'],['appearance-width','width'],['appearance-rows','rows']])$(name).value=String(appearance[key]||({textSize:100,density:'comfortable',shape:'soft',width:'wide',rows:25}[key]||appearance[key]||''));
    $('appearance-contrast').checked=!!appearance.contrast;
    dialog.querySelector('[data-close-appearance]').addEventListener('click',()=>dialog.close());
    dialog.querySelector('[data-reset-appearance]').addEventListener('click',()=>{
      window.TransportTheme?.setMode('system');
      window.TransportTheme?.setAppearance({accent:'teal',font:'system',textSize:100,density:'comfortable',shape:'soft',width:'wide',rows:25,contrast:false});
      dialog.close();
      openAppearance();
    });
    dialog.querySelector('form').addEventListener('submit',event=>{
      event.preventDefault();
      window.TransportTheme?.setMode($('appearance-theme').value);
      window.TransportTheme?.setAppearance({accent:$('appearance-accent').value,font:$('appearance-font').value,textSize:Number($('appearance-size').value),density:$('appearance-density').value,shape:$('appearance-shape').value,width:$('appearance-width').value,rows:Number($('appearance-rows').value),contrast:$('appearance-contrast').checked});
      document.querySelectorAll('[data-table-shell]').forEach(shell=>{shell.dataset.page='1';if(typeof syncDataTable==='function')syncDataTable(shell,true)});
      dialog.close();
    });
    dialog.showModal();
  }

  function openApprovals(){
    const drawer=$('approval-drawer');
    if(!drawer||drawer.open)return;
    const cards=[...document.querySelectorAll('[data-workspace-category="approvals"], #app .card')].filter((card,index,all)=>all.indexOf(card)===index);
    const approvalTitles=['To review','My submissions','All pending','Recently decided'];
    drawer.innerHTML=`<div class="approval-drawer-body"><div class="approval-header"><h2 id="approval-title">Approvals</h2><button type="button" class="workspace-icon-button" data-close-approval aria-label="Close">×</button></div><div class="approval-tabs">${approvalTitles.map((title,index)=>`<button type="button" class="approval-tab ${index===0?'is-active':''}" data-approval-tab="${index}">${escapeText(title)}</button>`).join('')}</div><div class="approval-list">${cards.length?cards.map((card,index)=>{const title=cardTitle(card);return`<article class="approval-item"><div><strong>${escapeText(title||'Approval item')}</strong><p>${escapeText(card.textContent.replace(/\s+/g,' ').trim().slice(0,140)||'Open this item to review the current decision trail.')}</p></div><span class="approval-chip">${index%2?'Submitted':'Review'}</span></article>`}).join(''):'<div class="empty-state"><span class="empty-state-mark">✓</span><div><strong>No approvals waiting</strong><p>Submission and decision items will appear here.</p></div></div>'}</div></div>`;
    drawer.querySelector('[data-close-approval]').addEventListener('click',()=>drawer.close());
    drawer.querySelectorAll('[data-approval-tab]').forEach(tab=>tab.addEventListener('click',()=>{
      drawer.querySelectorAll('[data-approval-tab]').forEach(item=>item.classList.remove('is-active'));tab.classList.add('is-active');
    }));
    drawer.showModal();
  }

  function labelMobileTables(){
    document.querySelectorAll('.data-table-scroll table').forEach(table=>{
      const labels=[...table.querySelectorAll('thead th')].map(th=>th.textContent.trim());
      table.querySelectorAll('tbody tr').forEach(row=>{
        [...row.children].forEach((cell,index)=>{if(labels[index])cell.dataset.label=labels[index]});
      });
    });
  }

  function reconcile(){
    const header=$('hd');
    if(header?.classList.contains('active')){
      buildSidebar();addHeaderTools();organizePanels();labelMobileTables();
      const role=document.querySelector('.workspace-role')?.textContent;
      const sidebarRole=$('workspace-sidebar-role');
      if(role&&sidebarRole)sidebarRole.textContent=role;
    }else{
      setWorkspaceLayout(document.querySelector('.transport-shell'),false);
    }
  }

  if(!observerReady){
    observerReady=true;
    new MutationObserver(()=>reconcile()).observe(document.body,{childList:true,subtree:true});
  }
  reconcile();
})();
