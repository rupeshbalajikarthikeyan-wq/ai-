// Dragon AI: turns the AI's text (markdown + LaTeX) into clean chat HTML.
(function(){
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':'⁺','-':'⁻','n':'ⁿ'};

// Readable fallback when KaTeX is not available (e.g. offline)
function texToText(t){
 let s=String(t);
 for(let i=0;i<6;i++)s=s.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g,(m,a,b)=>`(${a})/(${b})`);
 s=s.replace(/\\sqrt\s*\{([^{}]*)\}/g,'√($1)').replace(/\\sqrt\s*(\w)/g,'√$1')
  .replace(/\\text\s*\{([^{}]*)\}/g,'$1').replace(/\\(?:mathrm|mathbf|operatorname)\s*\{([^{}]*)\}/g,'$1')
  .replace(/\\left|\\right/g,'').replace(/\\(?:,|;|:|!|quad|qquad)/g,' ')
  .replace(/\\times/g,'×').replace(/\\cdot/g,'·').replace(/\\div/g,'÷').replace(/\\pm/g,'±')
  .replace(/\\leq?|\\le\b/g,'≤').replace(/\\geq?|\\ge\b/g,'≥').replace(/\\neq|\\ne\b/g,'≠').replace(/\\approx/g,'≈')
  .replace(/\\pi/g,'π').replace(/\\theta/g,'θ').replace(/\\alpha/g,'α').replace(/\\beta/g,'β').replace(/\\infty/g,'∞')
  .replace(/\\Rightarrow|\\implies/g,'⇒').replace(/\\to|\\rightarrow/g,'→').replace(/\\circ/g,'°').replace(/\\%/g,'%')
  .replace(/\^\{([0-9n+\-]+)\}/g,(m,a)=>[...a].map(c=>SUP[c]||c).join('')).replace(/\^([0-9n])/g,(m,a)=>SUP[a])
  .replace(/\\\\/g,'\n').replace(/[{}]/g,'').replace(/\\([a-zA-Z]+)/g,'$1');
 return s.trim();
}
// Load KaTeX ONLY when a reply actually contains maths (zero CDN cost on normal startup).
// Offline or blocked CDN? The readable texToText() fallback below works with no network at all.
let katexTried=false;
function ensureKatex(){
 if(window.katex||katexTried)return;katexTried=true;
 const css=document.createElement('link');css.rel='stylesheet';css.href='https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css';document.head.appendChild(css);
 const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js';
 s.onload=()=>{katexTried=!!window.katex;if(window.katex&&typeof renderChat==='function')renderChat()};
 s.onerror=()=>{};document.head.appendChild(s);
}
function mathHTML(tex,display){
 if(!window.katex)ensureKatex();
 if(window.katex){try{return window.katex.renderToString(tex.trim(),{displayMode:display,throwOnError:false})}catch(e){}}
 return `<span class="${display?'math-block':'math-inline'}">${esc(texToText(tex))}</span>`;
}

function inline(s){
 s=esc(s);
 s=s.replace(/!\[([^\]]*)\]\((https:\/\/[^)\s]+)\)/g,(m,alt,u)=>`<a href="${u}" target="_blank" rel="noopener"><img class="gen-img" src="${u}" alt="${alt}" loading="lazy" onerror="this.replaceWith(dragonImgErr())"></a>`);
 s=s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
 s=s.replace(/\*\*([^*\n]+?)\*\*/g,'<b>$1</b>').replace(/__([^_\n]+?)__/g,'<b>$1</b>');
 s=s.replace(/(^|[^*\w])\*([^*\n]+?)\*(?!\*)/g,'$1<i>$2</i>');
 return s;
}

function blocks(text){
 const L=text.split('\n');let out='';let i=0;
 const isTableSep=l=>/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(l||'');
 const cells=l=>l.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(c=>c.trim());
 const listRe=/^(\s*)([-*+•]|\d+[.)])\s+(.*)$/;
 while(i<L.length){
  const line=L[i];
  if(!line.trim()){i++;continue}
  let m;
  if(m=line.match(/^(#{1,6})\s+(.*)$/)){out+=`<h${Math.min(6,m[1].length+2)}>${inline(m[2])}</h${Math.min(6,m[1].length+2)}>`;i++;continue}
  if(/^\s*([-*_])\1{2,}\s*$/.test(line)){out+='<hr>';i++;continue}
  if(line.includes('|')&&isTableSep(L[i+1])){
   const head=cells(line);i+=2;const rows=[];
   while(i<L.length&&L[i].includes('|')&&L[i].trim()){rows.push(cells(L[i]));i++}
   out+='<div class="tblwrap"><div class="tbl"><table><thead><tr>'+head.map(c=>`<th>${inline(c)}</th>`).join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>`<td>${inline(c)}</td>`).join('')+'</tr>').join('')+'</tbody></table></div><div class="tbl-actions"><button class="mini" onclick="dragonTbl(this,\'copy\')">📋 Copy</button><button class="mini" onclick="dragonTbl(this,\'csv\')">⬇ CSV</button><button class="mini" onclick="dragonTbl(this,\'xls\')">⬇ Excel</button></div></div>';
   continue;
  }
  if(line.match(listRe)){
   const items=[];
   while(i<L.length&&L[i].trim()){
    const lm=L[i].match(listRe);
    if(lm)items.push({ind:lm[1].replace(/\t/g,'    ').length,ord:/\d/.test(lm[2]),txt:lm[3]});
    else if(items.length&&/^\s+\S/.test(L[i]))items[items.length-1].txt+='<br>'+L[i].trim();
    else break;
    i++;
   }
   let html='';const st=[];
   for(const it of items){
    while(st.length&&it.ind<st[st.length-1].ind){html+=`</li></${st.pop().tag}>`}
    if(!st.length||it.ind>st[st.length-1].ind){const tag=it.ord?'ol':'ul';html+=`<${tag}>`;st.push({ind:it.ind,tag})}
    else html+='</li>';
    html+=`<li>${inline(it.txt).replace(/&lt;br&gt;/g,'<br>')}`;
   }
   while(st.length)html+=`</li></${st.pop().tag}>`;
   out+=html;continue;
  }
  if(/^>\s?/.test(line)){
   const q=[];while(i<L.length&&/^>\s?/.test(L[i])){q.push(L[i].replace(/^>\s?/,''));i++}
   out+=`<blockquote>${inline(q.join('\n')).replace(/\n/g,'<br>')}</blockquote>`;continue;
  }
  const p=[];
  while(i<L.length&&L[i].trim()&&!/^(#{1,6})\s+/.test(L[i])&&!/^\s*([-*_])\1{2,}\s*$/.test(L[i])&&!L[i].match(listRe)&&!/^>\s?/.test(L[i])&&!(L[i].includes('|')&&isTableSep(L[i+1]))){p.push(L[i]);i++}
  out+=`<p>${inline(p.join('\n')).replace(/\n/g,'<br>')}</p>`;
 }
 return out;
}

function renderMd(text){
 const hold=[];const keep=h=>{hold.push(h);return `\uE000${hold.length-1}\uE001`};
 let t=String(text||'').replace(/\r/g,'');
 t=t.replace(/\[\/(ANSWER|EXPLANATION)\]/gi,'');
 // code first (so maths inside code is untouched)
 t=t.replace(/```[a-zA-Z0-9]*\n?([\s\S]*?)```/g,(m,c)=>'\n\n'+keep(`<div class="codewrap"><button class="mini cpy" onclick="dragonCopyCode(this)">📋 Copy</button><pre><code>${esc(c.replace(/\n$/,''))}</code></pre></div>`)+'\n\n');
 t=t.replace(/`([^`\n]+)`/g,(m,c)=>keep(`<code>${esc(c)}</code>`));
 // maths
 t=t.replace(/\$\$([\s\S]+?)\$\$/g,(m,x)=>'\n\n'+keep(`<div class="math-display">${mathHTML(x,true)}</div>`)+'\n\n');
 t=t.replace(/\\\[([\s\S]+?)\\\]/g,(m,x)=>'\n\n'+keep(`<div class="math-display">${mathHTML(x,true)}</div>`)+'\n\n');
 t=t.replace(/\\\(([\s\S]+?)\\\)/g,(m,x)=>keep(mathHTML(x,false)));
 t=t.replace(/\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g,(m,x)=>keep(mathHTML(x,false)));
 let html=blocks(t);
 html=html.replace(/<p>\s*(\uE000(\d+)\uE001)\s*<\/p>/g,(m,tok,n)=>/^<(div|pre)/.test(hold[+n])?tok:m);
 // restore (twice, in case of nesting)
 for(let k=0;k<2;k++)html=html.replace(/\uE000(\d+)\uE001/g,(m,n)=>hold[+n]);
 return html;
}

window.dragonImgErr=function(){const d=document.createElement('div');d.className='img-err';d.textContent='⚠️ The image service is busy or offline. Press 🔄 to try again.';return d};
window.dragonCopyCode=b=>window.copyText(b.parentNode.querySelector('code').innerText);
window.dragonDownload=(name,mime,data)=>{const b=new Blob([data],{type:mime});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)};
window.dragonTblRows=btn=>{const t=btn.closest('.tblwrap').querySelector('table');return [...t.rows].map(r=>[...r.cells].map(c=>c.innerText.replace(/\s+/g,' ').trim()))};
window.dragonTbl=(btn,kind)=>{const rows=window.dragonTblRows(btn);
 if(kind==='copy')return window.copyText(rows.map(r=>r.join('\t')).join('\n'));
 if(kind==='csv')return window.dragonDownload('dragon-table.csv','text/csv;charset=utf-8','\ufeff'+rows.map(r=>r.map(c=>'"'+c.replace(/"/g,'""')+'"').join(',')).join('\r\n'));
 const h='<html><head><meta charset="utf-8"></head><body><table border="1">'+rows.map((r,i)=>'<tr>'+r.map(c=>`<${i?'td':'th'}>${esc(c)}</${i?'td':'th'}>`).join('')+'</tr>').join('')+'</table></body></html>';
 window.dragonDownload('dragon-table.xls','application/vnd.ms-excel',h)};
window.dragonFormat=function(text){
 const t=String(text||'');
 const m=t.match(/\[ANSWER\]([\s\S]*?)(?:\[EXPLANATION\]([\s\S]*))?$/i);
 if(m){
  const pre=t.slice(0,m.index).trim();
  const ans=(m[1]||'').trim(),exp=(m[2]||'').trim();
  return (pre?renderMd(pre):'')
   +`<div class="ans-box"><div class="ans-label">✅ Answer</div>${renderMd(ans)}</div>`
   +(exp?`<div class="exp-box"><div class="exp-label">📘 Explanation</div>${renderMd(exp)}</div>`:'');
 }
 return renderMd(t);
};

// Plain text for read-aloud
window.dragonPlain=function(text){
 let t=String(text||'').replace(/\[(\/?)(ANSWER|EXPLANATION)\]/gi,(m,s,w)=>s?' ':(w.toLowerCase()==='answer'?'Answer. ':' Explanation. '));
 t=t.replace(/!\[[^\]]*\]\([^)]*\)/g,' ');
 t=t.replace(/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g,(m,a,b,c,d)=>' '+texToText(a||b||c||d)+' ');
 return t.replace(/[*_#`>|]/g,'').replace(/\s+/g,' ').trim();
};
})();
