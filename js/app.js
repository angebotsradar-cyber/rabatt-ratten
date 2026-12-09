// Rabatt Ratten: Programmcode der Startseite
{
  // Schutz gegen Einbetten auf fremden Seiten (Clickjacking): auf der echten Domain nie in einem fremden Rahmen laufen
  if (window.top !== window.self && /(^|\.)rabattratten\.de$/.test(location.hostname)){
    try { window.top.location.replace(window.self.location.href); } catch (e) { document.documentElement.style.display = 'none'; }
  }
  // Fotos, die nicht laden: Bild und Bildnachweis entfernen (ohne Inline-Skript, wegen der Sicherheitsregeln)
  document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.hasAttribute('data-foto')){ const c = t.nextElementSibling && t.nextElementSibling.nextElementSibling; if (c && c.classList.contains('credit')) c.remove(); t.remove(); } }, true);
  // ---------- Hilfen ----------
  const DAY = 86400000;
  const now0 = new Date(); const today = new Date(now0.getFullYear(), now0.getMonth(), now0.getDate());
  const d = n => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
  const iso = dt => dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0');
  const parse = s => { const [y,m,dd] = s.split('-').map(Number); return new Date(y,m-1,dd); };
  const days = (a,b) => Math.round((b-a)/DAY);
  const fmtDate = dt => dt.toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'});
  const eur = n => n.toLocaleString('de-DE',{style:'currency',currency:'EUR'});
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const slug = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-');
  const store = {
    get(k,def){ try{ return JSON.parse(localStorage.getItem(k)) ?? def; }catch(e){ return def; } },
    set(k,v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  };
  const $ = id => document.getElementById(id);

  // ---------- Gezeichnete Symbolbilder (eigene SVGs, keine fremden Fotos) ----------
  const SH = 'fill="rgba(0,0,0,.12)"';
  const ART = {
    bottle:(c,a)=>`<rect x="52" y="6" width="16" height="16" rx="3" fill="${a}"/><path d="M50 22h20l6 14v46a6 6 0 0 1-6 6H50a6 6 0 0 1-6-6V36z" fill="${c}"/><rect x="44" y="46" width="32" height="20" fill="#fff" opacity=".85"/><rect x="50" y="53" width="20" height="5" rx="2" fill="${a}"/>`,
    can:(c,a)=>`<rect x="40" y="16" width="40" height="68" rx="6" fill="${c}"/><ellipse cx="60" cy="17" rx="20" ry="5" fill="#cfd5dc"/><rect x="40" y="40" width="40" height="18" fill="${a}"/><rect x="40" y="16" width="8" height="68" fill="#fff" opacity=".18"/>`,
    crate:(c,a)=>`${[30,46,62,78].map(x=>`<rect x="${x}" y="8" width="10" height="22" rx="3" fill="${a}"/>`).join('')}<rect x="20" y="28" width="80" height="56" rx="5" fill="${c}"/><rect x="30" y="40" width="60" height="10" rx="4" fill="#fff" opacity=".35"/><rect x="20" y="70" width="80" height="14" fill="#000" opacity=".1"/>`,
    carton:(c,a)=>`<path d="M42 26l9-16h18l9 16z" fill="${a}"/><rect x="42" y="26" width="36" height="60" fill="${c}"/><rect x="42" y="26" width="10" height="60" fill="#000" opacity=".08"/><circle cx="62" cy="54" r="10" fill="#fff" opacity=".85"/>`,
    jar:(c,a)=>`<rect x="40" y="10" width="40" height="12" rx="3" fill="${a}"/><rect x="36" y="22" width="48" height="62" rx="10" fill="${c}"/><rect x="40" y="42" width="40" height="22" rx="3" fill="#fff" opacity=".85"/><rect x="48" y="50" width="24" height="6" rx="3" fill="${a}"/>`,
    bag:(c,a)=>`<path d="M36 14h48l4 70H32z" fill="${c}"/><path d="M36 14h48v8H36z" fill="#000" opacity=".15"/><rect x="42" y="38" width="36" height="26" rx="4" fill="#fff" opacity=".85"/><circle cx="60" cy="51" r="7" fill="${a}"/>`,
    round:(c,a)=>`<ellipse cx="60" cy="82" rx="26" ry="4" ${SH}/><circle cx="60" cy="52" r="28" fill="${c}"/><circle cx="50" cy="42" r="8" fill="#fff" opacity=".3"/><path d="M60 26c2-8 8-12 16-12-2 8-8 12-16 12z" fill="${a}"/>`,
    banana:(c,a)=>`<path d="M22 30c10 40 52 56 82 36-6 14-30 26-52 20C34 80 20 56 22 30z" fill="${c}"/><path d="M28 40c12 30 44 42 70 30" stroke="${a}" stroke-width="3" fill="none" opacity=".6"/><rect x="18" y="24" width="8" height="10" rx="2" fill="#5b4a1f"/>`,
    cheese:(c,a)=>`<path d="M18 70l84-34v34z" fill="${a}"/><path d="M18 70h84v14H18z" fill="${c}"/><path d="M18 70l84-34v6L18 76z" fill="#fff" opacity=".25"/><circle cx="70" cy="60" r="5" fill="#000" opacity=".1"/><circle cx="88" cy="54" r="3" fill="#000" opacity=".1"/><circle cx="54" cy="78" r="3" fill="#000" opacity=".12"/>`,
    meat:(c,a)=>`<ellipse cx="60" cy="80" rx="40" ry="5" ${SH}/><path d="M20 48c0-22 34-30 56-24 18 5 28 20 22 36-6 16-34 22-54 16C28 72 20 62 20 48z" fill="${c}"/><path d="M30 50c4-14 30-20 46-14" stroke="${a}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    fish:(c,a)=>`<path d="M16 50c16-22 52-26 74 0-22 26-58 22-74 0z" fill="${c}"/><path d="M88 50l18-16v32z" fill="${a}"/><circle cx="32" cy="46" r="3.5" fill="#1b2430"/><path d="M50 38c6 6 6 18 0 24" stroke="#fff" stroke-width="2" fill="none" opacity=".5"/>`,
    bread:(c,a)=>`<ellipse cx="60" cy="80" rx="44" ry="5" ${SH}/><path d="M14 66c0-26 20-40 46-40s46 14 46 40c0 8-6 12-14 12H28c-8 0-14-4-14-12z" fill="${c}"/>${[38,56,74].map(x=>`<path d="M${x} 40l10 22" stroke="${a}" stroke-width="4" stroke-linecap="round"/>`).join('')}`,
    pump:(c,a)=>`<path d="M54 4h20v6H62v8h-8z" fill="${a}"/><rect x="54" y="16" width="12" height="10" fill="${a}"/><rect x="40" y="26" width="40" height="60" rx="10" fill="${c}"/><rect x="46" y="44" width="28" height="24" rx="4" fill="#fff" opacity=".85"/>`,
    roll:(c,a)=>`${[[24,46],[60,46],[42,18]].map(([x,y])=>`<rect x="${x}" y="${y}" width="36" height="38" rx="4" fill="${c}"/><ellipse cx="${x+18}" cy="${y}" rx="18" ry="5" fill="#fff"/><ellipse cx="${x+18}" cy="${y}" rx="5" ry="2" fill="${a}"/>`).join('')}`,
    box:(c,a)=>`<path d="M34 14h44l8 6v66H34z" fill="${c}"/><path d="M78 14l8 6v66l-8-4z" fill="#000" opacity=".15"/><rect x="40" y="30" width="32" height="34" rx="4" fill="#fff" opacity=".85"/><circle cx="56" cy="47" r="9" fill="${a}"/>`,
    bar:(c,a)=>`<rect x="20" y="30" width="80" height="40" rx="4" fill="${a}"/><path d="M60 30h40v40H60z" fill="${c}"/><rect x="66" y="40" width="28" height="20" rx="3" fill="#fff" opacity=".8"/>${[0,1,2].map(i=>`<rect x="${24+i*12}" y="34" width="9" height="14" rx="1.5" fill="#000" opacity=".2"/><rect x="${24+i*12}" y="52" width="9" height="14" rx="1.5" fill="#000" opacity=".2"/>`).join('')}`,
    tub:(c,a)=>`<rect x="26" y="28" width="68" height="12" rx="4" fill="${a}"/><path d="M30 40h60l-6 44H36z" fill="${c}"/><rect x="40" y="52" width="40" height="16" rx="3" fill="#fff" opacity=".8"/>`,
    eggs:(c,a)=>`<rect x="16" y="54" width="88" height="26" rx="5" fill="${c}"/>${[30,52,74,96].map(x=>`<ellipse cx="${x-4}" cy="48" rx="9" ry="12" fill="${a}"/>`).join('')}<rect x="16" y="54" width="88" height="6" fill="#000" opacity=".08"/>`,
    pack:(c,a)=>`<rect x="24" y="20" width="72" height="60" rx="8" fill="${c}"/><rect x="24" y="20" width="72" height="14" rx="8" fill="#fff" opacity=".25"/><rect x="34" y="42" width="52" height="26" rx="4" fill="#fff" opacity=".85"/><rect x="42" y="52" width="36" height="6" rx="3" fill="${a}"/>`,
    pizza:(c,a)=>`<circle cx="60" cy="50" r="34" fill="${c}"/><circle cx="60" cy="50" r="28" fill="${a}"/>${[[48,40],[70,44],[56,62],[72,62],[46,56]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#b3261e"/>`).join('')}`,
    tube:(c,a)=>`<g transform="rotate(-20 60 52)"><path d="M30 30h52l8 22-8 22H30z" fill="${c}"/><rect x="88" y="44" width="14" height="16" rx="3" fill="${a}"/><rect x="38" y="42" width="34" height="18" rx="3" fill="#fff" opacity=".85"/></g>`,
  };
  // ---------- Comic-Zeichnungen je Produktart (eigene SVGs, keine Fotos, keine Marken) ----------
  const O = 'stroke="#3a2a1d" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  const SW = `<ellipse cx="60" cy="82" rx="38" ry="4.5" fill="rgba(0,0,0,.13)"/>`;
  const hl = (d,op=.45) => `<path d="${d}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity="${op}"/>`;
  const PROD = {
    banane: () => `${SW}<path d="M24 26c4 34 34 52 76 40-4 12-30 22-52 16C28 76 18 52 24 26z" fill="#ffd93b" ${O}/><path d="M36 30c6 24 26 38 52 32" stroke="#e0a800" stroke-width="2.4" fill="none"/><path d="M30 22c4-8 10-10 14-8l-2 10z" fill="#7a5a24" ${O}/><path d="M18 38c10 30 44 42 72 28-12 22-60 18-72-28z" fill="#f2c200" ${O} opacity=".9"/>${hl('M30 34c6 16 14 24 24 30')}`,
    zitrone: () => `${SW}<path d="M16 46c6-14 22-22 38-18 18-2 36 8 44 22-8 14-26 22-44 20-18 2-34-8-38-24z" fill="#ffe03a" ${O}/><path d="M12 48l8-4-2 8z" fill="#f2c200" ${O}/><path d="M100 48l8-4-2 8z" fill="#f2c200" ${O}/><path d="M50 22c10-10 24-8 28-2-10 4-20 4-28 2z" fill="#52b043" ${O}/>${hl('M30 40c8-8 20-10 30-8')}`,
    orange: () => `${SW}<circle cx="46" cy="52" r="28" fill="#ff9a1f" ${O}/><path d="M44 24c2-8 10-12 18-10-2 8-10 12-18 10z" fill="#52b043" ${O}/>${hl('M30 44c4-8 12-12 20-12')}<circle cx="88" cy="56" r="20" fill="#ffb347" ${O}/><circle cx="88" cy="56" r="14" fill="#ffd27a"/>${[0,60,120,180,240,300].map(a=>`<path d="M88 56l${(14*Math.cos(a*Math.PI/180)).toFixed(1)} ${(14*Math.sin(a*Math.PI/180)).toFixed(1)}" stroke="#ff9a1f" stroke-width="2"/>`).join('')}`,
    clementine: () => `${SW}<circle cx="42" cy="54" r="22" fill="#ff8a1f" ${O}/><circle cx="82" cy="58" r="20" fill="#ffa033" ${O}/><path d="M40 33c2-6 8-8 14-6-2 6-8 8-14 6z" fill="#52b043" ${O}/><path d="M80 39c2-6 8-8 14-6-2 6-8 8-14 6z" fill="#52b043" ${O}/>${hl('M30 48c3-6 8-9 14-9')}${hl('M72 52c3-5 7-8 12-8')}`,
    moehre: () => `${SW}${[[28,0],[56,8],[84,-6]].map(([x,r],i)=>`<g transform="rotate(${r} ${x} 44)"><path d="M${x-8} 34h16l-8 46z" fill="${i==1?'#ff8c1a':'#ff7a00'}" ${O}/><path d="M${x-5} 44h6M${x-3} 56h6" stroke="#c85a00" stroke-width="2"/><path d="M${x} 34c-8-14-14-14-12-20 6 2 10 8 12 20zM${x} 34c2-12 8-18 12-18 0 6-6 12-12 18z" fill="#52b043" ${O}/></g>`).join('')}`,
    mango: () => `${SW}<path d="M22 46c4-20 28-30 52-26 22 4 32 22 24 38-8 16-34 22-52 14C30 68 18 60 22 46z" fill="#ffb02e" ${O}/><path d="M40 28c18-8 42-2 52 16-10-4-26-4-40 2-6-6-12-12-12-18z" fill="#ff6a3d" opacity=".75"/>${hl('M32 48c2-10 10-16 22-18')}<path d="M62 18c6-6 14-6 20-2-6 6-14 6-20 2z" fill="#52b043" ${O}/>`,
    tomate: () => `${SW}<circle cx="42" cy="54" r="24" fill="#f2382b" ${O}/><circle cx="84" cy="58" r="20" fill="#e82a1e" ${O}/><path d="M42 30l-8 4 6 2-2 6 6-4 6 4-2-6 6-2-8-4zM84 38l-6 3 5 1-1 5 5-3 5 3-1-5 5-1-6-3z" fill="#52b043" ${O}/>${hl('M28 52c2-8 8-14 14-14')}${hl('M74 56c2-6 6-10 10-10')}`,
    kartoffel: () => `${SW}<path d="M14 56c-2-16 16-26 32-24 14 2 24 14 18 28-6 14-34 18-46 8-2-4-4-8-4-12z" fill="#d9a35f" ${O}/><path d="M60 62c-4-14 8-26 24-26 16 0 26 12 20 26-6 14-38 18-44 0z" fill="#c98f4a" ${O}/>${[[30,46],[44,58],[78,50],[90,60],[70,64]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2" fill="#8a5a22"/>`).join('')}${hl('M24 48c4-6 10-8 16-8')}`,
    avocado: () => `${SW}<path d="M60 8c16 0 26 24 30 46 3 18-10 28-30 28S27 72 30 54C34 32 44 8 60 8z" fill="#3f7d2c" ${O}/><path d="M60 16c12 0 20 20 24 40 2 14-8 22-24 22S34 70 36 56c4-20 12-40 24-40z" fill="#c6e27a" ${O}/><circle cx="60" cy="58" r="13" fill="#8a5a22" ${O}/>${hl('M54 52c2-4 6-6 10-5',.5)}`,
    apfel: () => `${SW}<path d="M60 26c-10-8-34-6-38 16-4 24 14 42 26 40 6-1 8-3 12-3s6 2 12 3c12 2 30-16 26-40-4-22-28-24-38-16z" fill="#e8322a" ${O}/>${hl('M32 44c2-8 8-12 16-12')}<path d="M60 26c0-8 2-14 6-18" stroke="#6b4a22" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M64 14c8-8 18-6 22-2-8 6-16 6-22 2z" fill="#52b043" ${O}/>`,
    ananas: () => `${SW}<path d="M60 4c-4 8-14 8-12 18 4-6 10-6 12-6 2 0 8 0 12 6 2-10-8-10-12-18z" fill="#3f8f3a" ${O}/><path d="M44 18c-8 2-10 8-8 12 6-2 10-4 12-8zM76 18c8 2 10 8 8 12-6-2-10-4-12-8z" fill="#52b043" ${O}/><ellipse cx="60" cy="54" rx="26" ry="30" fill="#ffc72a" ${O}/>${[[42,38],[58,34],[74,38],[36,54],[52,52],[68,52],[84,54],[44,70],[60,68],[76,70]].map(([x,y])=>`<path d="M${x-6} ${y}l6-6 6 6-6 6z" fill="none" stroke="#c98a00" stroke-width="2"/>`).join('')}`,
    kiwi: () => `${SW}<ellipse cx="42" cy="54" rx="26" ry="24" fill="#8a6a3a" ${O}/><path d="M30 50c6-4 14-4 20 0" stroke="#6b4f26" stroke-width="2" fill="none"/><circle cx="84" cy="52" r="26" fill="#8a6a3a" ${O}/><circle cx="84" cy="52" r="21" fill="#7ac943"/><circle cx="84" cy="52" r="7" fill="#e9f7c8"/>${Array.from({length:10},(_,i)=>`<circle cx="${(84+13*Math.cos(i*.628)).toFixed(1)}" cy="${(52+13*Math.sin(i*.628)).toFixed(1)}" r="1.6" fill="#2b2118"/>`).join('')}`,
    brokkoli: () => `${SW}<path d="M52 80c-2-12-2-22-6-30h28c-4 8-4 18-6 30z" fill="#8fc65a" ${O}/>${[[36,38,16],[56,28,18],[78,38,16],[46,46,13],[68,48,13]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#3f9a3a" ${O}/>`).join('')}${hl('M30 34c4-6 10-8 16-6')}${hl('M50 22c4-4 10-4 14 0')}`,
    rosenkohl: () => `${SW}${[[36,52,19],[70,50,20],[54,32,17],[88,64,15]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#6fb04a" ${O}/><path d="M${x-r*.6} ${y-r*.2}c6 6 14 6 ${r*1.2} 0M${x} ${y-r*.9}c-4 8-4 14 0 ${r*1.7}" stroke="#3f7d2c" stroke-width="2" fill="none"/>`).join('')}`,
    kaffee: () => `${SW}${[[36,56,-30],[60,62,10],[84,56,40],[48,36,20],[72,36,-20],[60,18,0]].map(([x,y,r])=>`<g transform="rotate(${r} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="14" ry="10" fill="#6b3f1d" ${O}/><path d="M${x-12} ${y}c8-6 16 6 24 0" stroke="#2b1708" stroke-width="2.4" fill="none"/></g>`).join('')}`,
    tee: () => `${SW}<path d="M92 36c14 0 14 22-4 24" stroke="#3a2a1d" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M26 30h64v16c0 18-12 28-32 28S26 64 26 46z" fill="#fff" ${O}/><ellipse cx="58" cy="30" rx="32" ry="6" fill="#c25a1a" ${O}/><ellipse cx="58" cy="78" rx="40" ry="5" fill="#d9e3ef" ${O}/><path d="M54 24c-4-6 4-8 0-14M66 24c-4-6 4-8 0-14" stroke="#9aa7b5" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M40 46h36" stroke="#52b043" stroke-width="3"/>${hl('M32 40c0 8 2 14 6 18')}`,
    frischkaese: () => `${SW}<path d="M26 40h68l-6 38H32z" fill="#fff" ${O}/><rect x="22" y="30" width="76" height="14" rx="5" fill="#3b82d6" ${O}/><ellipse cx="60" cy="30" rx="30" ry="4" fill="#5fa0ee"/><path d="M36 54h48" stroke="#3b82d6" stroke-width="5" stroke-linecap="round"/><path d="M104 20l-18 36" stroke="#9aa7b5" stroke-width="5" stroke-linecap="round"/><path d="M104 20l-18 36" stroke="#e7edf3" stroke-width="2" stroke-linecap="round"/>`,
    lachs: () => `${SW}<path d="M12 50c10-22 46-30 70-14 14 8 24 14 28 18-8 6-18 8-28 8C54 72 22 72 12 50z" fill="#ff8a6b" ${O}/>${[[28,50],[44,44],[60,44],[76,44]].map(([x,y])=>`<path d="M${x} ${y-8}c-6 8-6 18 0 26" stroke="#ffd2c2" stroke-width="3.5" fill="none" stroke-linecap="round"/>`).join('')}<circle cx="102" cy="52" r="2.4" fill="#3a2a1d"/>${hl('M24 44c8-10 24-14 38-10',.4)}`,
    butter: () => `${SW}<path d="M14 54l18-18h74l-18 18z" fill="#fff3a6" ${O}/><path d="M14 54h74v24H14z" fill="#ffe14d" ${O}/><path d="M88 54l18-18v24l-18 18z" fill="#f2c200" ${O}/><path d="M50 54l18-18h38v12L88 54z" fill="#e9eef3" ${O}/><path d="M50 54h38v24H50z" fill="#d5dde6" ${O}/><path d="M60 64h18" stroke="#9aa7b5" stroke-width="3" stroke-linecap="round"/>`,
    joghurt: () => `${SW}<path d="M30 30h56l-6 48H36z" fill="#fff" ${O}/><path d="M32 46h52l-2 10H35z" fill="#ff6b9a"/><ellipse cx="58" cy="30" rx="28" ry="6" fill="#ff8fb4" ${O}/><circle cx="46" cy="28" r="4.5" fill="#d61f56"/><circle cx="64" cy="26" r="4" fill="#d61f56"/><path d="M94 12l-20 30" stroke="#c9d3de" stroke-width="5" stroke-linecap="round"/><ellipse cx="94" cy="12" rx="6" ry="4" transform="rotate(-50 94 12)" fill="#c9d3de" ${O}/>`,
    hack: () => `${SW}<path d="M12 78c-2-18 12-30 26-30 6-14 30-18 42-6 16 0 28 14 28 36z" fill="#e85a5a" ${O}/>${[[30,64],[50,54],[68,60],[88,66],[40,72],[78,50]].map(([x,y])=>`<path d="M${x-6} ${y}c4-5 8 5 12 0" stroke="#b02828" stroke-width="2.5" fill="none" stroke-linecap="round"/>`).join('')}${hl('M26 58c6-8 14-10 22-8')}`,
    pute: () => `${SW}<path d="M20 30c-6-10 6-18 12-12 4-6 14-2 12 6 18-2 40 6 52 22 6 8 0 16-10 14-14 0-22-6-30-8-8 6-20 4-26-4-4-6-4-12-10-18z" fill="#e8a45a" ${O}/><rect x="14" y="14" width="10" height="10" rx="5" fill="#fff4e0" ${O} transform="rotate(-30 19 19)"/><rect x="26" y="8" width="10" height="10" rx="5" fill="#fff4e0" ${O}/>${hl('M60 44c10 0 18 4 26 12',.5)}`,
    schwein: () => `${SW}<path d="M12 48c4-20 34-28 60-22 24 4 40 14 38 30-2 16-30 24-60 20C26 74 8 64 12 48z" fill="#f2b84b" ${O}/>${[[30,42],[48,34],[66,38],[84,44],[40,58],[62,56],[82,60]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3" fill="#d98a1d"/>`).join('')}<path d="M82 14c8 0 16 8 12 18-10 2-20-4-22-12 2-4 6-6 10-6z" fill="#ffe34d" ${O}/><path d="M80 22c4 0 8 2 10 6" stroke="#f2c200" stroke-width="2" fill="none"/>${hl('M24 48c6-10 18-14 30-12',.5)}`,
    milch: () => `${SW}<path d="M20 38c0-6 4-8 6-14h18c2 6 6 8 6 14v42H20z" fill="#fff" ${O}/><rect x="22" y="12" width="20" height="12" rx="3" fill="#3b82d6" ${O}/><rect x="22" y="48" width="20" height="18" rx="3" fill="#cfe4fb"/><path d="M70 36h32l-4 42H74z" fill="#fff" ${O}/><path d="M72 46h28l-2 32H74z" fill="#f4f8ff"/>${hl('M26 40v30',.8)}`,
    milchreis: () => `${SW}<path d="M18 46h84c0 24-18 34-42 34S18 70 18 46z" fill="#7aa6e0" ${O}/><path d="M22 46c2-14 16-20 38-20s36 6 38 20z" fill="#fff8e6" ${O}/>${[[36,40],[52,36],[70,38],[86,42],[60,44]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="4.5" ry="2" fill="#f2e2b8" transform="rotate(${x} ${x} ${y})"/>`).join('')}<circle cx="60" cy="30" r="6" fill="#d61f56" ${O}/><path d="M60 24c2-6 6-8 8-8" stroke="#52b043" stroke-width="2.5" fill="none"/><path d="M44 36l14 4M70 34l14 6" stroke="#9a5a22" stroke-width="3" stroke-linecap="round"/>`,
    muesli: () => `${SW}<path d="M16 42h88c0 26-20 38-44 38S16 68 16 42z" fill="#f4a63c" ${O}/><path d="M20 42c2-14 18-20 40-20s38 6 40 20z" fill="#e8c27a" ${O}/>${[[36,38,-20],[54,32,30],[72,36,-10],[88,40,20],[46,42,40],[64,42,-30]].map(([x,y,r])=>`<ellipse cx="${x}" cy="${y}" rx="7" ry="4" fill="#d9a441" ${O} transform="rotate(${r} ${x} ${y})"/>`).join('')}<circle cx="58" cy="26" r="6" fill="#d61f56" ${O}/><circle cx="78" cy="28" r="5" fill="#6a3fbf" ${O}/>`,
    chips: () => `${SW}${[[26,50,-20,'#ffb02e'],[58,56,15,'#ffc94d'],[86,46,-10,'#ffb02e'],[44,26,25,'#ffc94d'],[74,24,-25,'#ffb02e']].map(([x,y,r,c])=>`<path d="M${x-16} ${y+12}l16-28 16 28z" fill="${c}" ${O} transform="rotate(${r} ${x} ${y})"/><circle cx="${x}" cy="${y+2}" r="2" fill="#d98a1d"/><circle cx="${x-6}" cy="${y+7}" r="1.6" fill="#d98a1d"/>`).join('')}`,
    pasta: () => `${SW}<ellipse cx="60" cy="62" rx="46" ry="16" fill="#fff" ${O}/><ellipse cx="60" cy="58" rx="34" ry="10" fill="#f4f8ff"/><path d="M26 58c6-18 20-26 34-26s28 8 34 26c-12 8-56 8-68 0z" fill="#ffe27a" ${O}/>${[[34,54],[44,44],[56,38],[68,40],[80,46],[88,54],[50,52],[66,50]].map(([x,y],i)=>`<path d="M${x-12} ${y}c6-8 12 6 24 0" stroke="#e0b030" stroke-width="3.2" fill="none" stroke-linecap="round"/>`).join('')}<path d="M44 40c8-8 24-8 32 0-10 6-22 6-32 0z" fill="#e8322a" ${O}/><path d="M56 30c0-6 6-8 10-4-2 6-6 8-10 4z" fill="#52b043" ${O}/><path d="M98 10l-20 40" stroke="#c9d3de" stroke-width="3.5" stroke-linecap="round"/>`,
    pizza: () => `${SW}<circle cx="58" cy="48" r="38" fill="#e8b25a" ${O}/><circle cx="58" cy="48" r="31" fill="#ffd45a"/><path d="M58 48L96 40" stroke="#3a2a1d" stroke-width="2.4"/><path d="M58 48L84 76M58 48L30 74M58 48L22 40M58 48L34 18" stroke="#e8b25a" stroke-width="2"/>${[[44,36],[74,34],[66,60],[40,58],[56,24]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6.5" fill="#d33a2a" ${O}/>`).join('')}<path d="M52 44c2-3 6-3 8 0" stroke="#52b043" stroke-width="3" fill="none"/>`,
    fischstaebchen: () => `${SW}${[[22,24],[22,44],[22,64]].map(([x,y])=>`<rect x="${x}" y="${y}" width="62" height="16" rx="6" fill="#f2b84b" ${O}/><path d="M${x+8} ${y+5}h40M${x+8} ${y+11}h30" stroke="#d98a1d" stroke-width="2" stroke-linecap="round"/>`).join('')}<path d="M92 50a16 16 0 1 0 0 .1z" fill="#ffe34d" ${O}/><circle cx="92" cy="50" r="10" fill="#fff3a6"/>`,
    gemuese: () => `${SW}<path d="M18 42c0-14 20-22 42-22s42 8 42 22v34c0 4-4 6-8 6H26c-4 0-8-2-8-6z" fill="#cfe9ff" ${O}/><path d="M24 30h72" stroke="#3b82d6" stroke-width="5" stroke-linecap="round"/>${[[36,52],[50,60],[64,52],[78,60],[44,70],[70,70]].map(([x,y],i)=>i%3==0?`<circle cx="${x}" cy="${y}" r="6" fill="#52b043" ${O}/>`:i%3==1?`<rect x="${x-5}" y="${y-5}" width="10" height="10" rx="2" fill="#ff8a1f" ${O}/>`:`<circle cx="${x}" cy="${y}" r="5" fill="#ffd93b" ${O}/>`).join('')}`,
    cola: () => `${SW}<path d="M34 18h52l-6 62H40z" fill="#5b2e14" ${O}/><path d="M36 22h48l-1 6H37z" fill="#c9a07a"/><path d="M34 18h52" stroke="#3a2a1d" stroke-width="2.4"/><rect x="44" y="40" width="14" height="14" rx="3" fill="#e9f4ff" opacity=".85" ${O} transform="rotate(-12 51 47)"/><rect x="62" y="52" width="14" height="14" rx="3" fill="#e9f4ff" opacity=".85" ${O} transform="rotate(10 69 59)"/>${[[50,30],[68,34],[74,44],[56,62]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2" fill="#fff" opacity=".7"/>`).join('')}<path d="M70 4l8 30" stroke="#e8322a" stroke-width="4" stroke-linecap="round"/>`,
    saft: () => `${SW}<path d="M22 22h40l-4 58H26z" fill="#fff" ${O}/><path d="M24 36h36l-3 44H27z" fill="#ffa21f"/><rect x="26" y="8" width="32" height="14" rx="3" fill="#ff6b1a" ${O}/><circle cx="90" cy="60" r="20" fill="#ff9a1f" ${O}/><path d="M88 40c2-8 10-10 16-6-2 8-10 10-16 6z" fill="#52b043" ${O}/>${hl('M78 54c3-5 8-8 14-8')}`,
    berliner: () => `${SW}<ellipse cx="60" cy="52" rx="44" ry="28" fill="#d9964a" ${O}/><ellipse cx="60" cy="44" rx="38" ry="20" fill="#e8b068"/><path d="M24 56c12 8 60 8 72 0" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>${[[44,36],[60,32],[76,36],[52,44],[70,44]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`).join('')}<circle cx="94" cy="46" r="5" fill="#d61f56" ${O}/>${hl('M34 42c6-8 16-12 26-12',.55)}`,
    sekt: () => `${SW}<path d="M20 70c0-14 4-22 10-34l4-24h12l4 24c6 12 10 20 10 34z" fill="#1f5a3a" ${O}/><rect x="30" y="4" width="20" height="14" rx="3" fill="#ffd24d" ${O}/><path d="M80 18h20c0 22-6 30-10 34v22h8v6H82v-6h8V52c-4-4-10-12-10-34z" fill="#f7e9a0" fill-opacity=".8" ${O}/>${[[88,40],[92,30],[86,28],[94,44]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`).join('')}`,
    kaese: () => `${SW}<path d="M14 62l12-34 72 6 8 28z" fill="#ffd45a" ${O}/><path d="M14 62l12-34 4 36z" fill="#f2b84b" ${O}/><path d="M14 62h92v14H14z" fill="#f2b84b" ${O}/><path d="M26 28l72 6-8 4z" fill="#ffe99a" ${O}/>${[[52,48,6],[76,52,5],[88,42,3.5],[40,40,3],[64,38,3.5]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#e0a21a" ${O} stroke-width="1.6"/>`).join('')}`,
    gummi: () => `${SW}${[[32,56,'#ff3b3b',-10],[60,50,'#52b043',8],[88,56,'#ffc72a',-6]].map(([x,y,c,r])=>`<g transform="rotate(${r} ${x} ${y})"><circle cx="${x-9}" cy="${y-22}" r="5" fill="${c}" ${O}/><circle cx="${x+9}" cy="${y-22}" r="5" fill="${c}" ${O}/><circle cx="${x}" cy="${y-14}" r="9" fill="${c}" ${O}/><ellipse cx="${x}" cy="${y+6}" rx="11" ry="14" fill="${c}" ${O}/><circle cx="${x-4}" cy="${y-15}" r="1.6" fill="#3a2a1d"/><circle cx="${x+4}" cy="${y-15}" r="1.6" fill="#3a2a1d"/><path d="M${x-4} ${y-10}q4 3 8 0" stroke="#3a2a1d" stroke-width="1.6" fill="none"/></g>`).join('')}`,
    schoki: () => `${SW}<g transform="rotate(-8 60 46)"><rect x="18" y="18" width="84" height="56" rx="5" fill="#7a3e1d" ${O}/>${[0,1,2,3].map(i=>[0,1,2].map(j=>`<rect x="${22+i*20}" y="${22+j*17}" width="16" height="13" rx="2" fill="#9c5a2c"/>`).join('')).join('')}<path d="M18 50h84v24a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5z" fill="#e8322a" opacity=".92"/><rect x="34" y="56" width="52" height="12" rx="3" fill="#fff" opacity=".9"/></g>`,
    kekse: () => `${SW}<circle cx="42" cy="48" r="28" fill="#d9a05a" ${O}/><circle cx="82" cy="58" r="24" fill="#e8b068" ${O}/>${[[32,40],[48,36],[40,58],[54,52],[26,54],[74,52],[90,50],[82,66],[96,62]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="4.5" ry="3.5" fill="#5b2e14"/>`).join('')}${hl('M26 38c4-8 12-12 20-12',.5)}`,
    pralinen: () => `${SW}${[[32,54,'#5b2e14'],[60,48,'#8a4a1d'],[88,54,'#3a1f10']].map(([x,y,c])=>`<path d="M${x-14} ${y+4}h28l-4 22H${x-10}z" fill="#d6b85a" ${O}/><circle cx="${x}" cy="${y-4}" r="15" fill="${c}" ${O}/>${hl(`M${x-8} ${y-10}c3-4 7-6 11-6`,.5)}`).join('')}<path d="M52 40c4-6 12-6 16 0" stroke="#fff" stroke-width="2.4" fill="none" opacity=".6"/><circle cx="60" cy="40" r="2.5" fill="#ffd24d"/>`,
    gluehwein: () => `${SW}<path d="M92 34c16 0 16 26-6 26" stroke="#3a2a1d" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M24 24h62l-6 50c0 4-4 6-8 6H38c-4 0-8-2-8-6z" fill="#8c1d2a" ${O}/><path d="M26 24h58" stroke="#3a2a1d" stroke-width="2.4"/><path d="M52 16c-4-6 4-8 0-14M66 16c-4-6 4-8 0-14" stroke="#9aa7b5" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="82" cy="28" r="13" fill="#ffb02e" ${O} transform="translate(-6 0)"/><path d="M40 52l8 8 10-12 8 12 10-8" stroke="#c98a3e" stroke-width="3" fill="none"/>${hl('M34 34v28',.35)}`,
    bier: () => `${SW}<path d="M92 30c18 0 18 30-4 30" stroke="#3a2a1d" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M26 22h60l-5 56H31z" fill="#ffb81f" ${O}/><path d="M26 22h60" stroke="#3a2a1d" stroke-width="2.4"/><path d="M24 24c-4-12 8-18 14-10 4-8 18-8 22 0 6-8 18-2 14 8 6 4 2 12-4 12H28c-6 0-8-6-4-10z" fill="#fff" ${O}/>${[[40,46],[56,56],[68,42],[48,66],[72,64]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2" fill="#fff" opacity=".6"/>`).join('')}`,
    waschmittel: () => `${SW}<path d="M34 28h42v-8H58v-8h-8v8H34z" fill="#3b82d6" ${O}/><path d="M26 36c0-4 4-8 8-8h42c4 0 8 4 8 8v42a6 6 0 0 1-6 6H32a6 6 0 0 1-6-6z" fill="#2a8fe8" ${O}/><rect x="32" y="44" width="46" height="26" rx="5" fill="#fff" opacity=".9"/><path d="M55 48c-8 10-10 12-10 16a10 10 0 0 0 20 0c0-4-2-6-10-16z" fill="#2a8fe8"/><circle cx="92" cy="34" r="8" fill="#e9f4ff" ${O}/><circle cx="102" cy="52" r="5" fill="#e9f4ff" ${O}/><circle cx="92" cy="66" r="4" fill="#e9f4ff" ${O}/>`,
    shampoo: () => `${SW}<path d="M44 22h12v-8h-8V8h22v6h-8v8h6l4 8H40z" fill="#7b68c8" ${O}/><path d="M36 34c0-4 4-6 8-6h32c4 0 8 2 8 6v44a6 6 0 0 1-6 6H42a6 6 0 0 1-6-6z" fill="#a897f0" ${O}/><rect x="42" y="46" width="36" height="24" rx="5" fill="#fff" opacity=".9"/><path d="M60 50c-6 8-8 10-8 13a8 8 0 0 0 16 0c0-3-2-5-8-13z" fill="#7b68c8"/><circle cx="96" cy="60" r="5" fill="#a897f0" ${O}/><circle cx="102" cy="44" r="3.5" fill="#a897f0" ${O}/>`,
    windeln: () => `${SW}<path d="M14 26h92v14c0 20-16 36-46 36S14 60 14 40z" fill="#fff" ${O}/><path d="M14 26h92v8H14z" fill="#9cc9f5" ${O}/><rect x="8" y="26" width="16" height="12" rx="3" fill="#3b82d6" ${O}/><rect x="96" y="26" width="16" height="12" rx="3" fill="#3b82d6" ${O}/><path d="M40 50c6 8 34 8 40 0" stroke="#9cc9f5" stroke-width="3" fill="none"/><circle cx="60" cy="46" r="6" fill="#ffd93b" ${O}/>`,
    wurst: () => `${SW}<path d="M16 58c-6-14 6-26 20-24l50 8c14 2 22 12 16 24-6 12-22 12-34 8L30 70c-8-2-12-6-14-12z" fill="#c2563a" ${O}/>${hl('M30 46c14-4 36 0 56 6',.4)}<path d="M26 64c20 4 44 4 70-4" stroke="#ffd93b" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  };
  const art = (kind,c,a) => `<svg viewBox="0 0 120 90" aria-hidden="true">${(ART[kind]||ART.pack)(c,a)}</svg>`;

  // ---------- Kategorien ----------
  const CATS = [
    {id:'getraenke', name:'Getränke', icon:['bottle','#0b7a5c','#e8b62c'], bg:'#e6f4ef'},
    {id:'obst', name:'Obst & Gemüse', icon:['round','#e0412f','#3f8f3a'], bg:'#fdeceb'},
    {id:'fleisch', name:'Fleisch & Fisch', icon:['meat','#c24a4a','#f3d3c8'], bg:'#fbe9e7'},
    {id:'kuehl', name:'Milch & Käse', icon:['cheese','#f0c24a','#f7d870'], bg:'#fff6dc'},
    {id:'brot', name:'Brot & Backwaren', icon:['bread','#c98a3e','#8a5a22'], bg:'#f8eedf'},
    {id:'vorrat', name:'Vorrat & Frühstück', icon:['jar','#7a3e1d','#d9a441'], bg:'#f4ece4'},
    {id:'snacks', name:'Süßes & Snacks', icon:['bar','#6b3a1f','#9c5a2c'], bg:'#f3e7df'},
    {id:'tk', name:'Tiefkühl', icon:['pizza','#e3b26b','#f2d08a'], bg:'#e7f0fb'},
    {id:'drogerie', name:'Drogerie', icon:['pump','#7b68c8','#3f3393'], bg:'#efecfb'},
    {id:'haushalt', name:'Haushalt', icon:['roll','#9fb7cf','#5b7aa0'], bg:'#eaf0f6'},
  ];
  const CAT = Object.fromEntries(CATS.map(c=>[c.id,c]));

  // ---------- Einstellung: E-Mail-Adresse für Meldungen (leer lassen = nur Text zum Kopieren) ----------
  const MELDE_EMAIL = 'angebotsradar@gmail.com';

  // ---------- Echte Angebote aus daten/angebote.js ----------
  const DATA = window.ANGEBOTE || { angebote: [] };
  const OFFERS = (DATA.angebote || []).map(o => ({
    id:o.id, name:o.name, cat: CAT[o.kat] ? o.kat : 'vorrat', shop:o.shop, ort:o.ort||'', price:+o.preis, old:o.alt==null?null:+o.alt,
    qty:+o.menge||null, unit:['kg','l','Stück'].includes(o.einheit) ? o.einheit : null, from:o.von, to:o.bis, foto:o.bild||null, seen:!!o.gesehen,
    source:o.quelle, link:/^https:\/\//.test(o.link||'') ? o.link : null, note:o.hinweis||''
  })).filter(o => o.name && o.shop && isFinite(o.price) && o.price > 0 && (o.old == null || isFinite(o.old)) && /^\d{4}-\d\d-\d\d$/.test(o.from||'') && /^\d{4}-\d\d-\d\d$/.test(o.to||''));
  const allOffers = () => OFFERS;
  let favs = new Set([].concat(store.get('sr_favs',[])).filter(x => typeof x === 'string'));
  let curCat = store.get('sr_cat','');
  if (!CAT[curCat]) curCat = '';
  let view = store.get('sr_view','grid');

  // ---------- Zeitraum ----------
  function status(o){
    const f = parse(o.from), t = parse(o.to);
    if (t < today) return 'over';
    if (f > today) return 'soon';
    return days(today,t) <= 1 ? 'ending' : 'now';
  }
  function matchTime(o, mode){
    const s = status(o);
    if (mode === 'all') return true;
    if (s === 'over') return false;
    if (mode === 'now') return s === 'now' || s === 'ending';
    if (mode === 'soon') return s === 'soon';
    if (mode === 'week') return parse(o.from) <= d(6 - (today.getDay()+6)%7);
    return true;
  }
  function badge(o){
    const s = status(o);
    if (o.seen) { const n = days(parse(o.from), today); return `<span class="badge ${n<=3?'b-now':'b-end'}">gesehen ${n===0?'heute':n===1?'gestern':'am '+fmtDate(parse(o.from))}</span>`; }
    if (s === 'over') return `<span class="badge b-end">abgelaufen</span>`;
    if (s === 'soon') return `<span class="badge b-soon">ab ${days(today,parse(o.from))===1?'morgen':fmtDate(parse(o.from))}</span>`;
    if (s === 'ending') return `<span class="badge b-end">${days(today,parse(o.to))===0?'nur noch heute':'endet morgen'}</span>`;
    return `<span class="badge b-now">bis ${fmtDate(parse(o.to))}</span>`;
  }
  const savePct = o => o.old && o.old > o.price ? Math.round((1 - o.price/o.old)*100) : 0;
  const per = o => o.qty ? o.price / o.qty : Infinity;
  function unitText(o){
    if (!o.qty) return '';
    if (o.unit === 'Stück') return `${eur(per(o))}/Stk.`;
    return `${eur(per(o))}/${o.unit}`;
  }

  // ---------- Karten ----------
  // ---------- Zuordnung Produkt -> Zeichnung ----------
  const BILDREGELN = [
    [/milchreis/,'milchreis'],[/kasseler|schnitzel|schwein/,'schwein'],[/glühwein|gluehwein/,'gluehwein'],
    [/pralin|mon ch/,'pralinen'],[/keks/,'kekse'],[/schokolade|ritter sport|duplo|snickers/,'schoki'],
    [/banane/,'banane'],[/zitron/,'zitrone'],[/clementin|mandarin/,'clementine'],[/orange/,'orange'],[/möhre|karotte/,'moehre'],
    [/mango/,'mango'],[/tomate/,'tomate'],[/kartoffel/,'kartoffel'],[/avocado/,'avocado'],[/apfel|äpfel/,'apfel'],
    [/ananas/,'ananas'],[/kiwi/,'kiwi'],[/brokkoli/,'brokkoli'],[/rosenkohl/,'rosenkohl'],
    [/kaffee|jacobs|lavazza|segafredo/,'kaffee'],[/\btee\b|wintertee/,'tee'],[/frischkäse|buko/,'frischkaese'],
    [/spezi|coca|cola|fanta|sprite|mezzo|limo/,'cola'],[/bier|pils|warsteiner/,'bier'],
    [/lachs/,'lachs'],[/butter|lätta|margarine/,'butter'],[/joghurt|fruchtzwerge/,'joghurt'],
    [/müllermilch|\bmilch\b/,'milch'],[/hackfleisch|hack/,'hack'],[/pute|hähnchen|geflügel/,'pute'],
    [/müsli/,'muesli'],[/tortilla|chio/,'chips'],[/spaghetti|pasta|barilla|nudel/,'pasta'],
    [/pizza|flammkuchen|ofenfrische/,'pizza'],[/ketchup/,'ketchup'],[/saft|pfanner/,'saft'],[/berliner/,'berliner'],
    [/sekt|mumm/,'sekt'],[/fischstäbchen|backfisch/,'fischstaebchen'],[/käse|leerdammer|kaltbach|bergader|amsterdam|milram/,'kaese'],
    [/haribo|fruchtgummi/,'gummi'],[/persil|waschmittel/,'waschmittel'],[/shampoo/,'shampoo'],
    [/gemüse|frosta|pfannengericht/,'gemuese'],[/curry king|wurst/,'wurst']
  ];
  function motiv(o){
    const n = (o.name || '').toLowerCase();
    const h = BILDREGELN.find(([re]) => re.test(n));
    return h ? h[1] : (/windel/.test(n) ? 'windeln' : null);
  }
  function card(o){
    const pct = savePct(o), c = CAT[o.cat] || CAT.vorrat;
    const img = c.icon;
    const u = unitText(o);
    const foto = o.foto && /^https:\/\//.test(o.foto) ? o.foto : null;
    const mk = motiv(o);
    return `<article class="card">
      <div class="pic" style="background:${c.bg}">${mk && PROD[mk] ? `<svg viewBox="0 0 120 90" aria-hidden="true">${PROD[mk]()}</svg>` : art(img[0],img[1],img[2])}${foto?`<img src="${esc(foto)}" referrerpolicy="no-referrer" alt="${esc(o.name)}" loading="lazy" data-foto>`:''}<span class="sym">Symbolbild</span>${foto?`<span class="credit">Foto: ${/openbeautyfacts/.test(foto)?'Open Beauty Facts':/openfoodfacts/.test(foto)?'Open Food Facts':'Quelle'}</span>`:''}${pct?`<span class="save">−${pct} %</span>`:`<span class="save aktion" title="Der Händler nennt keinen Vergleichspreis">Aktion</span>`}</div>
      <button class="fav ${favs.has(o.id)?'on':''}" data-fav="${esc(o.id)}" title="Merken" aria-label="Merken" aria-pressed="${favs.has(o.id)}">★</button>
      <div class="body">
        <div class="info"><div class="shop"><b>${esc(o.shop)}</b>${o.ort?`<span class="ort" title="Regionales Angebot: ${esc(o.ort)}">regional</span>`:`<span class="ort">alle Filialen</span>`}</div><h3>${esc(o.name)}</h3>
          ${loc && naechste[o.shop] ? `<div class="near">Nächste Filiale: ${fmtKm(naechste[o.shop].d)}${naechste[o.shop].strasse?' · '+esc(naechste[o.shop].strasse):''}${naechste[o.shop].ort?', '+esc(naechste[o.shop].ort):''}</div>` : ''}
          <div class="small">${badge(o)}${u?' · '+u:''}${o.note?' · '+esc(o.note):''}${o.link?` · <a href="${esc(o.link)}" target="_blank" rel="noopener">Quelle</a>`:''}</div></div>
        <div class="prices"><span class="price">${eur(o.price)}</span>${o.old?`<span class="old">${eur(o.old)}</span>`:''}</div>${o.old && o.old > o.price ? `<span class="spar">Du sparst ${eur(o.old - o.price)}</span>` : ''}
      </div>
    </article>`;
  }

  // ---------- Ort & Umkreis ----------
  // Filialstandorte: daten/maerkte.js (aus OpenStreetMap, © OpenStreetMap-Mitwirkende, ODbL)
  // Weitere Regionen (z. B. Bremen) haben eigene Dateien (daten/regionen.js) und werden erst geladen, wenn ein Ort dort liegt.
  const FILIALEN = [], filialSchluessel = new Set();
  function addMD(md){
    for (const x of (md && md.m) || []){
      const f = { kette: md.ketten[x[0]], strasse: x[1], plz: x[2], ort: x[3], lat: x[4], lon: x[5], name: x[6] || '' };
      const key = f.kette + '|' + f.lat.toFixed(3) + '|' + f.lon.toFixed(3);
      if (filialSchluessel.has(key)) continue;       // liegt in zwei Regionsdateien (Grenzgebiet)
      filialSchluessel.add(key); FILIALEN.push(f);
    }
  }
  addMD(window.MAERKTE);
  const regionGeladen = {};
  function ladeRegionenFuer(l){
    if (!l) return;
    const dLat = (l.r || 10) / 111 + 0.05, dLon = (l.r || 10) / (111 * Math.cos(l.lat * Math.PI / 180)) + 0.05;
    for (const g of window.REGIONEN || []){
      if (regionGeladen[g.id]) continue;
      if (!g.boxen.some(b => l.lat + dLat >= b.s && l.lat - dLat <= b.n && l.lon + dLon >= b.w && l.lon - dLon <= b.o)) continue;
      regionGeladen[g.id] = new Promise(fertig => {
        const s = document.createElement('script');
        s.src = 'daten/' + g.datei;
        s.onload = () => { addMD((window.MAERKTE_REGION || {})[g.id]); fertig(); };
        s.onerror = () => { delete regionGeladen[g.id]; fertig(); };   // später erneut versuchen
        document.head.appendChild(s);
      }).then(() => { if (loc){ berechneUmkreis(); fillSelects(); render(); } });
    }
  }
  // Gebiete, für die regionale Angebote (Edeka, Rewe, Netto, Kaufland, famila) geprüft wurden
  const GEBIETE = Object.assign({ 'Hamburg, Pinneberg, Steinburg und Dithmarschen': [{ lat: 54.05, lon: 9.3, km: 38 }, { lat: 53.62, lon: 9.95, km: 40 }] }, DATA.gebiete || {});
  // Gespeicherten Ort nur übernehmen, wenn er gültig aussieht (Schutz vor manipuliertem Browserspeicher)
  const okLoc = l => l && typeof l === 'object' && isFinite(l.lat) && isFinite(l.lon) && [2,5,10,20,30,50].includes(+l.r) && typeof l.name === 'string'
    ? { name: l.name.slice(0, 80), lat: +l.lat, lon: +l.lon, r: +l.r } : null;
  let loc = okLoc(store.get('sr_loc', null));
  let naechste = {}, imKreis = [];
  const rad = x => x * Math.PI / 180;
  function km(a, b){
    const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat/2)**2 + Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2;
    return 12742 * Math.asin(Math.sqrt(h));
  }
  const fmtKm = d => d < 1 ? Math.round(d*1000/50)*50 + ' m' : d.toFixed(1).replace('.', ',') + ' km';
  function berechneUmkreis(){
    naechste = {}; imKreis = [];
    if (!loc) return;
    for (const f of FILIALEN){
      const d = km(loc, f);
      if (d > loc.r) continue;
      imKreis.push({ ...f, d });
      if (!naechste[f.kette] || d < naechste[f.kette].d) naechste[f.kette] = { ...f, d };
    }
    imKreis.sort((a, b) => a.d - b.d);
  }
  function imUmkreis(o){
    if (!naechste[o.shop]) return false;            // keine Filiale dieser Kette im Umkreis
    if (!o.ort) return true;                        // gilt in allen Filialen
    const g = [].concat(GEBIETE[o.ort] || []);
    return g.some(z => km(loc, z) <= z.km + loc.r);       // regionales Angebot: nur wenn das geprüfte Gebiet in der Nähe liegt
  }
  function renderOrt(){
    const box = $('ortInfo');
    $('hero').classList.toggle('kompakt', !!loc);
    if (!loc){ box.innerHTML = ''; return; }
    const proKette = {}, typ = $('fTyp').value;
    const sichtbar = imKreis.filter(f => !typ || marktart(f.kette) === typ);
    sichtbar.forEach(f => proKette[f.kette] = (proKette[f.kette] || 0) + 1);
    const mitAngebot = new Set(allOffers().filter(imUmkreis).map(o => o.shop));
    const ketten = Object.keys(proKette).sort((a, b) => (mitAngebot.has(b) - mitAngebot.has(a)) || proKette[b] - proKette[a]);
    const shop = $('fShop').value;
    const fehlt = ketten.filter(k => !mitAngebot.has(k));
    const regional = ketten.some(k => mitAngebot.has(k) && allOffers().some(o => o.shop === k && o.ort));
    const bundesweit = ketten.filter(k => mitAngebot.has(k) && allOffers().some(o => o.shop === k && !o.ort));
    box.innerHTML = `<div class="ortinfo-line"><strong>📍 ${sichtbar.length} ${sichtbar.length === 1 ? ({ Supermarkt: 'Supermarkt', Discounter: 'Discounter', Drogerie: 'Drogerie', Bio: 'Bioladen' }[typ] || 'Markt') : ({ Supermarkt: 'Supermärkte', Discounter: 'Discounter', Drogerie: 'Drogerien', Bio: 'Bioläden' }[typ] || 'Märkte')} im Umkreis von ${loc.r} km um ${esc(loc.name)}</strong>
      <button class="linkbtn" type="button" id="ortWeg">Ort entfernen</button></div>
      <div class="ortinfo-line" style="margin-top:6px">${ketten.map(k => mitAngebot.has(k)
        ? `<button type="button" class="chip ${shop === k ? 'on' : ''}" data-kette="${esc(k)}" title="Nur ${esc(k)} zeigen">${esc(k)} ${proKette[k]}</button>`
        : `<span class="chip leer" title="Für ${esc(k)} sind hier noch keine Angebote erfasst">${esc(k)} ${proKette[k]} · keine Angebote</span>`).join('')}</div>
      ${fehlt.length ? `<div class="regio-hinweis">ℹ️ Für <strong>${fehlt.map(esc).join(', ')}</strong> haben wir ${regional ? 'noch keine Angebote erfasst.' : 'in deiner Region noch keine Angebote. Diese Händler haben je Region andere Preise.'} ${bundesweit.length ? `<strong>${bundesweit.map(esc).join(', ')}</strong> gelten bundesweit bzw. im ganzen Gebiet.` : ''} Schau für diese Märkte direkt auf der Händlerseite nach oder <a href="#" data-go="melden">melde ein Angebot</a>.</div>` : ''}
      ${sichtbar.length ? `<details style="margin-top:6px"><summary class="linkbtn" style="display:inline">Alle Märkte anzeigen</summary><ul class="filialen">${sichtbar.slice(0, 300).map(f => `<li><strong>${esc(f.name || f.kette)}</strong> · ${fmtKm(f.d)}${f.strasse ? ' · ' + esc(f.strasse) : ''}${f.plz || f.ort ? ', ' + esc((f.plz + ' ' + f.ort).trim()) : ''}</li>`).join('')}</ul></details>` : '<div>Im Umkreis ist kein Markt der erfassten Ketten bekannt. Probier einen größeren Umkreis.</div>'}`;
  }
  function setLoc(l, feld = true){
    loc = l; store.set('sr_loc', l); ladeRegionenFuer(l);
    if (l && feld){ $('ortQ').value = l.name === 'deinem Standort' ? '' : l.name; $('ortR').value = String(l.r); }
    berechneUmkreis(); fillSelects(); render();
  }
  async function sucheOrt(text){
    const q = norm(text);
    if (!q) return null;
    const mitte = list => ({ lat: list.reduce((s, f) => s + f.lat, 0) / list.length, lon: list.reduce((s, f) => s + f.lon, 0) / list.length });
    // 1. Postleitzahl oder Ortsname aus der Filialliste (geht ohne Internetabfrage)
    const plz = (q.match(/\b\d{5}\b/) || [])[0];
    const ortText = q.replace(/\b\d{5}\b/, '').trim();
    // 1. Ortsliste aller Postleitzahlen und Orte (daten/orte.js, GeoNames), läuft nur im Browser
    const ORTE = (window.ORTE && window.ORTE.o) || [];
    let o = plz ? ORTE.filter(x => x[0] === plz && (!ortText || norm(x[1]).startsWith(ortText.split(' ')[0]))) : [];
    if (plz && !o.length) o = ORTE.filter(x => x[0] === plz);
    if (!o.length && ortText){
      o = ORTE.filter(x => norm(x[1]) === ortText);
      if (!o.length && ortText.length >= 3) o = ORTE.filter(x => norm(x[1]).startsWith(ortText));
      if (o.length){ const n = o[0][1]; o = o.filter(x => x[1] === n); }   // nur der erste passende Ortsname
    }
    // Gleichnamige Orte (z. B. Kappeln in Schleswig-Holstein und in Rheinland-Pfalz, viele "Burg"):
    // nicht mitteln, sondern in Gruppen je Ort teilen und die Gruppe mit den meisten Märkten in der Nähe nehmen.
    const besteGruppe = liste => {
      const gruppen = [];
      for (const x of liste){
        const p = { lat: x[2], lon: x[3] };
        const g = gruppen.find(g => g.name === x[1] && km(g.p, p) <= 25);
        if (g) g.e.push(x); else gruppen.push({ name: x[1], p, e: [x] });
      }
      for (const g of gruppen){
        const nah = FILIALEN.filter(f => km(f, g.p) <= 15);
        g.maerkte = nah.length;
        g.eigene = nah.filter(f => f.ort && norm(f.ort) === norm(g.name)).length;   // Märkte, die genau diesen Ortsnamen tragen (25746 -> Heide)
      }
      gruppen.sort((a, b) => (b.eigene - a.eigene) || (b.maerkte - a.maerkte) || (b.e.length - a.e.length));
      return gruppen[0];
    };
    if (o.length > 1 || (o.length && !plz)){
      let g = besteGruppe(o);
      // Kein Markt in der Nähe? Dann auch Orte wie "Burg (Dithmarschen)" oder "Burg auf Fehmarn" prüfen.
      if (!plz && !g.maerkte && ortText.length >= 3){
        const mehr = ORTE.filter(x => { const n = norm(x[1]); return n.startsWith(ortText + ' ') || n.startsWith(ortText + '('); });
        const g2 = mehr.length && besteGruppe(mehr);
        if (g2 && g2.maerkte) g = g2;
      }
      o = g.e;
    }
    if (o.length){
      const m = { lat: o.reduce((s, x) => s + x[2], 0) / o.length, lon: o.reduce((s, x) => s + x[3], 0) / o.length };
      return { name: plz ? plz + ' ' + o[0][1] : o[0][1], ...m };
    }
    // 2. Orte aus der Filialliste
    let treffer = plz ? FILIALEN.filter(f => f.plz === plz) : [];
    if (!treffer.length && ortText){
      treffer = FILIALEN.filter(f => f.ort && norm(f.ort) === ortText);
      if (!treffer.length && ortText.length >= 4) treffer = FILIALEN.filter(f => f.ort && (norm(f.ort).startsWith(ortText) || norm(f.ort).split(' ')[0] === ortText.split(' ')[0]));
    }
    if (treffer.length){
      const ort = treffer[0].ort || '';
      return { name: (plz ? plz + ' ' + ort : ort).trim(), ...mitte(treffer) };
    }
    // 3. Sonst Ortssuche von OpenStreetMap (Nominatim), auch für Dörfer ohne eigenen Markt
    const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=de&limit=1&accept-language=de&q=' + encodeURIComponent(text);
    const r = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error('Ortssuche nicht erreichbar');
    const d = await r.json();
    if (!d.length) return null;
    return { name: d[0].name || text, lat: +d[0].lat, lon: +d[0].lon };
  }
  let suchNr = 0;
  // Kein <form>-Absenden: in manchen eingebetteten Ansichten (z. B. Vorschau) sind Formulare gesperrt
  async function ortSuchen(){
    const text = $('ortQ').value.trim(), r = +$('ortR').value, nr = ++suchNr;
    if (!text){ setLoc(null); return; }
    qHinweis('');
    if (!/\d{5}/.test(text) && !ortTreffer(text) && trefferFuer(text) > 0){
      // Kein Ort, aber ein Produkt: in die Produktsuche übernehmen
      $('ortQ').value = loc ? (loc.name === 'deinem Standort' ? '' : loc.name) : '';
      $('q').value = text; lastQ = text; render();
      qHinweis(`<span>🔎 <strong>„${esc(text)}“</strong> ist kein Ort. Wir haben stattdessen nach dem Produkt gesucht.</span>`);
      const bar = document.getElementById('count');
      if (bar) window.scrollTo({ top: bar.getBoundingClientRect().top + window.scrollY - document.querySelector('header').offsetHeight - 8, behavior: 'smooth' });
      return;
    }
    // Gleicher Ort wie schon gewählt: nur den Umkreis übernehmen, nicht neu suchen
    if (loc && norm(text) === norm(loc.name)){ setLoc({ ...loc, r }); return; }
    $('ortInfo').textContent = 'Suche …';
    try {
      const l = await sucheOrt(text);
      if (nr !== suchNr) return;                    // inzwischen wurde neu gesucht
      if (!l){
        if (trefferFuer(text) > 0){
          // Kein Ort, aber ein Produkt: in die Produktsuche übernehmen
          $('ortQ').value = loc ? (loc.name === 'deinem Standort' ? '' : loc.name) : '';
          $('q').value = text; lastQ = text; renderOrt(); render();
          qHinweis(`<span>🔎 <strong>„${esc(text)}“</strong> ist kein Ort. Wir haben stattdessen nach dem Produkt gesucht.</span>`);
          const bar = document.getElementById('count');
          if (bar) window.scrollTo({ top: bar.getBoundingClientRect().top + window.scrollY - document.querySelector('header').offsetHeight - 8, behavior: 'smooth' });
          return;
        }
        $('ortInfo').textContent = `„${text}“ wurde nicht gefunden. Prüf die Schreibweise oder gib die Postleitzahl ein.`; return;
      }
      setLoc({ ...l, r });
      $('ortQ').blur();
    } catch {
      if (nr !== suchNr) return;
      $('ortInfo').innerHTML = `„${esc(text)}“ steht nicht in unserer Filialliste und die Ortssuche ist gerade nicht erreichbar. Gib die Postleitzahl ein oder nutze „Mein Standort“.`;
      if (loc) setTimeout(() => { if (nr === suchNr) renderOrt(); }, 6000);
    }
  }
  $('ortGo').addEventListener('click', ortSuchen);
  $('ortQ').addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); ortSuchen(); } });
  $('ortR').addEventListener('input', () => {
    const t = $('ortQ').value.trim();
    if (loc && (norm(t) === norm(loc.name) || (!t && loc.name === 'deinem Standort'))) setLoc({ ...loc, r: +$('ortR').value }, false);
    else if (t) ortSuchen();   // neuer Ort eingetippt: gleich mit dem neuen Umkreis suchen
  });
  $('ortQ').addEventListener('search', () => { if (!$('ortQ').value.trim() && loc) setLoc(null); });
  $('ortGeo').addEventListener('click', () => {
    if (!navigator.geolocation){ $('ortInfo').textContent = 'Dein Browser kann den Standort nicht bestimmen.'; return; }
    $('ortInfo').textContent = 'Standort wird bestimmt …';
    navigator.geolocation.getCurrentPosition(
      p => setLoc({ name: 'deinem Standort', lat: p.coords.latitude, lon: p.coords.longitude, r: +$('ortR').value }),
      () => { $('ortInfo').textContent = 'Dein Standort ist nicht verfügbar (nicht erlaubt oder in dieser Ansicht gesperrt). Gib stattdessen deinen Ort oder deine Postleitzahl ein.'; },
      { timeout: 10000, maximumAge: 600000 });
  });
  document.addEventListener('click', e => {
    if (e.target.id === 'ortWeg'){ $('ortQ').value = ''; setLoc(null); }
    const k = e.target.closest('[data-kette]');
    if (k){ const v = k.dataset.kette; fillSelects(); $('fShop').value = $('fShop').value === v ? '' : v; render(); }
  });

  // ---------- Filter & Liste ----------
  // Suche: Umlaute, Bindestriche, Groß-/Kleinschreibung und einfache Mehrzahl egal
  const norm = t => String(t||'').toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u').replace(/[^a-z0-9,.]+/g,' ').trim();
  const stem = w => w.length > 4 ? w.replace(/(en|n|e|s)$/,'') : w;
  const SYN = { hahnch:['hahnchen','huhn','chicken','geflugel','pute','ente'], huhn:['hahnchen','huhn','chicken'], chicken:['hahnchen','chicken','wings','nugget'],
    nudel:['nudel','pasta','spaghetti','penne','fusilli','farfalle','tagliatelle'], pasta:['pasta','spaghetti','penne','fusilli','farfalle','tagliatelle','nudel'],
    hack:['hack'], wurst:['wurst','wurstchen','salami','mettend','kabanossi'], getrank:['getrank','saft','cola','sekt','wein','bier','tee','wasser'],
    jogurt:['joghurt','jogurt'], kaffe:['kaffee','jacobs','tchibo','lavazza','segafredo','espresso','kronung','bellarom','dallmayr','crema','barista','nescafe','tassimo','kapseln'], kase:['kase','leerdammer','old amsterdam','gouda','mozzarella','kaltbach','buko','cheddar','babybel'], bier:['bier','pils','warsteiner','beck','astra','veltins','lammsbrau','radler','krombacher','jever'], kartoffel:['kartoffel','pommes'], sussigkeit:['schoko','keks','kekse','riegel','gummi','pralin'],
    schokolad:['schoko','ritter sport','milka','merci','ferrero','rocher','schogetten','duplo','kinder','pralin','mon cheri','snickers','choco','kitkat','toblerone','lindt'], schoko:['schoko','ritter sport','milka','merci','ferrero','rocher','schogetten','duplo','kinder','pralin','mon cheri','snickers','choco'] };
  const searchWords = () => norm($('q').value).split(' ').filter(Boolean).map(stem);
  const hay = o => norm(o.name+' '+o.shop+' '+o.ort+' '+(o.note||'')+' '+(o.ort?'':'bundesweit alle filialen'));
  function matchWord(h, w){
    const alts = SYN[w] || [w];
    if (w === 'kase') h = h.replace(/leberkase/g, ' ');   // Leberkäse ist kein Käse
    return alts.some(a => h.includes(a));
  }
  // Marktart je Kette (für den Filter "Marktart")
  const MARKTART = {
    'Lidl': 'Discounter', 'Aldi Nord': 'Discounter', 'Aldi Süd': 'Discounter', 'Netto': 'Discounter', 'Netto (Scottie)': 'Discounter', 'Penny': 'Discounter', 'Norma': 'Discounter',
    'dm': 'Drogerie', 'Rossmann': 'Drogerie', 'Budni': 'Drogerie',
    "denn's Biomarkt": 'Bio', 'Biomarkt': 'Bio',
  };
  const marktart = kette => MARKTART[kette] || 'Supermarkt';
  function filtered(ignoreCat){
    const words = searchWords();
    const shop = $('fShop').value, time = $('fTime').value, typ = $('fTyp').value;
    // Während der Suche auch Angebote zeigen, die erst in den nächsten Tagen starten
    const t = words.length && time === 'now' ? 'open' : time;
    return allOffers().filter(o => {
      if (shop && o.shop !== shop) return false;
      if (typ && marktart(o.shop) !== typ) return false;
      if (loc && !imUmkreis(o)) return false;
      if (!ignoreCat && curCat && o.cat !== curCat) return false;
      if (t === 'open' ? status(o) === 'over' : !matchTime(o, t)) return false;
      if (!words.length) return true;
      const h = hay(o);
      return words.every(w => matchWord(h, w));
    });
  }
  function renderCats(){
    const base = filtered(true);
    if (curCat && !$('q').value.trim() && !base.some(o => o.cat === curCat)){ curCat = ''; store.set('sr_cat',''); }
    const n = id => base.filter(o=>!id || o.cat===id).length;
    $('cats').innerHTML = [{id:'',name:'Alle',icon:['pack','#0b7a5c','#e8b62c']}].concat(CATS.filter(c => n(c.id) || curCat === c.id)).map(c =>
      `<button class="cat ${curCat===c.id?'active':''}" data-cat="${c.id}" role="tab" aria-selected="${curCat===c.id}">${art(c.icon[0],c.icon[1],c.icon[2])}<span>${c.name}</span><small>${n(c.id)}</small></button>`).join('');
  }
  function fillSelects(){
    const typ = $('fTyp').value;
    const shops = [...new Set(allOffers().filter(o => (!loc || imUmkreis(o)) && (!typ || marktart(o.shop) === typ)).map(o=>o.shop))].sort((a,b)=>a.localeCompare(b,'de'));
    const cur = $('fShop').value;
    $('fShop').innerHTML = '<option value="">Alle Händler</option>' + shops.map(s=>`<option>${esc(s)}</option>`).join('');
    $('fShop').value = shops.includes(cur) ? cur : '';
    $('shopList').innerHTML = shops.map(s=>`<option value="${esc(s)}">`).join('');
    $('rCat').innerHTML = CATS.map(c=>`<option value="${c.id}">${c.name}</option>`).join('');
  }
  const SORT = { save:(a,b)=>savePct(b)-savePct(a), unit:(a,b)=>per(a)-per(b), price:(a,b)=>a.price-b.price, new:(a,b)=>parse(b.from)-parse(a.from) };
  const LIST_SCHRITT = 60;
  let listLimit = LIST_SCHRITT, letzterListKey = '';
  function render(){
    renderOrt();
    renderCats();
    $('fShop').classList.toggle('on', !!$('fShop').value);
    $('fTyp').classList.toggle('on', !!$('fTyp').value);
    $('fTime').classList.toggle('on', $('fTime').value !== 'now');
    $('reset').classList.toggle('show', !!($('q').value || $('fShop').value || $('fTyp').value || curCat || $('fTime').value !== 'now'));
    const list = filtered(false).sort(SORT[$('fSort').value]);
    const qv = $('q').value.trim();
    $('listTitel').textContent = qv ? `Treffer für „${qv}“` : loc ? `Angebote rund um ${loc.name === 'deinem Standort' ? 'dich' : loc.name}` : curCat ? CAT[curCat].name : 'Top-Angebote dieser Woche';
    $('count').textContent = (list.length === 1 ? '1 Angebot' : list.length + ' Angebote') + (qv ? ` für „${qv}“` : '') + (curCat ? ' in ' + CAT[curCat].name : '');
    $('list').className = 'grid' + (view==='list'?' list':'');
    $('favList').className = $('list').className;
    $('vGrid').classList.toggle('active', view==='grid'); $('vList').classList.toggle('active', view==='list');
    const listKey = [qv, $('fShop').value, $('fTyp').value, curCat, $('fTime').value, $('fSort').value, loc ? loc.name + loc.r : ''].join('|');
    if (listKey !== letzterListKey) { letzterListKey = listKey; listLimit = LIST_SCHRITT; }
    let mehr = $('mehrBox');
    if (!mehr) { mehr = document.createElement('div'); mehr.id = 'mehrBox'; mehr.className = 'mehrbox'; $('list').after(mehr);
      mehr.addEventListener('click', e => { if (e.target.closest('button')) { listLimit += LIST_SCHRITT; render(); } }); }
    const rest = list.length - listLimit;
    mehr.innerHTML = rest > 0 ? `<button type="button" class="mehrknopf">Weitere Angebote anzeigen (${rest} übrig)</button>` : '';
    $('list').innerHTML = list.length ? list.slice(0, listLimit).map(card).join('') :
      (OFFERS.length ? `<div class="empty">Keine passenden Angebote gefunden.<br>${qv ? 'Prüf die Schreibweise oder such nach einem allgemeineren Wort (z. B. „Käse“ statt „Gouda jung“).<br>' : ''}${loc ? `Für den Umkreis um ${esc(loc.name)} sind keine passenden Angebote erfasst. Probier einen größeren Umkreis.<br>` : ''}${curCat||$('fShop').value||$('fTyp').value ? '<button class="reset show" id="emptyReset" type="button">Alle Kategorien und Händler zeigen</button><br>' : ''}Oder <a href="#" data-go="melden">melde ein Angebot</a>.</div>` : `<div class="empty">Noch keine Angebote geladen. Die Datei daten/angebote.js fehlt oder ist leer.</div>`);
    const fl = allOffers().filter(o => favs.has(o.id));
    $('favCount').textContent = favs.size ? `(${favs.size})` : '';
    $('favList').innerHTML = fl.length ? fl.map(card).join('') : `<div class="empty">Noch nichts gemerkt. Tippe bei einem Angebot auf ★.</div>`;
  }

  // ---------- Navigation & Ereignisse ----------
  function go(v){
    document.querySelectorAll('section.view').forEach(s=>s.classList.toggle('active', s.id==='v-'+v));
    document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active', b.dataset.go===v));
    window.scrollTo(0,0);
  }
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g){ e.preventDefault(); go(g.dataset.go); return; }
    const c = e.target.closest('[data-cat]');
    if (c){ curCat = c.dataset.cat; store.set('sr_cat',curCat); render(); return; }
    const f = e.target.closest('[data-fav]');
    if (f){ const id = f.dataset.fav; favs.has(id) ? favs.delete(id) : favs.add(id); store.set('sr_favs',[...favs]); render(); }
  });
  let lastQ = '';
  function onSearch(){
    const v = $('q').value.trim();
    if (!$('v-suche').classList.contains('active')) go('suche');
    // Neue Suche startet in allen Kategorien, damit nichts versteckt bleibt
    if (v && !lastQ && curCat){ curCat=''; store.set('sr_cat',''); }
    lastQ = v; if (!v) qHinweis(''); render();
  }
  // ---------- Eine Suchleiste für alles: erkennt Orte und Postleitzahlen ----------
  // Tippt jemand oben einen Ort ein (z. B. "Heide" oder "25746") und gibt es dafür keine Produkttreffer,
  // wird automatisch die Ortssuche benutzt. "penny heide" sucht Penny-Angebote rund um Heide.
  const ORTE_L = () => (window.ORTE && window.ORTE.o) || [];
  const FUELL = new Set(['angebote','angebot','in','bei','aus','um','und','im','fur','nahe','nah','der','die','das']);
  function ortTreffer(text){
    const q = norm(text);
    if (!q || q.length < 3) return null;
    if (/^\d{5}$/.test(q)) return ORTE_L().some(x => x[0] === q) ? q : null;
    const x = ORTE_L().find(x => norm(x[1]) === q);
    return x ? x[1] : null;
  }
  // Zählt Angebote, deren Name oder Händler zum Text passt (ohne Hinweistexte wie "geprüft für ... Itzehoe")
  function trefferFuer(text){
    const w = norm(text).split(' ').filter(Boolean).map(stem);
    if (!w.length) return 0;
    return OFFERS.filter(o => { const h = norm(o.name + ' ' + o.shop); return w.every(x => matchWord(h, x)); }).length;
  }
  function qHinweis(html){ const h = $('qHinweis'); h.innerHTML = html; h.hidden = !html; }
  let ortTimer = null, ortCheckNr = 0;
  async function pruefeOrtInSuche(){
    clearTimeout(ortTimer);
    const nr = ++ortCheckNr;
    const roh = $('q').value.trim();
    if (!roh){ qHinweis(''); return; }
    const woerter = roh.split(/\s+/).filter(w => !FUELL.has(norm(w)));
    if (!woerter.length) return;
    const varianten = [[woerter.join(' '), '']];
    if (woerter.length > 1){
      varianten.push([woerter[woerter.length - 1], woerter.slice(0, -1).join(' ')], [woerter[0], woerter.slice(1).join(' ')]);
      if (woerter.length > 2) varianten.push([woerter.slice(-2).join(' '), woerter.slice(0, -2).join(' ')]);
    }
    for (const [ortText, rest] of varianten){
      const ort = ortTreffer(ortText);
      if (!ort) continue;
      const istSchon = loc && (norm(loc.name) === norm(ort) || norm(loc.name).startsWith(norm(ort) + ' '));
      const regional = ORTE_L().some(x => (x[0] === ort || norm(x[1]) === norm(ort)) && /^2[0-5]/.test(x[0]));
      if (trefferFuer(roh) === 0 && regional){
        // Keine Produkttreffer: Ort übernehmen, Rest bleibt als Produktsuche stehen
        $('q').value = rest; lastQ = rest;
        if (!istSchon){ $('ortQ').value = ort; await ortSuchen(); }
        if (nr !== ortCheckNr) return;
        render();
        qHinweis(`<span>📍 <strong>„${esc(ort)}“</strong> ist ${/^\d{5}$/.test(ort) ? "eine Postleitzahl" : "ein Ort"}. Wir zeigen dir die Angebote rund um <strong>${esc(loc ? loc.name : ort)}</strong>${rest ? ` für „${esc(rest)}“` : ''}.</span>`);
        const bar = document.getElementById('count');
        if (bar) window.scrollTo({ top: bar.getBoundingClientRect().top + window.scrollY - document.querySelector('header').offsetHeight - 8, behavior: 'smooth' });
        return;
      }
      if ((!rest || !regional) && !istSchon){
        // Es gibt Produkttreffer, aber das Wort ist auch ein Ort: Knopf anbieten
        qHinweis(`<span>Meintest du den Ort <strong>${esc(ort)}</strong>?</span><button type="button" data-ortwahl="${esc(ort)}">Angebote in ${esc(ort)} zeigen</button>`);
        return;
      }
    }
    qHinweis('');
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-ortwahl]');
    if (!b) return;
    $('q').value = ''; lastQ = ''; qHinweis('');
    $('ortQ').value = b.dataset.ortwahl; await ortSuchen(); render();
  });
  $('q').addEventListener('input', () => { qHinweis(''); clearTimeout(ortTimer); ortTimer = setTimeout(pruefeOrtInSuche, 900); });
  $('q').addEventListener('input', onSearch);
  $('q').addEventListener('search', onSearch);
  $('q').addEventListener('keydown', e => {
    if (e.key === 'Enter'){ e.preventDefault(); $('q').blur(); pruefeOrtInSuche(); const bar = document.getElementById('count'); if (bar) window.scrollTo({top: bar.getBoundingClientRect().top + window.scrollY - document.querySelector('header').offsetHeight - 8}); }
    if (e.key === 'Escape'){ $('q').value=''; onSearch(); }
  });
  document.addEventListener('click', e => { if (e.target.id === 'emptyReset'){ $('fShop').value=''; $('fTyp').value=''; fillSelects(); curCat=''; store.set('sr_cat',''); render(); } });
  ['fShop','fTime','fSort'].forEach(id => $(id).addEventListener('input', render));
  $('fTyp').addEventListener('input', () => { fillSelects(); render(); });
  $('reset').onclick = () => { $('q').value=''; lastQ=''; $('fShop').value=''; $('fTyp').value=''; $('fTime').value='now'; curCat=''; fillSelects(); store.set('sr_cat',''); render(); };
  $('statN').textContent = OFFERS.length;
  if (DATA.stand) $('stand').textContent = 'Stand: ' + new Date(DATA.stand).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}) + ' Uhr.';
  $('vGrid').onclick = () => { view='grid'; store.set('sr_view',view); render(); };
  $('vList').onclick = () => { view='list'; store.set('sr_view',view); render(); };

  // ---------- Melden ----------
  const resetDates = () => { $('rFrom').value = iso(today); $('rTo').value = iso(d(6)); };
  resetDates();
  $('reportForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('rName').value.trim(), shop = $('rShop').value.trim();
    const price = parseFloat($('rPrice').value), old = parseFloat($('rOld').value);
    const from = $('rFrom').value, to = $('rTo').value;
    let err = '';
    if (!name || !shop) err = 'Bitte Produkt und Händler angeben.';
    else if (!(price > 0)) err = 'Bitte einen gültigen Angebotspreis angeben.';
    else if (!from || !to || to < from) err = 'Bitte einen gültigen Zeitraum angeben (bis ≥ ab).';
    else if (!isNaN(old) && old <= price) err = 'Der Normalpreis sollte höher als der Angebotspreis sein.';
    $('rErr').textContent = err; if (err) return;
    const meldung = { name, kat:$('rCat').value, shop, ort:$('rOrt').value.trim()||null, preis:price, alt:isNaN(old)?null:old, von:from, bis:to, hinweis:$('rNote').value.trim()||null };
    const text = `Neues Angebot für Rabatt Ratten:\n${name} bei ${shop}${meldung.ort?' in '+meldung.ort:''}\n${eur(price)}${meldung.alt?' statt '+eur(meldung.alt):''}, gültig ${from} bis ${to}\n${meldung.hinweis||''}\n\nCode für das Eintrage-Werkzeug (bitte nicht ändern):\nANGEBOT:${JSON.stringify(meldung)}`;
    $('rOut').value = text; $('rOut').style.display = 'block';
    if (MELDE_EMAIL) {
      const href = `mailto:${MELDE_EMAIL}?subject=${encodeURIComponent('Angebot: '+name)}&body=${encodeURIComponent(text)}`;
      $('rOk').innerHTML = `Fast fertig! <a href="${esc(href)}">Meldung per E-Mail senden</a> oder den Text unten kopieren und an ${esc(MELDE_EMAIL)} schicken.`;
    } else {
      $('rOk').textContent = 'Meldung erstellt. Kopiere den Text unten und schick ihn uns.';
    }
    $('rOk').style.display='block';
  });

  if (curCat && !CAT[curCat]) curCat = '';
  if (loc){ $('ortQ').value = loc.name === 'deinem Standort' ? '' : loc.name; $('ortR').value = String(loc.r); }
  ladeRegionenFuer(loc); berechneUmkreis(); fillSelects(); render();
  // Ort aus der Adresse übernehmen (Links von den Ortsseiten: /?ort=Itzehoe)
  const urlOrt = new URLSearchParams(location.search).get('ort');
  if (urlOrt && urlOrt.trim().length <= 60){
    $('ortQ').value = urlOrt.trim(); ortSuchen();
    history.replaceState(null, '', location.pathname);
  }
}
