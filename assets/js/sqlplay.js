const CDN='https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/';
let SQL,db,vars={},inTx=false,seqs={},lastMsg='',dateCols=[];const $=id=>document.getElementById(id);
const MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const MONTH=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const DAYS=['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
const pad=(n,l=2)=>String(n).padStart(l,'0');
const pd=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s==null?'':String(s));return m?new Date(Date.UTC(+m[1],m[2]-1,+m[3])):null};
const iso=d=>d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate());
function numChar(v,f){const fm=/^FM/i.test(f);f=f.replace(/^FM/i,'');const[ip,fp='']=f.split('.');const dec=fp.replace(/[^09]/g,'').length;
const dg=ip.replace(/[^09]/g,''),z=dg.indexOf('0'),minI=z<0?0:dg.length-z;let[I,D='']=Math.abs(v).toFixed(dec).split('.');
if(I.length>dg.length)return'#'.repeat(f.length+1);if(I=='0'&&!minI)I='';I=I.padStart(minI,'0');
if(ip.includes(','))I=I.replace(/\B(?=(\d{3})+(?!\d))/g,',');
let r=(v<0?'-':'')+(ip.includes('$')?'$':'')+I+(dec?'.'+D:'');return fm?r:r.padStart(f.length+1,' ')}
function toChar(v,f){if(v==null)return null;if(f==null)return String(v);if(typeof v=='number')return numChar(v,f);
const d=pd(v);if(!d)return String(v);const fm=/FM/i.test(f);
const cs=(w,t)=>t==t.toUpperCase()?w:t==t.toLowerCase()?w.toLowerCase():w[0]+w.slice(1).toLowerCase();
return f.replace(/FM/gi,'').replace(/YYYY|RRRR|YY|RR|MONTH|MON|MM|DAY|DY|DD|HH24|MI|SS/gi,t=>{switch(t.toUpperCase()){
case'YYYY':case'RRRR':return d.getUTCFullYear();case'YY':case'RR':return pad(d.getUTCFullYear()%100);
case'MONTH':{const w=cs(MONTH[d.getUTCMonth()],t);return fm?w:w.padEnd(9)}case'MON':return cs(MON[d.getUTCMonth()],t);
case'MM':return fm?d.getUTCMonth()+1:pad(d.getUTCMonth()+1);case'DAY':{const w=cs(DAYS[d.getUTCDay()],t);return fm?w:w.padEnd(9)}
case'DY':return cs(DAYS[d.getUTCDay()].slice(0,3),t);case'DD':return fm?d.getUTCDate():pad(d.getUTCDate());default:return'00'}})}
function toDate(s,f){if(s==null)return null;f=f||'DD-MM-YYYY';const o=[];
const re=new RegExp('^'+f.replace(/YYYY|RRRR|YY|RR|MON|MM|DD|HH24|MI|SS|[^A-Za-z]/gi,t=>{const u=t.toUpperCase();
if(u=='YYYY'||u=='RRRR'){o.push('y');return'(\\d{4})'}if(u=='YY'||u=='RR'){o.push('yy');return'(\\d{2})'}
if(u=='MON'){o.push('mon');return'([A-Za-z]{3})'}if(u=='MM'){o.push('m');return'(\\d{1,2})'}if(u=='DD'){o.push('d');return'(\\d{1,2})'}
if(['HH24','MI','SS'].includes(u)){o.push('x');return'(\\d{1,2})'}return t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')})+'$');
const m=re.exec(String(s).trim());if(!m)throw new Error('ORA-01861: el literal no coincideix amb el format');
let y=0,mo=1,d=1;o.forEach((k,i)=>{const v=m[i+1];if(k=='y')y=+v;else if(k=='yy'){y=+v;y+=y<50?2000:1900}else if(k=='mon')mo=MON.indexOf(v.toUpperCase())+1;else if(k=='m')mo=+v;else if(k=='d')d=+v});
return y+'-'+pad(mo)+'-'+pad(d)}
function reg(){const F=(n,k,fn)=>{Object.defineProperty(fn,'length',{value:k});db.create_function(n,fn)};
F('NVL',2,(a,b)=>a==null?b:a);F('NVL2',3,(a,b,c)=>a==null?c:b);
for(let n=3;n<=9;n++)F('DECODE',n,(...a)=>{let i=1;for(;i+1<a.length;i+=2)if(a[0]===a[i])return a[i+1];return a.length%2==0?a[a.length-1]:null});
for(let n=2;n<=6;n++){F('GREATEST',n,(...a)=>a.some(x=>x==null)?null:a.reduce((p,q)=>q>p?q:p));F('LEAST',n,(...a)=>a.some(x=>x==null)?null:a.reduce((p,q)=>q<p?q:p))}
F('TO_CHAR',1,v=>toChar(v));F('TO_CHAR',2,(v,f)=>toChar(v,f));F('TO_DATE',1,s=>toDate(s));F('TO_DATE',2,(s,f)=>toDate(s,f));F('TO_NUMBER',1,v=>Number(v));
F('ADD_MONTHS',2,(d,n)=>{const x=pd(d);if(!x)return null;x.setUTCMonth(x.getUTCMonth()+n);return iso(x)});
F('MONTHS_BETWEEN',2,(a,b)=>{const x=pd(a),y=pd(b);return(x.getUTCFullYear()-y.getUTCFullYear())*12+x.getUTCMonth()-y.getUTCMonth()+(x.getUTCDate()-y.getUTCDate())/31});
F('LAST_DAY',1,d=>{const x=pd(d);return iso(new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth()+1,0)))});
F('INITCAP',1,s=>s==null?null:String(s).toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()));
F('NEXTVAL',1,n=>{const s=seqs[String(n).toLowerCase()];if(!s)throw new Error('ORA-02289: la seqüència no existeix');s.cur=s.cur==null?s.start:s.cur+s.inc;return s.cur});
F('CURRVAL',1,n=>{const s=seqs[String(n).toLowerCase()];if(!s)throw new Error('ORA-02289: la seqüència no existeix');if(s.cur==null)throw new Error('ORA-08002: la seqüència encara no té valor actual');return s.cur});
F('LPAD',3,(s,n,c)=>String(s).padStart(n,c));F('RPAD',3,(s,n,c)=>String(s).padEnd(n,c));F('POWER',2,(a,b)=>Math.pow(a,b));
F('MOD',2,(a,b)=>a==null||b==null?null:b==0?a:a%b);F('CEIL',1,a=>a==null?null:Math.ceil(a));F('FLOOR',1,a=>a==null?null:Math.floor(a));F('SIGN',1,a=>a==null?null:Math.sign(a));F('SQRT',1,a=>a==null?null:Math.sqrt(a));
const tr=(v,d)=>{if(v==null)return null;if(typeof v=='string'&&pd(v)){const x=pd(v),u=String(d||'').toUpperCase();if(u=='MM'||u=='MON'||u=='MONTH')x.setUTCDate(1);else if(u=='YYYY'||u=='YEAR'||u=='YY')x.setUTCMonth(0,1);return iso(x)}const k=Math.pow(10,Number(d)||0);return Math.trunc(v*k)/k};
F('TRUNC',1,v=>tr(v));F('TRUNC',2,(v,d)=>tr(v,d));
const sub=(s,st,ln)=>{if(s==null||st==null)return null;s=String(s);st=Math.trunc(st);if(st==0)st=1;let b=st>0?st-1:s.length+st;if(b<0){if(ln!=null)ln+=b;b=0}
let r;if(ln==null)r=s.slice(b);else{ln=Math.trunc(ln);if(ln<1)return null;r=s.slice(b,b+ln)}return r===''?null:r};
F('SUBSTR',2,(s,a)=>sub(s,a));F('SUBSTR',3,(s,a,l)=>sub(s,a,l));
F('INSTR',2,(s,t)=>s==null||t==null?null:String(s).indexOf(t)+1);F('INSTR',3,(s,t,p)=>s==null||t==null?null:String(s).indexOf(t,Math.max(0,p-1))+1);
F('INSTR',4,(s,t,p,n)=>{if(s==null||t==null)return null;s=String(s);let i=Math.max(0,p-1)-1;for(let k=0;k<n;k++){i=s.indexOf(t,i+1);if(i<0)return 0}return i+1});
F('CONCAT',2,(a,b)=>a==null&&b==null?null:(a==null?'':a)+''+(b==null?'':b));
const like=(p,s,e)=>{if(p==null||s==null)return null;p=String(p);let re='^';for(let i=0;i<p.length;i++){const c=p[i];if(e&&c==e)re+=(p[++i]||'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&');else if(c=='%')re+='[\\s\\S]*';else if(c=='_')re+='[\\s\\S]';else re+=c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}return new RegExp(re+'$').test(String(s))?1:0};
F('LIKE',2,(p,s)=>like(p,s));F('LIKE',3,(p,s,e)=>like(p,s,e))}
const clean=s=>s.replace(/^\s*(REM|SET)\b.*$/gmi,'').replace(/"?\bHR\b"?\./gi,'');
const mask=s=>s.replace(/"[^"]*"|'(?:[^']|'')*'/g,x=>'x'.repeat(x.length));
const mo=(s,f)=>s.replace(/("[^"]*"|'(?:[^']|'')*')|([^'"]+)/g,(m,q,o)=>q||f(o));
const emptyNull=s=>s.replace(/"[^"]*"|'(?:[^']|'')*'/g,q=>q=="''"?'NULL':q);
const topOf=m=>{let d=0,o='';for(const c of m){if(c=='('){d++;o+=' '}else if(c==')'){d--;o+=' '}else o+=d>0?' ':c}return o};
function pre(s){s=clean(s).replace(/("[^"]*"|'(?:[^']|'')*')|--[^\n]*|\/\*[\s\S]*?\*\//g,(m,q)=>q||' ').replace(/^\s*\/\s*$/gm,'').replace(/^\s*UNDEFINE\s+(\w+)\s*;?/gmi,(m,v)=>{delete vars[v.toLowerCase()];return''})
.replace(/&(&?)(\w+)/g,(m,dbl,n)=>{n=n.toLowerCase();if(n in vars)return vars[n];const v=prompt('Introdueix un valor per a '+n+':');if(v===null)throw new Error('Execució cancel·lada');if(dbl)vars[n]=v;return v});
return s.replace(/DEFAULT\s+SYSDATE/gi,"DEFAULT (DATE('now'))")
.replace(/(\w+)\s+(?:NUMBER|INTEGER|INT)(?:\(\d+(?:\s*,\s*\d+)?\))?\s+GENERATED\s+(?:ALWAYS|BY\s+DEFAULT)\s+AS\s+IDENTITY(?:\s+PRIMARY\s+KEY)?/gi,'$1 INTEGER PRIMARY KEY')
.replace(/ALTER\s+TABLE\s+\w+\s+MODIFY[^;]*/gi,"SELECT 'Avís: MODIFY no canvia res en aquest editor (SQLite)' AS avis FROM dual")
.replace(/TRUNCATE\s+TABLE\s+(\w+)/gi,'DELETE FROM $1')
.replace(/\b(\w+)\.NEXTVAL\b/gi,"NEXTVAL('$1')").replace(/\b(\w+)\.CURRVAL\b/gi,"CURRVAL('$1')")}
// ---- validacions estil Oracle
const AGG=/\b(COUNT|SUM|AVG|MIN|MAX|STDDEV|VARIANCE|MEDIAN)\s*\(/i;
const KWS=new Set('AS DISTINCT ALL UNIQUE CASE WHEN THEN ELSE END AND OR NOT NULL IS IN LIKE BETWEEN SYSDATE DATE INTERVAL DAY MONTH YEAR TRUE FALSE DUAL'.split(' '));
function stripAgg(t){let m;while((m=AGG.exec(t))){let i=m.index+m[0].length,d=1;while(i<t.length&&d){if(t[i]=='(')d++;else if(t[i]==')')d--;i++}t=t.slice(0,m.index)+' '+t.slice(i)}return t}
function rmSub(t){let m;while((m=/\(\s*SELECT\b/i.exec(t))){let i=m.index+1,d=1;while(i<t.length&&d){if(t[i]=='(')d++;else if(t[i]==')')d--;i++}t=t.slice(0,m.index)+' '+t.slice(i)}return t}
const idents=t=>(rmSub(t).replace(/'(?:[^']|'')*'/g,' ').replace(/"[^"]*"/g,' ').match(/\b[A-Za-z_][\w$#]*(?:\.[A-Za-z_][\w$#]*)?(?![\w$#.]|\s*\()/g)||[]).map(x=>x.split('.').pop().toLowerCase()).filter(x=>!KWS.has(x.toUpperCase()));
function noAlias(it){it=it.trim();const m=/^([\s\S]*?\S)\s+(?:AS\s+)?("[^"]*"|[A-Za-z_][\w$#]*)$/i.exec(it);
if(m&&!/^(DISTINCT|ALL|UNIQUE)$/i.test(m[1])&&!/(\b(AND|OR|NOT|IS|IN|LIKE|BETWEEN|WHEN|THEN|ELSE|CASE)|[-+*/|=<>,(])$/i.test(m[1]))return m[1];return it}
function chk(s){const t=s.trim();if(/\(\+\)/.test(t))throw new Error('ORA-00933: l’operador (+) no està suportat en aquest editor; usa LEFT/RIGHT JOIN');
if(!/^SELECT\b/i.test(t))return;const m=topOf(mask(t));if(/\b(UNION|MINUS|INTERSECT|EXCEPT)\b/i.test(m))return;
const f=m.search(/\bFROM\b/i);if(f<0)throw new Error('ORA-00923: no s’ha trobat la paraula clau FROM on s’esperava');if(/\bOVER\b/i.test(t))return;
const sel=t.slice(6,f).replace(/^\s*(DISTINCT|ALL|UNIQUE)\b/i,''),gm=/\bGROUP\s+BY\b/i.exec(m);let gset=null;
if(gm){const gs=gm.index+gm[0].length,r=/\b(HAVING|ORDER\s+BY)\b/ig;r.lastIndex=gs;const x=r.exec(m),gt=t.slice(gs,x?x.index:t.length);
if(gt.split(',').some(i=>/^\s*\d+\s*$/.test(i)))return;gset=new Set(idents(gt))}
if(!gset&&!AGG.test(rmSub(sel)))return;
const sm=topOf(mask(sel));let a=0;const items=[];for(let i=0;i<=sel.length;i++)if(i==sel.length||sm[i]==','){items.push(sel.slice(a,i));a=i+1}
for(const it of items){const x=noAlias(it);if(/^\*$|\.\*$/.test(x.trim()))continue;
for(const id of idents(stripAgg(rmSub(x)))){if(gset){if(!gset.has(id))throw new Error('ORA-00979: no és una expressió GROUP BY')}else throw new Error('ORA-00937: no és una funció de grup d’un sol grup')}}}
// ---- reescriptura Oracle -> SQLite
function ordNulls(s){const m=mask(s),re=/\bORDER\s+BY\b/gi,ins=[];let x;
while((x=re.exec(m))){const i=x.index+x[0].length;let d=0,st=i;const its=[];
for(let k=i;k<=m.length;k++){const c=m[k];if(k==m.length){its.push([st,k]);break}
if(c=='(')d++;else if(c==')'){if(d==0){its.push([st,k]);break}d--}
else if(c==';'&&d==0){its.push([st,k]);break}else if(c==','&&d==0){its.push([st,k]);st=k+1}
else if(d==0&&/\s/.test(m[k-1]||' ')&&/^(LIMIT|OFFSET|FETCH|FOR)\b/i.test(m.slice(k,k+7))){its.push([st,k]);break}}
its.forEach(([a,b])=>{const t=m.slice(a,b).replace(/\s+$/,'');if(!t.trim()||/\bNULLS\s+(FIRST|LAST)$/i.test(t))return;ins.push([a+t.length,/\bDESC$/i.test(t)?' NULLS FIRST':' NULLS LAST'])})}
ins.sort((p,q)=>q[0]-p[0]).forEach(([p,t])=>{s=s.slice(0,p)+t+s.slice(p)});return s}
function catNull(s){const m=mask(s);if(!m.includes('||'))return s;const sp=new Map();let i=-1;
const bal=(k,dir)=>{let d=0;if(dir<0){for(;k>=0;k--){if(m[k]==')')d++;else if(m[k]=='('){d--;if(!d)return k}}return 0}for(;k<m.length;k++){if(m[k]=='(')d++;else if(m[k]==')'){d--;if(!d)return k+1}}return m.length};
while((i=m.indexOf('||',i+1))>=0){let e=i;while(e>0&&/\s/.test(m[e-1]))e--;let b=e;
if(m[e-1]==')'){b=bal(e-1,-1);while(b>0&&/[\w$#.]/.test(m[b-1]))b--}else while(b>0&&/[\w$#.]/.test(m[b-1]))b--;sp.set(b+':'+e,[b,e]);
let c=i+2;while(c<m.length&&/\s/.test(m[c]))c++;let f=c;if(m[f]=='(')f=bal(f,1);else{while(f<m.length&&/[\w$#."]/.test(m[f]))f++;if(m[f]=='(')f=bal(f,1)}sp.set(c+':'+f,[c,f])}
[...sp.values()].sort((p,q)=>q[0]-p[0]).forEach(([b,e])=>{const t=s.slice(b,e);if(!t.trim()||/^'/.test(t)||/^(END|CASE)$/i.test(t))return;s=s.slice(0,b)+"COALESCE("+t+",'')"+s.slice(e)});return s}
function dateArith(x){if(!/SYSDATE|\w/.test(x))return x;const cols=dateCols.map(c=>c.replace(/[^\w]/g,'')).filter(Boolean),D='(?:SYSDATE|(?:\\w+\\.)?(?:'+(cols.join('|')||'(?!)')+'))';
const cv=t=>/^SYSDATE$/i.test(t)?"DATE('now')":t;
return x.replace(new RegExp('\\b('+D+')\\s*-\\s*('+D+')\\b','gi'),(m,a,b)=>'(JULIANDAY('+cv(a)+')-JULIANDAY('+cv(b)+'))')
.replace(new RegExp('\\b('+D+')\\s*([+-])\\s*(\\d+(?:\\.\\d+)?)(?![\\d.]*\\s*[*/])','gi'),(m,a,o,n)=>'DATE('+cv(a)+",'"+o+n+" day')")}
function rw(s){s=emptyNull(s);s=mo(s,x=>x.replace(/\//g,'*1.0/'));
s=mo(s,x=>x.replace(/\bOFFSET\s+(\d+)\s+ROWS?\s+FETCH\s+(?:FIRST|NEXT)\s+(\d+)\s+ROWS?\s+ONLY\b/gi,'LIMIT $2 OFFSET $1').replace(/\bFETCH\s+(?:FIRST|NEXT)\s+(\d+)\s+ROWS?\s+ONLY\b/gi,'LIMIT $1'));
s=mo(s,x=>dateArith(x).replace(/\bMINUS\b/gi,'EXCEPT').replace(/\b(SYSDATE|SYSTIMESTAMP)\b/gi,"DATE('now')"));
return catNull(ordNulls(s))}
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const table=(r,sql)=>{const q=new Set([...String(sql||'').matchAll(/"([^"]+)"/g)].map(m=>m[1]));
return'<div class="tw"><table><tr>'+r.columns.map(c=>'<th>'+esc(r.raw||q.has(c)?c:c.toUpperCase())+'</th>').join('')+'</tr>'+r.values.map(v=>'<tr>'+v.map(x=>'<td>'+(x===null?'<i>(null)</i>':esc(x))+'</td>').join('')+'</tr>').join('')+'</table></div><p class="m">'+r.values.length+' files</p>'};
function split(s){const o=[];let c='',q=null;for(const ch of s){if(q){c+=ch;if(ch==q)q=null}else if(ch=="'"||ch=='"'){q=ch;c+=ch}else if(ch==';'){o.push(c);c=''}else c+=ch}o.push(c);return o.map(x=>x.trim()).filter(Boolean)}
function updSt(){if($('st'))$('st').textContent='BD HR carregada ✓'+(inTx?' · transacció oberta (sense COMMIT)':'')}
function run(sql){const res=[];lastMsg='';for(let s of split(pre(sql))){const k=(s.match(/^\w+/)||[''])[0].toUpperCase();let m;
if(k=='COMMIT'){if(inTx){db.run('COMMIT');inTx=false}lastMsg='Commit completat.';continue}
if(k=='ROLLBACK'&&!/^ROLLBACK\s+TO/i.test(s)){if(inTx){db.run('ROLLBACK');inTx=false}lastMsg='Rollback completat.';continue}
if(m=/^CREATE\s+SEQUENCE\s+(\w+)(.*)$/is.exec(s)){const a=/START\s+WITH\s+(-?\d+)/i.exec(m[2]),b=/INCREMENT\s+BY\s+(-?\d+)/i.exec(m[2]);seqs[m[1].toLowerCase()]={cur:null,start:a?+a[1]:1,inc:b?+b[1]:1};lastMsg='Seqüència creada.';continue}
if(m=/^DROP\s+SEQUENCE\s+(\w+)/i.exec(s)){delete seqs[m[1].toLowerCase()];lastMsg='Seqüència esborrada.';continue}
if(m=/^(?:DESC|DESCRIBE)\s+(\w+)$/i.exec(s)){const r=db.exec('PRAGMA table_info('+m[1]+')');if(!r.length)throw new Error('ORA-04043: l’objecte '+m[1]+' no existeix');
res.push({columns:['Name','Null?','Type'],raw:1,values:r[0].values.map(c=>[c[1].toUpperCase(),(c[3]||c[5])?'NOT NULL':'',c[2]])});continue}
chk(s);s=rw(s);
if(/^(CREATE|DROP|ALTER)$/.test(k)&&inTx){db.run('COMMIT');inTx=false}
if(/^(INSERT|UPDATE|DELETE|MERGE|REPLACE)$/.test(k)&&!inTx){db.run('BEGIN');inTx=true}
res.push(...db.exec(s))}updSt();return res}
const ora=m=>String(m).replace(/^FOREIGN KEY constraint failed/,'ORA-02291/02292: restricció d’integritat (clau forana) violada').replace(/^UNIQUE constraint failed: (.*)/,'ORA-00001: restricció única violada ($1)').replace(/^NOT NULL constraint failed: (.*)/,'ORA-01400: no es pot inserir NULL a ($1)').replace(/^no such table: (.*)/,'ORA-00942: la taula o vista no existeix ($1)').replace(/^no such column: (.*)/,'ORA-00904: identificador no vàlid ($1)').replace(/^no such function: (.*)/,'ORA-00904: "$1": identificador no vàlid').replace(/^ambiguous column name: (.*)/,'ORA-00918: columna definida de manera ambigua ($1)').replace(/^table (.*) already exists/,'ORA-00955: aquest nom ja l’utilitza un objecte existent ($1)').replace(/^near "(.*?)": syntax error/,'ORA-00900/00933: ordre SQL no vàlid (prop de "$1")');
function show(el,sql){try{const r=run(sql);el.innerHTML=r.length?r.map(x=>table(x,sql)).join(''):'<p class="m">'+(lastMsg||'Sentència executada ('+db.getRowsModified()+' files afectades).')+'</p>'}catch(e){el.innerHTML='<p class="err">Error: '+esc(ora(e.message))+'</p>';updSt()}if($('sch'))schema()}
function schema(){const q=db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name<>'dual' ORDER BY name");dateCols=[];
const html=(q.length?q[0].values:[]).map(([t])=>{const ci=db.exec('PRAGMA table_info('+t+')')[0].values;ci.forEach(c=>{if(/^DATE$/i.test(c[2]))dateCols.push(c[1].toLowerCase())});return'<details><summary>'+t+'</summary><div class="m">'+ci.map(c=>c[1]+(c[5]?' 🔑':'')).join('<br>')+'</div></details>'}).join('');if($('sch'))$('sch').innerHTML=html}
async function load(){db=new SQL.Database();inTx=false;seqs={};reg();const t=await Promise.all(['hr-schema.sql','hr-data.sql'].map(f=>fetch((typeof BASE=='undefined'?'../':BASE)+'assets/data/'+f,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(f);return r.text()})));
t.forEach(x=>db.exec(clean(x)));db.run('PRAGMA foreign_keys=ON');schema()}
const G={B3:'B3 · Inici SQL',B4:'B4 · Restricció i petició de dades',B8:'B8 · Funcions de grup',B9:'B9 · JOINS',B10:'B10 · Subconsultes'};
const EX=[
['B3','Muestra todos los campos de la tabla <code>jobs</code>.','SELECT * FROM jobs'],
['B3','Muestra el nombre (<code>first_name</code>) y apellido de todos los empleados.','SELECT first_name, last_name FROM employees'],
['B4','Apellido y salario de los empleados que ganan más de 12.000.','SELECT last_name, salary FROM employees WHERE salary > 12000'],
['B4','Apellido y departamento del empleado 176.','SELECT last_name, department_id FROM employees WHERE employee_id = 176'],
['B4','Apellido y salario de quienes <b>no</b> ganan entre 5.000 y 12.000.','SELECT last_name, salary FROM employees WHERE salary NOT BETWEEN 5000 AND 12000'],
['B4','Apellido, job_id y fecha de contratación de Matos y Taylor, por fecha ascendente.',"SELECT last_name, job_id, hire_date FROM employees WHERE last_name IN ('Matos','Taylor') ORDER BY hire_date",1],
['B4','Apellido y departamento de los empleados de los departamentos 20 o 50, en orden alfabético.','SELECT last_name, department_id FROM employees WHERE department_id IN (20,50) ORDER BY last_name',1],
['B8','Máximo, mínimo, suma y media de los salarios de todos los empleados (media redondeada).','SELECT MAX(salary), MIN(salary), SUM(salary), ROUND(AVG(salary)) FROM employees'],
['B8','Número de empleados de cada <code>job_id</code>.','SELECT job_id, COUNT(*) FROM employees GROUP BY job_id'],
['B8','Los <code>job_id</code> con más de 2 empleados y cuántos tienen.','SELECT job_id, COUNT(*) FROM employees GROUP BY job_id HAVING COUNT(*) > 2'],
['B9','Apellido y nombre de departamento de cada empleado (JOIN).','SELECT e.last_name, d.department_name FROM employees e JOIN departments d ON e.department_id = d.department_id'],
['B9','Todos los empleados con su departamento, aunque no tengan (LEFT JOIN).','SELECT e.last_name, d.department_name FROM employees e LEFT JOIN departments d ON e.department_id = d.department_id'],
['B9','Nombre de los departamentos que no tienen empleados.','SELECT d.department_name FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id WHERE e.employee_id IS NULL'],
['B10','Número, apellido y salario de quienes ganan más que la media, por salario ascendente.','SELECT employee_id, last_name, salary FROM employees WHERE salary > (SELECT AVG(salary) FROM employees) ORDER BY salary',1],
['B10','Apellido y fecha de contratación de los contratados después de Davies, por fecha.',"SELECT last_name, hire_date FROM employees WHERE hire_date > (SELECT hire_date FROM employees WHERE last_name = 'Davies') ORDER BY hire_date",1]];
const nm=r=>r.values.map(x=>JSON.stringify(x.map(v=>typeof v=='number'?Math.round(v*100)/100:v)));
function check(ex,u,out){try{if(!/^\s*(select|with)\b/i.test(u)){out.innerHTML='<p class="err">Als exercicis només es permeten consultes SELECT.</p>';return}
const a=run(ex[2]).pop(),b=run(u).pop();if(!b){out.innerHTML='<p class="err">La consulta no retorna cap taula.</p>';return}
let m='';if(b.columns.length!=a.columns.length)m='Esperava '+a.columns.length+' columnes i en tens '+b.columns.length+'.';
else if(b.values.length!=a.values.length)m='Esperava '+a.values.length+' files i en tens '+b.values.length+'.';
else{let x=nm(a),y=nm(b);if(!ex[3]){x.sort();y.sort()}if(x.join()!=y.join())m=ex[3]?'Les dades o l’ordre no coincideixen.':'Les dades no coincideixen.'}
out.innerHTML=(m?'<p class="err">✗ '+m+' Revisa condicions i columnes.</p>':'<p class="okm">✓ Correcte!</p>')+table(b,u)}catch(e){out.innerHTML='<p class="err">Error: '+esc(ora(e.message))+'</p>'}}
function build(){const c=$('ex');let last='';EX.forEach((ex,i)=>{if(ex[0]!=last){last=ex[0];c.insertAdjacentHTML('beforeend','<h3 id="'+last+'">'+G[last]+'</h3>')}
const d=document.createElement('div');d.className='xq';d.innerHTML='<p><b>'+(i+1)+'.</b> '+ex[1]+'</p><textarea rows="3" spellcheck="false" placeholder="SELECT ..."></textarea><div class="row"><button class="btn">Comprova</button><button class="btn g">Veure solució</button></div><div></div>';
const [t,[ok,sol],o]=[d.children[1],d.children[2].children,d.children[3]];ok.onclick=()=>check(ex,t.value,o);
sol.onclick=()=>{o.innerHTML='<pre>'+esc(ex[2])+'</pre>'};c.appendChild(d)})}
(async()=>{try{SQL=await initSqlJs({locateFile:f=>CDN+f});await load();if($('ex'))build();$('st').textContent='BD HR carregada ✓';
$('go').onclick=()=>show($('out'),$('sql').value);$('clr').onclick=()=>{$('sql').value='';$('out').innerHTML=''};
$('rst').onclick=async()=>{vars={};await load();$('out').innerHTML='<p class="m">Base de dades restaurada.</p>'};
$('sql').addEventListener('keydown',e=>{if(e.ctrlKey&&e.key=='Enter')show($('out'),$('sql').value)})}
catch(e){const m='No s’ha pogut carregar la BD HR: '+e.message+'. Cal GitHub Pages (o un servidor local) amb Internet.';if($('st'))$('st').textContent=m;if($('sch'))$('sch').innerHTML='<p class="err">'+esc(m)+'</p>'}})();
