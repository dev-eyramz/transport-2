(()=>{
  const key='transport-theme-mode';
  const appearanceKey='transport-ui-appearance';
  const valid=value=>['system','light','dark'].includes(value)?value:'system';
  const read=()=>{try{return valid(localStorage.getItem(key)||'system')}catch{return 'system'}};
  const defaults={accent:'teal',font:'system',textSize:100,density:'comfortable',shape:'soft',width:'wide',rows:25,contrast:false};
  const readAppearance=()=>{try{return{...defaults,...JSON.parse(localStorage.getItem(appearanceKey)||'{}')}}catch{return{...defaults}}};
  const applyAppearance=appearance=>{
    const accents={teal:['#087f8c','#066b75','#e7f4f3'],blue:['#315c96','#244873','#edf3fb'],green:['#28745a','#1f5d48','#edf5f1'],amber:['#9b6510','#755012','#f7f1e5'],red:['#b44d45','#8e3933','#f8ecea'],violet:['#6756a5','#504286','#f0edf8'],slate:['#526277','#3d4d61','#edf1f5']};
    const fonts={system:'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',manrope:'Manrope, "Segoe UI", sans-serif',georgia:'Georgia, "Times New Roman", serif',atkinson:'Atkinson Hyperlegible, "Segoe UI", sans-serif',nunito:'Nunito, "Segoe UI", sans-serif',source:'Source Sans 3, "Segoe UI", sans-serif',lato:'Lato, "Segoe UI", sans-serif'};
    const accent=accents[appearance.accent]||accents.teal;
    document.documentElement.style.setProperty('--primary',accent[0]);document.documentElement.style.setProperty('--primary-strong',accent[1]);document.documentElement.style.setProperty('--accent-tint',accent[2]);
    document.documentElement.style.setProperty('--app-font',fonts[appearance.font]||fonts.system);document.documentElement.style.setProperty('--text-scale',String(appearance.textSize/100));
    document.documentElement.dataset.density=appearance.density||'comfortable';document.documentElement.dataset.shape=appearance.shape||'soft';document.documentElement.dataset.width=appearance.width||'wide';document.documentElement.dataset.contrast=appearance.contrast?'high':'normal';
    localStorage.setItem('transport-ui-rows',String(appearance.rows||25));
    return appearance;
  };
  const apply=value=>{const mode=valid(value);document.documentElement.dataset.theme=mode;document.querySelectorAll('#theme-mode').forEach(select=>{select.value=mode});const dark=mode==='dark'||(mode==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#101820':'#f4f7f8');applyAppearance(readAppearance());return mode};
  const setMode=value=>{const mode=valid(value);try{localStorage.setItem(key,mode)}catch{}return apply(mode)};
  const setAppearance=value=>{const appearance={...readAppearance(),...value};try{localStorage.setItem(appearanceKey,JSON.stringify(appearance))}catch{}applyAppearance(appearance);return appearance};
  window.TransportTheme={getMode:read,setMode,getAppearance:readAppearance,setAppearance};
  apply(read());
  document.addEventListener('change',event=>{if(event.target?.matches('#theme-mode'))setMode(event.target.value)});
  window.addEventListener('storage',event=>{if(event.key===key)apply(valid(event.newValue))});
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if(read()==='system')apply('system')});
})();
