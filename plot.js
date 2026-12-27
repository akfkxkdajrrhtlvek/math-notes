// \plot{equation, extras...}: turns an equation or a parametrization into a picture. See parse() for the extras.
// plotGeom(src, opts, fine) -> geometry; plotPrims(geom, yaw, pitch) -> flat drawing list in [-1,1];
// plotFig(src, opts) -> <canvas> that turns when dragged; plotTikz(src, opts) -> the same picture as TikZ.
{
// x! is exact at whole numbers and Gamma(x+1) between them; it has no value at -1, -2, ...
const LZ=[676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
const gamma=x=>{if(x<=0&&x%1===0)return NaN;if(x<.5)return Math.PI/(Math.sin(Math.PI*x)*gamma(1-x));x--;let a=.99999999999980993;LZ.forEach((c,i)=>a+=c/(x+i+1));const t=x+7.5;return x>170.7?Infinity:Math.sqrt(2*Math.PI)*Math.pow(t,x/2+.25)*Math.exp(-t)*Math.pow(t,x/2+.25)*a};
const fact=x=>{if(x<0||x%1)return gamma(x+1);let p=1;for(let i=2;i<=x&&p<Infinity;i++)p*=i;return p};
const FNS={factorial:fact,Gamma:gamma,sin:Math.sin,cos:Math.cos,tan:Math.tan,sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,sec:x=>1/Math.cos(x),csc:x=>1/Math.sin(x),cot:x=>1/Math.tan(x),arcsin:Math.asin,arccos:Math.acos,arctan:Math.atan,exp:Math.exp,ln:Math.log,log:Math.log,sqrt:Math.sqrt,abs:Math.abs};
const GR={'θ':'theta','φ':'phi','ϕ':'phi','α':'alpha','β':'beta','γ':'gamma','λ':'lambda','ω':'omega','κ':'kappa','τ':'tau',varphi:'phi',vartheta:'theta','σ':'sigma','ρ':'rho','μ':'mu','ν':'nu','η':'eta','ξ':'xi','ζ':'zeta','ψ':'psi','δ':'delta','ε':'epsilon',varepsilon:'epsilon'};
const bad=m=>{const e=Error(m);e.plot=true;return e};
const clean=s=>s.replace(/\$|~|\\(left|right|displaystyle|,|;|!|:|quad)(?![A-Za-z])/g,' ').replace(/\\(cdot|times)(?![A-Za-z])|·|×/g,'*').replace(/−|–/g,'-').replace(/π/g,'\\pi ').replace(/²/g,'^2').replace(/³/g,'^3').replace(/√/g,'\\sqrt ').replace(/[∑Σ]/g,'\\sum ').replace(/∏/g,'\\prod ').replace(/∞/g,'\\infty ').replace(/\\(?:no)?limits(?![A-Za-z])/g,' ').trim();
const LEX=new RegExp('\\s*(?:(\\d+\\.?\\d*(?!\\.)|\\.\\d+|\\d+)|\\\\([A-Za-z]+)|('+Object.keys(FNS).sort((a,b)=>b.length-a.length).join('|')+'|pi)|([A-Za-zα-ωϕ])|([-+*/^(){}|_=!\'\\[\\]]))','y');
// \begin{cases} value & condition \\ ... \end{cases} is lifted out first and stands in the expression as \cases{n}.
// Short form for both formulas and pictures: \cases{x^2, x<1; 3-x, else}
const casesOf=s=>{for(let i;(i=s.search(/\\cases\s*\{/))>=0;){const a=s.indexOf('{',i)+1;let d=1,j=a;for(;j<s.length&&d;j++)if(s[j]==='{')d++;else if(s[j]==='}')d--;if(d)return s;
  const b=s.slice(a,j-1),R=/&|\\\\/.test(b)?b:split(b,';').filter(x=>x.trim()).map(x=>{const[v,...c]=split(x,','),q=c.join(',').trim();return v.trim()+' & '+(/^(else|otherwise)?$/.test(q)?'\\text{그 외}':q.replace(/<=/g,'\\le ').replace(/>=/g,'\\ge ').replace(/!=/g,'\\ne '))}).join(' \\\\ ');
  s=s.slice(0,i)+'\\begin{cases}'+R+'\\end{cases}'+s.slice(j)}return s};
let CS=[];
const lift=s=>s.replace(/\\begin\s*\{d?cases\}([^]*?)\\end\s*\{d?cases\}/g,(_,b)=>{CS.push(b.split(/\\\\/).filter(x=>x.replace(/[&\s]/g,'')).map(x=>{const k=x.indexOf('&');return k<0?[x,'']:[x.slice(0,k).replace(/,\s*$/,''),x.slice(k+1)]}));return`\\pwcases{${CS.length-1}}`});
const REL=/\\(?:leqslant|geqslant|leq|geq|le|ge|lt|gt|neq|ne)(?![A-Za-z])|<=|>=|!=|[<>=≤≥≠]/;
function cond(src,V,free,cuts){
  let s=src.replace(/\\(?:text|mbox|mathrm|textrm)\s*\{([^{}]*)\}/g,' $1 ').replace(/\$/g,' ').trim();
  if(/otherwise|else|그\s*외|나머지|그\s*밖/.test(s))return()=>true;
  s=s.replace(/(^|[^A-Za-z\\])(if|when|for)(?![A-Za-z])/g,'$1 ').replace(/일\s*때|이면|인\s*경우/g,' ').trim();if(!s)return()=>true;
  const any=s.split(/\\lor(?![A-Za-z])|\bor\b|또는|이거나/).map(o=>{const all=o.split(/\\land(?![A-Za-z])|\band\b|그리고|이고|,/).filter(x=>x.trim()).flatMap(c=>{
    const R=c.split(REL),ops=c.match(new RegExp(REL.source,'g'))||[];if(!ops.length)throw bad(`조건 "${c.trim()}"은(는) x<1처럼 부등호나 등호로 써 주세요.`);
    const E=R.map(x=>{const f=new Set(),e=compile(clean(x),V,f);f.forEach(v=>free.add(v));return{e,f,v:clean(x).trim()}});
    return ops.map((op,i)=>{const a=E[i],b=E[i+1];if(a.f.size===1&&a.f.has(a.v)&&!b.f.size)cuts.push(b.e);if(b.f.size===1&&b.f.has(b.v)&&!a.f.size)cuts.push(a.e);
      const l=a.e,q=b.e;if(/n/.test(op)||op==='≠'||op==='!=')return()=>l()!==q();if(op==='=')return()=>l()===q();
      const eq=/e|=|≤|≥/.test(op),lt=/l|<|≤/.test(op);return lt?eq?()=>l()<=q():()=>l()<q():eq?()=>l()>=q():()=>l()>q()})});return()=>all.every(f=>f())});
  return()=>any.some(f=>f());
}
const INF=200; // terms kept of an infinite (or very long) sum
// Short form: sum(n=1..5, body)
const sums=s=>{for(let m;m=/(?<![\\A-Za-z])(sum|prod)\s*\(/.exec(s);){let d=1,j=m.index+m[0].length;const a=j;for(;j<s.length&&d;j++)if(s[j]==='(')d++;else if(s[j]===')')d--;
  const[h,...b]=split(s.slice(a,j-1),','),q=/^\s*([A-Za-z])\s*=\s*([^]+?)\s*\.\.+\s*([^]+)$/.exec(h);if(d||!q||!b.length)throw bad('sum(n=1..5, 식)처럼 써 주세요.');s=s.slice(0,m.index)+`(\\${m[1]}_{${q[1]}=${q[2]}}^{${q[3]}}{${b.join(',')}})`+s.slice(j)}return s};
// Compiles an expression to a closure over V (name -> value).
function compile(src,V,free){
  const T=[];let i=0,m;LEX.lastIndex=0;
  while(i<src.length){if(!src.slice(i).trim())break;LEX.lastIndex=i;m=LEX.exec(src);if(!m)throw bad(`"${src.slice(i).trim()[0]}"은(는) 그림 식에 쓸 수 없어요.`);i=LEX.lastIndex;
    if(m[1])T.push(['n',+m[1]]);else if(m[5])T.push([m[5]]);else{let w=m[2]||m[3]||m[4];w=GR[w]||w;T.push(w==='pwcases'?['cases']:FNS[w]?['f',w]:w==='pi'?['n',Math.PI]:w==='infty'?['n',Infinity]:w==='sum'||w==='prod'?['sum',w]:w==='frac'||w==='dfrac'||w==='tfrac'||w==='binom'?['frac',w]:['v',w])}}
  let p=0,bars=0;const at=k=>T[p]&&T[p][0]===k,eat=k=>{if(!at(k))throw bad('괄호나 식이 덜 끝났어요.');p++};
  const starts=()=>T[p]&&(/^(n|v|f|frac|cases|sum|\(|\{|\[)$/.test(T[p][0])||at('|')&&!bars);
  const sum=()=>{let a=prod();while(at('+')||at('-')){const o=T[p++][0],l=a,r=prod();a=o==='+'?()=>l()+r():()=>l()-r()}return a};
  const prod=()=>{let a=neg();for(;;){if(at('*')||at('/')){const o=T[p++][0],l=a,r=neg();a=o==='*'?()=>l()*r():()=>l()/r()}else if(starts()){const l=a,r=pow();a=()=>l()*r()}else return a}};
  const neg=()=>{if(at('-')){p++;const a=neg();return()=>-a()}if(at('+'))p++;return pow()};
  const exp=()=>{p++;return at('-')?neg():at('{')||at('(')?atom():pow()};
  const raise=(a,b)=>()=>{const x=a(),y=b();return x<0&&y%1?(Math.abs(y*3%2)===1?-Math.pow(-x,y):NaN):Math.pow(x,y)};
  const pow=()=>{let a=atom();if(at('!')){p++;if(at('!'))throw bad('이중 팩토리얼 n!!은 쓸 수 없어요.');const l=a;a=()=>fact(l())}return at('^')?raise(a,exp()):a};
  const grp=(o,c)=>{eat(o);const b=bars;bars=0;const a=sum();bars=b;eat(c);return a};
  const atom=()=>{
    if(!T[p])throw bad('식이 덜 끝났어요.');
    const[k,x]=T[p];
    if(k==='n'){p++;return()=>x}
    if(k==='v'&&V.$fn?.[x]&&/['(]/.test(T[p+1]?.[0])){p++;let d=0;while(at("'")){p++;d++}if(!at('(')||d>2)throw bad(`${UP[x]||x}(x) 또는 ${UP[x]||x}'(x)처럼 써 주세요.`);const a=grp('(',')'),F=V.$fn[x],go=q=>{const z=V[F.v];V[F.v]=q;const y=F.f();V[F.v]=z;return y};
      return()=>{const q=a();if(!d)return go(q);const e=d===1?1e-4:1e-3,u=go(q+e),w=go(q-e);return d===1?(u-w)/(2*e):(u-2*go(q)+w)/(e*e)}}
    if(k==='v'){p++;V.$used?.add(x);if(x==='e'&&!(x in V))return()=>Math.E;if(!(x in V)){free.add(x);V[x]=0}else if(!V.$known?.has(x))free.add(x);return()=>V[x]}
    if(k==='(')return grp('(',')');if(k==='{')return grp('{','}');if(k==='[')return grp('[',']');
    if(k==='|'){p++;bars++;const a=sum();bars--;eat('|');return()=>Math.abs(a())}
    if(k==='frac'){p++;const a=grp('{','}'),b=grp('{','}');return x==='binom'?()=>fact(a())/(fact(b())*fact(a()-b())):()=>a()/b()}
    // \sum_{n=1}^{5} body: the body is the product that follows, up to the next + or -
    if(k==='sum'){p++;let i='',lo,hi;const lone=q=>{const a=T[q]?.[0]==='{'?q+1:q;if(T[a]?.[0]==='v'&&(a===q||T[a+1]?.[0]==='}'))(V.$int||=new Set()).add(T[a][1])};
      for(let z=0;z<2;z++){if(at('_')){p++;eat('{');if(!at('v'))throw bad('시그마는 \\sum_{n=1}^{5}처럼 써 주세요.');i=T[p++][1];eat('=');lo=sum();eat('}')}else if(at('^')){p++;lone(p);hi=atom()}}
      if(!i||!hi)throw bad('시그마는 \\sum_{n=1}^{5}처럼 아래와 위를 모두 써 주세요.');
      const had=free.has(i),inn=i in V,b=prod();if(!had)free.delete(i);if(!inn)delete V[i];
      return()=>{const a=Math.ceil(lo()-1e-9),z=Math.min(Math.floor(hi()+1e-9),a+INF),keep=V[i];let q=x==='sum'?0:1;for(let n=a;n<=z;n++){V[i]=n;const t=b();if(isNaN(t)&&n>a&&hi()===Infinity)break;q=x==='sum'?q+t:q*t}V[i]=keep;return q}}
    if(k==='cases'){p++;eat('{');const rows=CS[T[p++][1]].map(([e,c])=>[compile(clean(e),V,free),cond(c,V,free,V.$cuts||=[])]);eat('}');return()=>{const i=rows.findIndex(q=>q[1]());V.$br=i;return i<0?NaN:rows[i][0]()}}
    if(k==='f'){p++;const f=FNS[x];let e=null,a;if(at('^'))e=exp();
      if(at('(')||at('{')||at('['))a=atom();else{a=at('-')?neg():pow();while(starts()&&!at('f')&&!at('(')){const l=a,r=pow();a=()=>l()*r()}}
      return e?()=>Math.pow(f(a()),e()):()=>f(a())}
    throw bad('식을 읽지 못했어요.');
  };
  const r=sum();if(p<T.length)throw bad('식을 끝까지 읽지 못했어요.');return r;
}
const split=(s,c)=>{const o=[];let d=0,a='';for(const x of s){if('([{'.includes(x))d++;else if(')]}'.includes(x))d--;if(x===c&&!d){o.push(a);a=''}else a+=x}o.push(a);return o};
const tuple=s=>{s=s.trim();if(s[0]!=='('||s[s.length-1]!==')')return null;let d=0;for(let i=0;i<s.length;i++){if(s[i]==='(')d++;else if(s[i]===')'&&!--d&&i<s.length-1)return null}const t=split(s.slice(1,-1),',');return t.length>1?t:null};
const value=(s,V)=>{const f=new Set(),v=compile(clean(s),{...V,$known:V.$known},f)();if(f.size||!isFinite(v))throw bad(`범위 "${s.trim()}"을(를) 읽지 못했어요.`);return v};

// Everything goes inside the braces, separated by commas, semicolons or new lines:
//   equations            x^2+y^2=1   y=sin x   (cos t, sin t, a t)   z=x^2-y^2
//   ranges               t=0..4pi  or  0<t<4pi;  on any other letter of the equation this makes a slider
//   constants            a=2;  a letter with no value gets a slider by itself
//   vectors              T, N, B, \alpha', \alpha'', P (just the point);  T=1 starts at 1
//   r=3 (window), 3d
// The older \plot[options]{...} with "slide t", "slide a=0..3" still works. val holds the sliders' present values.
const UP={theta:'θ',phi:'φ',alpha:'α',beta:'β',gamma:'γ',lambda:'λ',omega:'ω',kappa:'κ',tau:'τ',sigma:'σ',rho:'ρ',mu:'μ',nu:'ν',eta:'η',xi:'ξ',zeta:'ζ',psi:'ψ',delta:'δ',epsilon:'ε'},PAR=['t','s','u','v','theta','phi'];
const splitAny=s=>{const o=[];let d=0,a='';for(const x of s){if('([{'.includes(x))d++;else if(')]}'.includes(x))d--;if(!d&&',;\n'.includes(x)){o.push(a);a=''}else a+=x}o.push(a);return o.map(x=>x.trim()).filter(Boolean)};
const NAME='\\\\?((?:var)?(?:theta|phi)|alpha|beta|gamma|lambda|omega|kappa|tau|sigma|rho|mu|nu|eta|xi|zeta|psi|delta|(?:var)?epsilon|[A-Za-zα-ωϕ])',LT='\\s*(?:<=?|≤|\\\\leq?(?![A-Za-z])|\\\\lt(?![A-Za-z]))\\s*';
const RX={pr:new RegExp('^'+NAME+"\\s*('+)\\s*(?:\\(\\s*\\\\?[A-Za-zθφ]+\\s*\\)\\s*)?(?:=\\s*([^]+))?$"),be:new RegExp('^([^<>≤≥=]+?)'+LT+NAME+LT+'([^<>≤≥=]+)$'),eq:new RegExp('^'+NAME+'\\s*=\\s*([^]+)$'),nm:new RegExp('^'+NAME+'$')};
const COL=['curve','c1','c2','c3'];
function parse(src,opts,val={}){
  const V={$known:new Set(),$fn:{}},rng={},slid=new Set(),eqs=[],g=k=>GR[k]||k;let fr=[],r=0,d3=false,tsl='',t0=null;
  const item=(t,old)=>{
    if(/^3d$/i.test(t)){d3=true;return}
    const q0=t.replace(/\^\s*\{?\s*\\prime\s*\\prime\s*\}?/g,"''").replace(/\^\s*\{?\s*\\prime\s*\}?/g,"'").replace(/′/g,"'").replace(/″|"/g,"''"),sm=/^\\?slider?\s+/i.exec(q0),q=sm?q0.slice(sm[0].length):q0;let m;
    if(m=RX.pr.exec(q)){if(m[2].length>2)throw bad('두 번 미분한 것까지만 그릴 수 있어요.');const k=m[2].length===1?'V':'A',n=g(m[1]);if(V.$fn[n]&&!m[3]&&/\)\s*$/.test(q)){eqs.push(q);return}fr.push([k,m[3]?value(m[3],V):null,false,n,{[k]:(UP[n]||n)+(k==='V'?'′':'″')}]);return}
    if((m=/^([PTNB][PTNB\s]*)(?:=\s*([^]+))?$/.exec(q))&&!ends.has(m[1].trim())){fr.push([m[1].replace(/[P\s]/g,''),m[2]?value(m[2],V):null,false,'',{}]);return}
    if(sm&&(m=RX.nm.exec(q))){tsl=g(m[1]);return}
    if(m=RX.be.exec(q)){rng[g(m[2])]=[value(m[1],V),value(m[3],V)];return}
    if(m=RX.eq.exec(q)){const k=g(m[1]),e=m[2].split(/\.\.+|…|\\l?dots(?![A-Za-z])|:/);
      if(e.length===2){rng[k]=[value(e[0],V),value(e[1],V)];if(sm)slid.add(k);return}
      if(sm){tsl=k;t0=value(m[2],V);return}
      if(!'xyz'.includes(k)||old){let v;try{v=value(m[2],V)}catch(x){if(!x.plot||old)throw x;eqs.push(tuple(m[2])?q:m[2]);return}if(k==='r')r=Math.abs(v);else{V[k]=v;V.$known.add(k)}return}}
    if(old)throw bad(`옵션 "${t}"을(를) 읽지 못했어요.`);eqs.push(q0)};
  // N in \sum^{N} is the number of terms, not the normal vector
  const text=sums(src),ends=new Set([...text.matchAll(/\\(?:sum|prod)[^;]*?\^\s*\{?\s*([PTNB])(?![A-Za-z])/g)].map(m=>m[1]));
  CS=[];const body=splitAny(clean(lift(casesOf(text))));
  const HEAD=new RegExp('^\\s*'+NAME+'\\s*(?:\\(\\s*\\\\?([A-Za-z]+|[θφϕ])\\s*\\)\\s*)?$');
  for(const t of body){const q=split(t,'='),m=q.length===2&&HEAD.exec(q[0]);if(m&&m[2]&&!'xyz'.includes(m[1])&&!tuple(q[1]))V.$fn[g(m[1])]={v:g(m[2]),f:()=>NaN}}
  // constants first, so that ranges and vectors can use them wherever they are written
  const isC=t=>{const m=RX.eq.exec(t);return m&&!/\.\.|…|dots|:/.test(m[2])?0:1};
  splitAny(clean(opts||'')).sort((a,b)=>isC(a)-isC(b)).forEach(t=>item(t,true));body.sort((a,b)=>isC(a)-isC(b)).forEach(t=>item(t,false));
  if(!eqs.length)throw bad('그릴 식을 써 주세요.');
  const cons=new Set(),params=new Set();
  const raw=eqs.map(s=>{
    V.$cuts=[];let q=split(s,'='),name='';const hd=q.length===2&&HEAD.exec(q[0]);if(hd&&!'xyz'.includes(hd[1])&&(hd[2]||tuple(q[1])))name=g(hd[1]);if(q.length>2)throw bad('등호는 하나만 써 주세요.');
    if(q.length===2&&tuple(q[1]))q=[q[1]];
    if(q.length===2&&/^\s*\\?[a-zA-Zα-ω]+\s*\(\s*[a-z]\s*(,\s*[a-z]\s*)?\)\s*$/.test(q[0])&&!/^\s*([xyz]|sin|cos|tan|exp|ln|log)\s*\(/.test(q[0]))q=[q[1]];
    const t=q.length===1&&tuple(q[0]),free=new Set();if(t&&t.length>3)throw bad('좌표는 두 개나 세 개만 쓸 수 있어요.');
    const f=(t||q).map(x=>compile(x,V,free)),c=[...free].filter(x=>!V.$known.has(x));let par;
    if(t||q.length===1&&!c.some(x=>'xyz'.includes(x))){par=c.filter(x=>PAR.includes(x));if(!par.length)par=t?c.filter(x=>'xyz'.includes(x)).concat(c.filter(x=>!'xyz'.includes(x))).slice(0,c.length>2?1:2):c.slice(0,1);const rest=par.filter(x=>!slid.has(x));if(rest.length)par=rest}
    else par=c.filter(x=>'xyz'.includes(x));
    c.filter(x=>!par.includes(x)).forEach(x=>cons.add(x));if(t||q.length===1)par.forEach(x=>params.add(x));
    if(!t&&q.length===1&&V.$fn[name])V.$fn[name].f=f[0];
    return{t,q,f,name,s,par:par.sort(),cuts:V.$cuts}});
  const sl=[];
  for(const k of new Set([...cons,...[...V.$known].filter(k=>rng[k])])){const int=!!V.$int?.has(k),[a,b]=rng[k]||(int?[1,10]:[0,2]);sl.push({v:k,a,b,int});V[k]=val[k]??(V.$known.has(k)?V[k]:int?Math.min(b,a+2):(a+b)/2)}
  if(sl.length>5)throw bad(`${sl.map(x=>UP[x.v]||x.v).join(', ')} 중 몇 개는 a=1처럼 값을 정해 주세요.`);
  for(const k of slid)if(params.has(k)&&!cons.has(k))tsl=k;
  const parts=raw.map(({t,q,f,name,s,par:vs,cuts})=>Object.assign((()=>{
    if(t){vs=vs.filter(x=>!cons.has(x));if(vs.length>2)throw bad(`${vs.join(', ')} 중 하나는 값을 정해 주세요.`);return{k:vs.length===2?'ps':vs.length?'pc':'pt',f,vs,d:t.length}}
    if(q.length===1&&vs.length===1&&!'yz'.includes(vs[0]))return{k:'fn',f:f[0],v:vs[0],d:2,cuts};
    if(q.length===1){if(vs.includes('z')||!vs.length)throw bad('등호가 있는 식으로 써 주세요.');return{k:'gr',f:f[0],d:3}}
    const L=q[0].trim(),R=q[1],solo=v=>L===v&&!new RegExp('(?<![A-Za-z\\\\])'+v+'(?![A-Za-z])').test(R);
    if(solo('z'))return{k:'gr',f:f[1],d:3};if(!vs.includes('z')&&solo('y'))return{k:'fn',f:f[1],v:'x',d:2,cuts};
    return{k:'im',f:()=>f[0]()-f[1](),d:vs.includes('z')?3:2};
  })(),{name,s}));
  if(d3||parts.some(x=>x.d===3))for(const x of parts){if(x.k==='fn')throw bad('y=f(x)는 평면 그림에서만 쓸 수 있어요.');x.d3=true}
  let ci=0;for(const p of parts){const w=p.vs?.[0]??p.v;if(p.k==='pc'||p.k==='fn'||p.k==='im'&&!p.d3){p.c=COL[ci++%COL.length];p.label=p.name?`${UP[p.name]||p.name}(${UP[w]||w})`:p.s.length<=22&&!p.s.includes('\\')?p.s:''}}
  // each vector belongs to the curve with its name; one without a name, or for an unnamed curve, goes to the first
  const at=n=>{const ok=p=>!tsl||(p.vs?.[0]??p.v)===tsl,L=[...parts.filter(p=>p.k==='pc'),...parts.filter(p=>p.k==='fn')];if(!L.length)throw bad('벡터는 (cos t, sin t, t)처럼 쓴 곡선이나 y=f(x)에만 그릴 수 있어요.');
    if(!L.some(ok))throw bad(`${UP[tsl]||tsl}로 쓴 곡선이 없어요.`);const p=n&&L.find(p=>p.name===n)||L.find(p=>ok(p)&&(!n||!p.name))||(n?null:L.find(ok));if(!p)throw bad(`${UP[n]||n}(이)라는 이름의 곡선이 없어요. ${UP[n]||n}(x)=x^2처럼 이름을 붙여 주세요.`);return parts.indexOf(p)};
  if(tsl&&!fr.some(f=>f[1]===null))fr.push(['',null,false,'',{}]);
  {const o=[];for(const f of fr){f[3]=at(f[3]);const e=o.find(x=>x[1]===f[1]&&x[3]===f[3]);if(e){e[0]+=f[0];Object.assign(e[4],f[4])}else o.push(f)}fr=o}
  return{V,rng,r,parts,fr,t0,tsl,sl,d3:parts.some(x=>x.d3)};
}
const TET=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]],COR=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
function implicit3(F,r,n){
  const m=n+1,G=new Float64Array(m*m*m),c=i=>-r+2*r*(i+1e-4)/n;
  for(let k=0;k<m;k++)for(let j=0;j<m;j++)for(let i=0;i<m;i++)G[i+m*(j+m*k)]=F(c(i),c(j),c(k));
  const T=[];let edge=false;
  for(let k=0;k<n;k++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const g=COR.map(([a,b,d])=>G[i+a+m*(j+b+m*(k+d))]);let s=0;for(const x of g)s+=x>0;if(!s||s===8||!g.every(isFinite))continue;
    if(!i||!j||!k||i===n-1||j===n-1||k===n-1)edge=true;
    const P=COR.map(([a,b,d])=>[c(i+a),c(j+b),c(k+d)]);
    for(const t of TET){const a=t.filter(q=>g[q]>0),b=t.filter(q=>!(g[q]>0));if(!a.length||!b.length)continue;
      const X=(p,q)=>{const w=g[p]/(g[p]-g[q]);return P[p].map((x,z)=>x+w*(P[q][z]-x))};
      if(a.length===2){const e=[X(a[0],b[0]),X(a[0],b[1]),X(a[1],b[1]),X(a[1],b[0])];T.push([e[0],e[1],e[2]],[e[0],e[2],e[3]])}
      else if(a.length===1)T.push(b.map(q=>X(a[0],q)));else T.push(a.map(q=>X(q,b[0])))}
  }
  return{T,edge};
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const l=Math.hypot(...a);return l>1e-14?a.map(x=>x/l):null};

function plotGeom(src,opts,fine=true,val={},fix){
  const{V,rng,r,parts,d3,fr,t0,tsl,sl}=parse(src,opts,val),tris=[],lines=[],pts=[],open=[];let known=r;
  const span=v=>rng[v]||[0,2*Math.PI];
  const add=(L,N)=>{for(const t of L){if(!t.every(p=>p.every(isFinite)))continue;const u=N?.(t)||unit(cross(sub(t[1],t[0]),sub(t[2],t[0])));if(u)tris.push([t[0],t[1],t[2],u])}};
  const grid=(P,n,m)=>{const g=[],L=[];for(let i=0;i<=n;i++)g.push(Array.from({length:m+1},(_,j)=>P(i/n,j/m)));for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=g[i][j],b=g[i+1][j],c=g[i+1][j+1],d=g[i][j+1];if(a&&b&&c)L.push([a,b,c]);if(a&&c&&d)L.push([a,c,d])}return L};
  const curves=[...parts].sort((a,b)=>(a.k==='im'||a.k==='gr'||a.k==='fn')-(b.k==='im'||b.k==='gr'||b.k==='fn'));
  let box=0;const lim=r||Math.max(0,...['x','y','z'].flatMap(k=>rng[k]||[]).map(Math.abs));
  const dye=(c,...n)=>[lines,pts,open].forEach((L,i)=>{for(let k=n[i];k<L.length;k++)L[k].c=c});
  for(const p of curves){
    const n0=[lines.length,pts.length,open.length];
    if(p.k==='pt'){const q=p.f.map(f=>f());if(d3&&q.length===2)q.push(0);pts.push(q)}
    else if(p.k==='pc'){const[a,b]=span(p.vs[0]),n=fine?400:160;let l=[];for(let i=0;i<=n;i++){V[p.vs[0]]=a+(b-a)*i/n;const q=p.f.map(f=>f());if(d3&&q.length===2)q.push(0);const br=V.$br,pq=l[l.length-1];if(pq&&br!==l.br&&Math.hypot(...q.map((x,k)=>x-pq[k]))>6*(l.st||0)){lines.push(l);l=[]}if(l.length)l.st=Math.hypot(...q.map((x,k)=>x-l[l.length-1][k]));l.br=br;if(q.every(x=>isFinite(x)&&Math.abs(x)<1e4))l.push(q);else if(l.length){lines.push(l);l=[]}}if(l.length)lines.push(l)}
    else if(p.k==='ps'){if(p.d<3)throw bad('곡면은 좌표 세 개로 써 주세요.');const[a,b]=span(p.vs[0]),[c,d]=span(p.vs[1]),n=fine?56:26;add(grid((s,t)=>{V[p.vs[0]]=a+(b-a)*s;V[p.vs[1]]=c+(d-c)*t;const q=p.f.map(f=>f());return q.every(x=>isFinite(x)&&Math.abs(x)<1e4)?q:null},n,n))}
    else if(p.k==='gr'){const R=r||box||1.5,n=fine?48:22;add(grid((s,t)=>{const[a,b]=rng.x||[-R,R],[c,d]=rng.y||[-R,R],x=a+(b-a)*s,y=c+(d-c)*t;V.x=x;V.y=y;const z=p.f();return Math.abs(z)<=(rng.z?Math.max(...rng.z.map(Math.abs)):4*Math.max(R,Math.abs(a),Math.abs(b)))?[x,y,z]:null},n,n))}
    else if(p.k==='fn'){
      const[a,b]=rng[p.v]||[-(r||4),r||4],H=r||4,e=(b-a)*1e-7,tol=H*1e-4,f=x=>{V[p.v]=x;return p.f()},near=(x,y)=>Math.abs(x-y)<tol;
      // Where the case changes: the constants in the conditions, plus any other change found by halving.
      const cut=new Set(p.cuts.map(c=>c()).filter(x=>x>=a&&x<=b));
      if(p.cuts.length||V.$br!==undefined){let w=null,u=a;for(let i=0;i<=400;i++){const x=a+(b-a)*(i+.37)/401;f(x);const br=V.$br;if(w!==null&&br!==w){let l=u,h=x;for(let k=0;k<50;k++){const m=(l+h)/2;f(m);V.$br===w?l=m:h=m}if(![...cut].some(c=>Math.abs(c-h)<1e-6*(b-a)))cut.add(+h.toPrecision(12))}w=br;u=x}}
      const K=[...cut].sort((x,y)=>x-y),E=[a,...K.filter(x=>x>a&&x<b),b];let l=[],w=null;
      const end=()=>{if(l.length>1)lines.push(l);l=[];w=null},inside=y=>isFinite(y)&&Math.abs(y)<=H*1.02;
      for(let k=0;k+1<E.length;k++){
        const x0=E[k]+(k?e:0),x1=E[k+1]-(k+2<E.length?e:0),n=Math.max(20,Math.round(800*(x1-x0)/(b-a)));
        for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=f(x);if(!inside(y)||w!==null&&Math.abs(y-w)>H)end();if(inside(y)){l.push([x,y]);w=y}}
        if(k+2<E.length){const c=E[k+1],v=f(c),L=f(c-e),R=f(c+e);if(!(near(L,R)&&near(v,L)))end()}}
      end();
      for(const c of K){const v=f(c),S=[-1,1].map(d=>{const y=f(c+d*e),z=f(c+d*2.7*e);return near(y,z)?y:NaN}),hit=y=>near(y,v);
        if(S.every(hit)||c<=a&&hit(S[1])&&!isFinite(S[0])||c>=b&&hit(S[0])&&!isFinite(S[1]))continue;if(inside(v))pts.push([c,v]);S.filter((y,i)=>inside(y)&&!hit(y)&&!(i&&near(y,S[0]))).forEach(y=>open.push([c,y]))}
      known=Math.max(known,H,Math.abs(a),Math.abs(b))}
    else if(d3){
      const F=(x,y,z)=>{V.x=x;V.y=y;V.z=z;return p.f()};let R=lim;
      if(!R){for(const q of[1.25,2.5,5,10,20]){const e=implicit3(F,q,16);if(e.T.length&&!e.edge){R=Math.max(...e.T.flat(2).map(Math.abs))*1.06;break}}
        if(!R)R=[2,5,10,20].find(q=>implicit3(F,q,12).T.length)}
      if(!R)throw bad('이 식을 만족하는 점을 찾지 못했어요. r=5를 더해서 범위를 넓혀 보세요.');
      const e=implicit3(F,R,fine?30:14),h=R*1e-4;
      add(e.T,t=>{const c=[0,1,2].map(i=>(t[0][i]+t[1][i]+t[2][i])/3);return unit([F(c[0]+h,c[1],c[2])-F(c[0]-h,c[1],c[2]),F(c[0],c[1]+h,c[2])-F(c[0],c[1]-h,c[2]),F(c[0],c[1],c[2]+h)-F(c[0],c[1],c[2]-h)])});box=Math.max(box,R)}
    else{
      const F=(x,y)=>{V.x=x;V.y=y;return p.f()};
      const run=(R,n)=>{const G=[],c=i=>-R+2*R*(i+1e-4)/n,S=[];let edge=false;for(let j=0;j<=n;j++)G.push(Array.from({length:n+1},(_,i)=>F(c(i),c(j))));
        for(let j=0;j<n;j++)for(let i=0;i<n;i++)for(const t of[[[0,0],[1,0],[1,1]],[[0,0],[1,1],[0,1]]]){const g=t.map(([a,b])=>G[j+b][i+a]);if(!g.every(isFinite))continue;const s=g.map(x=>x>0),e=[];for(const[a,b]of[[0,1],[1,2],[2,0]])if(s[a]!==s[b]){const w=g[a]/(g[a]-g[b]);e.push([c(i+t[a][0]+w*(t[b][0]-t[a][0])),c(j+t[a][1]+w*(t[b][1]-t[a][1]))])}
          if(e.length===2&&Math.max(...g.map(Math.abs))<1e6){S.push(e);if(!i||!j||i===n-1||j===n-1)edge=true}}return{S,edge}};
      let R=lim;if(!R){for(const q of[1.25,2.5,5,10,20]){const e=run(q,60);if(e.S.length&&!e.edge){R=Math.max(...e.S.flat(2).map(Math.abs))*1.25;break}}if(!R)R=[4,10,20].find(q=>run(q,60).S.length)}
      if(!R)throw bad('이 식을 만족하는 점을 찾지 못했어요. r=5를 더해서 범위를 넓혀 보세요.');
      // join the short pieces so that the line stays smooth
      const S=run(R,fine?160:110).S,key=q=>q.map(x=>Math.round(x/R*1e6)).join(),M=new Map();S.forEach((s,i)=>s.forEach(q=>{const k=key(q);M.has(k)?M.get(k).push(i):M.set(k,[i])}));
      const used=new Set();S.forEach((s,i)=>{if(used.has(i))return;used.add(i);const l=[...s];for(const back of[false,true]){for(;;){const q=back?l[0]:l[l.length-1],j=M.get(key(q)).find(x=>!used.has(x));if(j===undefined)break;used.add(j);const o=key(S[j][0])===key(q)?S[j][1]:S[j][0];back?l.unshift(o):l.push(o)}}lines.push(l)});known=Math.max(known,R)}
    dye(p.c||'curve',...n0);
  }
  const all=[...tris.flatMap(t=>[t[0],t[1],t[2]]),...lines.flat(),...pts];if(!all.length)throw bad('그릴 점을 찾지 못했어요.');
  // Moving frames: unit T, N, B of the first curve at a parameter value, drawn from the point on the curve.
  let frame=null,w0=0;
  if(fr.length){
    const far=Math.max(...[0,1,2].map(i=>{const l=lines.flat().map(p=>p[i]||0);return Math.max(...l)-Math.min(...l)}))/2||1;w0=Math.max(.35*far,Math.min(1,.8*far));
    const on={},cur=i=>on[i]||=(c=>{const fn=c.k==='fn',v=fn?c.v:c.vs[0],[a,b]=fn?rng[v]||[-(r||4),r||4]:span(v);return{fn,v,a,b,c:c.c,P:t=>{V[v]=t;const q=fn?[t,c.f()]:c.f.map(f=>f());while(q.length<3)q.push(0);return q}}})(parts[i]);
    fr.forEach(f=>{const{a,b}=cur(f[3]);if(f[1]===null){f[1]=t0??a+(b-a)*(cur(f[3]).fn?.6:.15);f[2]=true}});if(fr.every(f=>f[1]===fr[0][1]))fr.forEach(f=>f[2]=true);
    frame=(f,t=f[1])=>{const k=f[0],{P,v,fn,c}=cur(f[3]),e=1e-3,p=P(t),x=P(t+e),y=P(t-e),d1=x.map((q,i)=>(q-y[i])/(2*e)),d2=x.map((q,i)=>(q+y[i]-2*p[i])/(e*e)),sp=Math.hypot(...d1),cr=cross(d1,d2),o=[],add=(n,u)=>o.push([n,p,p.map((q,i)=>q+u[i])]);
      if(!p.every(isFinite))throw bad(`${v} = ${+t.toFixed(2)}에서 곡선이 정의되지 않아요.`);
      let note='';const h=1e-6,R=P(t+h).map((q,i)=>(q-p[i])/h),L=P(t-h).map((q,i)=>(p[i]-q)/h),kink=R.every(isFinite)&&L.every(isFinite)&&Math.hypot(...sub(R,L))>.02*(1+Math.min(Math.hypot(...R),Math.hypot(...L)));
      if(kink&&k)note='미분할 수 없는 점이에요';
      else{
        if(k.includes('V')&&sp>1e-5)add('V',d1);if(k.includes('A')&&d2.every(isFinite)&&Math.hypot(...d2)>1e-4)add('A',d2);
        if(/[VTNB]/.test(k)&&sp<=1e-5)note='속도가 0인 점이에요 (regular하지 않음)'+(/[TNB]/.test(k)?'. T를 정할 수 없어요':'');
        else if(/[TNB]/.test(k)){const T=unit(d1),flat=Math.hypot(...cr)<1e-5*sp**3,B=!d3?[0,0,1]:flat?null:unit(cr),N=B&&cross(B,T);
          for(const[n,u]of[['T',T],['N',N],['B',d3?B:null]])if(k.includes(n)&&u)add(n,u.map(q=>q*w0));if(flat&&d3&&/[NB]/.test(k))note='곡률이 0이라 N, B가 없어요'}}
      return{p:d3?p:p.slice(0,2),o,note,d1:d3?d1:d1.slice(0,2),d2,fn,c}};
    fr.forEach(f=>frame(f));
    for(const f of fr){const{fn,a,b}=cur(f[3]);if(fn)continue;for(let i=0;i<=60;i++)try{all.push(...frame(f,a+(b-a)*i/60).o.map(q=>q[2]))}catch(e){if(!e.plot)throw e}all.push(...frame(f).o.map(q=>q[2]))}
    {const m=fr.find(f=>f[2])||fr[0],q=cur(m[3]);frame.v=q.v;frame.span=[q.a,q.b]}
  }
  // With a constant on a slider the window covers its whole range, so sizes can be compared while it moves.
  if(sl.length&&!fix){fix={pts:[],known:0};for(const x of sl)for(const q of[x.a,(x.a+x.b)/2,x.b])try{const g=plotGeom(src,opts,false,{...val,[x.v]:q},{pts:[],known:0});fix.pts.push(...g.some);fix.known=Math.max(fix.known,g.known)}catch(e){if(!e.plot)throw e}}
  const step=Math.ceil(all.length/900),some=all.filter((_,i)=>i%step===0);if(fix){all.push(...fix.pts);known=Math.max(known,fix.known)}
  const X={fr,frame,leg:parts.filter(p=>p.c),sl,fix,some,known,V};
  const D=d3?3:2,lo=Array(D).fill(Infinity),hi=Array(D).fill(-Infinity);for(const p of all)for(let i=0;i<D;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
  if(!d3){const w=known||Math.max(hi[0]-lo[0],hi[1]-lo[1],.5)*.62;return{...X,d3,lines,pts,open,C:known?[0,0]:[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2],w}}
  const w=Math.max(...hi.map((x,i)=>x-lo[i]))/2||1,ax=lo.map((x,i)=>[Math.min(-.15*w,x-.12*w),Math.max(.3*w,hi[i]+.32*w)]),C=lo.map((x,i)=>(Math.min(x,0)+Math.max(hi[i],0))/2);
  let S=0;for(const p of all)S=Math.max(S,Math.hypot(p[0]-C[0],p[1]-C[1],p[2]-C[2]));for(let i=0;i<3;i++)for(const e of ax[i]){const q=[0,0,0];q[i]=e;S=Math.max(S,Math.hypot(...sub(q,C)))}
  // thin lines where the surface meets evenly spaced planes: they show its shape
  const st=nice(w/2.4),iso=tris.map(([a,b,c])=>{const o=[];for(let x=0;x<3;x++){const mn=Math.min(a[x],b[x],c[x]),mx=Math.max(a[x],b[x],c[x]);for(let v=Math.ceil((mn+1e-9*w)/st)*st;v<mx;v+=st){const e=[];for(const[p,q]of[[a,b],[b,c],[c,a]])if((p[x]<v)!==(q[x]<v)){const t=(v-p[x])/(q[x]-p[x]);e.push(p.map((y,k)=>y+t*(q[k]-y)))}if(e.length===2)o.push(e)}}return o});
  return{...X,d3,tris,iso,lines,pts,C,S:S*1.04,w,ax,yaw:-2.0,pitch:.36};
}
const nice=x=>{const p=10**Math.floor(Math.log10(x)),m=x/p;return(m<1.5?1:m<3.5?2:m<7.5?5:10)*p};

// Drawing list, back to front: [T,shade 0-15,x,y,x,y,x,y] [L,kind,x,y,x,y] [P,kind,points] [D,x,y] [X,text,x,y]
// An arrow with its name at the tip, from screen point a to b.
const tip=(k,a,b,name=k)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,x=dx/l,y=dy/l,e=Math.min(.06,l*.4);return[...(l>.03?[-1,1].map(s=>['L',k,b[0]-e*x+.45*e*s*y,b[1]-e*y-.45*e*s*x,b[0],b[1]]):[]),['X',name,b[0]+.075*x+(l<.03?.06:0),b[1]+.075*y,k]]};
function plotPrims(g,yaw=g.yaw,pitch=g.pitch){
  const O=[],F=g.fr.map(f=>Object.assign(g.frame(f),{nm:f[4]})),many=new Set(g.fr.map(f=>f[3])).size>1,hue=(k,f)=>many&&k==='V'?f.c:k,seen=[];
  // two names that would land on each other: the later one moves aside
  const put=L=>{const t=L[L.length-1];for(let i=0;i<6&&seen.some(([x,y])=>Math.abs(x-t[2])<.12&&Math.abs(y-t[3])<.1);i++)t[3]+=.11;seen.push([t[2],t[3]]);return L};
  if(!g.d3){const w=g.w,X=p=>[(p[0]-g.C[0])/w,(p[1]-g.C[1])/w],o=X([0,0]).map(x=>Math.max(-.94,Math.min(.94,x)));
    O.push(['L','axis',-1,o[1],1,o[1]],['L','axis',o[0],-1,o[0],1],['L','axis',.96,o[1]+.02,1,o[1]],['L','axis',.96,o[1]-.02,1,o[1]],['L','axis',o[0]-.02,.96,o[0],1],['L','axis',o[0]+.02,.96,o[0],1],['X','x',.97,o[1]-.075],['X','y',o[0]+.07,.96]);
    const st=nice(w/2.6);for(const i of[0,1])for(let v=Math.ceil((g.C[i]-w*.86)/st)*st;v<=g.C[i]+w*.86;v+=st){if(Math.abs(v)<st/2)continue;const q=(v-g.C[i])/w,t=String(+v.toPrecision(6));i?O.push(['L','axis',o[0]-.014,q,o[0]+.014,q],['X',t,o[0]-.065,q]):O.push(['L','axis',q,o[1]-.014,q,o[1]+.014],['X',t,q,o[1]-.075])}
    for(const l of g.lines)O.push(['P',l.c,l.map(X)]);for(const p of g.open)O.push(['O',...X(p),p.c]);for(const p of g.pts)O.push(['D',...X(p),p.c]);for(const f of F){for(const[k,a,b]of f.o)O.push(['L',hue(k,f),...X(a),...X(b)],...put(tip(hue(k,f),X(a),X(b),f.nm[k]||k)));O.push(['D',...X(f.p),f.c])}return O}
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),rot=(x,y,z)=>{const a=x*cy-y*sy,b=x*sy+y*cy;return[a,z*cp+b*sp,z*sp-b*cp]},Q=p=>rot((p[0]-g.C[0])/g.S,(p[1]-g.C[1])/g.S,(p[2]-g.C[2])/g.S);
  const Z=[];
  g.tris.forEach((t,i)=>{const a=Q(t[0]),b=Q(t[1]),c=Q(t[2]),n=rot(...t[3]),f=n[2]<0?-1:1,s=Math.max(0,f*(-.42*n[0]+.62*n[1]+.66*n[2]));
    Z.push([(a[2]+b[2]+c[2])/3,[['T',Math.round(15*Math.min(1,.28+.76*s)),a[0],a[1],b[0],b[1],c[0],c[1]],...g.iso[i].map(([p,q])=>{p=Q(p);q=Q(q);return['L','iso',p[0],p[1],q[0],q[1]]})]])});
  const seg=(k,p,q,e)=>{const a=Q(p),b=Q(q);Z.push([(a[2]+b[2])/2+e,[['L',k,a[0],a[1],b[0],b[1]]]])};
  for(let i=0;i<3;i++){const[a,b]=g.ax[i],n=40,P=v=>{const q=[0,0,0];q[i]=v;return q};for(let j=0;j<n;j++)seg('axis',P(a+(b-a)*j/n),P(a+(b-a)*(j+1)/n),0);
    const e=Q(P(b)),o=Q(P(a)),dx=e[0]-o[0],dy=e[1]-o[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l;if(l>.15)Z.push([e[2]+.01,[-1,1].map(s=>['L','axis',e[0]-.045*ux+.02*s*uy,e[1]-.045*uy-.02*s*ux,e[0],e[1]])]);Z.push([9,[['X','xyz'[i],e[0]+.06*ux+(l<.15?.05:0),e[1]+.06*uy]]])}
  for(const l of g.lines)for(let i=1;i<l.length;i++)seg(l.c,l[i-1],l[i],.03);
  for(const f of F){for(const[k,a,b]of f.o){for(let j=0;j<12;j++)seg(hue(k,f),a.map((x,i)=>x+(b[i]-x)*j/12),a.map((x,i)=>x+(b[i]-x)*(j+1)/12),.035);const u=Q(a),v=Q(b);Z.push([v[2]+.04,put(tip(hue(k,f),u,v,f.nm[k]||k))])}}
  for(const[p,c]of[...g.pts.map(p=>[p,p.c]),...F.map(f=>[f.p,f.c])]){const a=Q(p);Z.push([a[2]+.04,[['D',a[0],a[1],c]]])}
  return Z.sort((a,b)=>a[0]-b[0]).flatMap(z=>z[1]);
}
const HI=[255,236,158],LO=[158,112,10],ramp=i=>LO.map((a,k)=>Math.round(a+(HI[k]-a)*i/15)),RGB=Array.from({length:16},(_,i)=>`rgb(${ramp(i)})`);
const HUE={curve:'inherit',c1:'#3a78d8',c2:'#2a9a5c',c3:'#9a5bd0'};
const cache=new Map();
function plotFig(src,opts){
  const key=opts+'\n'+src,box=document.createElement('span');box.className='fig';
  try{let g=cache.get(key);if(!g){g=plotGeom(src,opts);cache.set(key,g);if(cache.size>24)cache.delete(cache.keys().next().value)}
    const c=document.createElement('canvas'),W=360,H=g.d3?320:360,s=Math.min(3,Math.max(2,window.devicePixelRatio||1));c.width=W*s;c.height=H*s;c.setAttribute('role','img');c.setAttribute('aria-label','그림: '+src);
    c.redraw=()=>{const x=c.getContext('2d'),R=Math.min(W,H)/2-8,cs=getComputedStyle(c),ink=cs.color,hot=/^rgb/.test(cs.caretColor)?cs.caretColor:'#c2261c';x.setTransform(s,0,0,s,0,0);x.clearRect(0,0,W,H);x.lineCap=x.lineJoin='round';
      const X=a=>W/2+a*R,Y=b=>H/2-b*R,K={axis:[ink,1.1],iso:['rgba(60,40,0,.38)',.7],curve:[hot,2.4],c1:[HUE.c1,2.4],c2:[HUE.c2,2.4],c3:[HUE.c3,2.4],T:['#2f7de1',2.6],N:['#239a55',2.6],B:['#a14fd8',2.6],V:['#d9620b',2.6],A:['#0c8f8f',2.6]};
      for(const p of plotPrims(g)){
        if(p[0]==='T'){x.fillStyle=x.strokeStyle=RGB[p[1]];x.lineWidth=.8;x.beginPath();x.moveTo(X(p[2]),Y(p[3]));x.lineTo(X(p[4]),Y(p[5]));x.lineTo(X(p[6]),Y(p[7]));x.closePath();x.fill();x.stroke()}
        else if(p[0]==='L'){[x.strokeStyle,x.lineWidth]=K[p[1]];x.beginPath();x.moveTo(X(p[2]),Y(p[3]));x.lineTo(X(p[4]),Y(p[5]));x.stroke()}
        else if(p[0]==='P'){[x.strokeStyle,x.lineWidth]=K[p[1]];x.beginPath();p[2].forEach((q,i)=>i?x.lineTo(X(q[0]),Y(q[1])):x.moveTo(X(q[0]),Y(q[1])));x.stroke()}
        else if(p[0]==='O'){x.beginPath();x.arc(X(p[1]),Y(p[2]),3.8,0,7);x.globalCompositeOperation='destination-out';x.fill();x.globalCompositeOperation='source-over';x.strokeStyle=K[p[3]||'curve'][0];x.lineWidth=1.7;x.stroke()}
        else if(p[0]==='D'){x.fillStyle=K[p[3]||'curve'][0];x.beginPath();x.arc(X(p[1]),Y(p[2]),3.6,0,7);x.fill()}
        else{x.fillStyle=p[4]?K[p[4]][0]:ink;x.textAlign='center';x.textBaseline='middle';const l=/[A-Za-zα-ω]/.test(p[1]);x.font=l?'italic 18px KaTeX_Math,KaTeX_Main,serif':'12px KaTeX_Main,serif';x.fillText(p[1].replace('-','−'),X(p[2]),Y(p[3]))}
      }};
    let q=0;const soon=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;if(c.isConnected)c.redraw()})};soon();document.fonts?.ready.then(soon);
    if(g.d3){let at=null;c.tabIndex=0;c.className='turn';
      const by=(a,b)=>{g.yaw+=a;g.pitch=Math.max(-1.5,Math.min(1.5,g.pitch+b));soon()};
      c.onpointerdown=e=>{at=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(at){by((e.clientX-at[0])*.01,(e.clientY-at[1])*.01);at=[e.clientX,e.clientY]}};c.onpointerup=c.onpointercancel=()=>at=null;
      c.onkeydown=e=>{const d={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];if(d){e.preventDefault();by(...d)}}}
    box.append(c);
    if(g.leg.length>1&&g.leg.some(p=>p.label)){const k=document.createElement('span');k.className='small leg';for(const p of g.leg)if(p.label){const e=document.createElement('span'),d=document.createElement('i');d.style.background=p.c==='curve'?'var(--curve,#c2261c)':HUE[p.c];e.append(d,p.label);k.append(e)}box.append(k)}
    const n=x=>String(+x.toFixed(2)).replace('-','−'),rows=[],mv=()=>g.fr.find(f=>f[2]);
    const slider=(name,a,b,at,move,int)=>{const l=document.createElement('label'),t=document.createElement('span'),i=document.createElement('input');i.type='range';i.min=Math.min(a,b,at);i.max=Math.max(a,b,at);i.step=int?1:Math.abs(b-a)/400||1;i.value=at;
      const vn=document.createElement('span');vn.className='var';vn.textContent=UP[name]||name;const say=()=>t.replaceChildren(vn,' = '+n(+i.value));let q=0;i.oninput=e=>{e.stopPropagation();say();if(!q)q=requestAnimationFrame(()=>{q=0;move(+i.value,false)})};i.onchange=e=>{e.stopPropagation();cancelAnimationFrame(q);q=0;move(+i.value,true)};say();l.append(t,i);box.append(l)};
    const info=document.createElement('span');info.className='small';
    const tell=(err)=>{info.textContent=err||g.fr.map(f=>{const[k,t,m,,L]=f,q=g.frame(f),ok=!/미분할/.test(q.note),nm=x=>L[x].replace('′',"'").replace('″',"''");
      return[g.fr.length>1&&!m?(UP[g.frame.v]||g.frame.v)+' = '+n(t):'',ok&&L.V?q.fn?`${nm('V')}(${n(t)}) = ${n(q.d1[1])}`:`${nm('V')} = (${q.d1.map(n).join(', ')}), 크기 ${n(Math.hypot(...q.d1))}`:'',ok&&L.A&&q.fn?`${nm('A')}(${n(t)}) = ${n(q.d2[1])}`:'',q.note].filter(Boolean).join(', ')}).filter(Boolean).join(' / ')};
    const setT=v=>{g.fr.forEach(f=>{if(f[2])f[1]=v})};
    for(const x of g.sl)slider(x.v,x.a,x.b,g.V[x.v],(v,fine)=>{try{const m=mv()?.[1],o=plotGeom(src,opts,fine,{...g.val,[x.v]:v},g.fix),y=g.yaw,p=g.pitch;g.val={...g.val,[x.v]:v};Object.assign(g,o);if(y!==undefined){g.yaw=y;g.pitch=p}if(m!==undefined)setT(m);tell();soon()}catch(e){if(!e.plot)throw e;tell(e.message)}},x.int);
    if(mv())slider(g.frame.v,...g.frame.span,mv()[1],v=>{const was=mv()[1];setT(v);try{tell();soon()}catch(e){setT(was);tell(e.message)}});
    if(g.sl.length||g.fr.length){tell();box.append(info)}
  }catch(e){box.className='fig no';box.textContent='그림: '+(e.plot?e.message:'이 식은 그리지 못했어요.')}
  return box;
}
const redraw=()=>document.querySelectorAll('.fig canvas').forEach(c=>c.redraw());
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',redraw);
new MutationObserver(redraw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

const n2=x=>(x*100).toFixed(1).replace(/\.0$/,'').replace(/^-0$/,'0');
function plotTikz(src,opts){
  const v=cache.get(opts+'\n'+src);let g;try{g=plotGeom(src,opts,false,v?.val)}catch(e){return'\\emph{(그림을 그리지 못한 식)}'}
  if(v)g.fr=v.fr;const o=plotPrims(g,v?.yaw??g.yaw,v?.pitch??g.pitch).map(p=>{
    if(p[0]==='T')return`\\pT{${p[1]}}`+p.slice(2).map(x=>`{${n2(x)}}`).join('');
    if(p[0]==='L')return`\\pL{${p[1]}}`+p.slice(2).map(x=>`{${n2(x)}}`).join('');
    if(p[0]==='P')return`\\draw[pcurve,draw=pv${p[1]}] `+p[2].filter((_,i,a)=>i%2===0||i===a.length-1).map(q=>`(${n2(q[0])},${n2(q[1])})`).join('--')+';';
    if(p[0]==='O')return`\\filldraw[draw=pv${p[3]||'curve'},fill=white,line width=.6pt] (${n2(p[1])},${n2(p[2])}) circle (1pt);`;
    if(p[0]==='D')return`\\fill[pv${p[3]||'curve'}] (${n2(p[1])},${n2(p[2])}) circle (1.2pt);`;
    return`\\node[inner sep=0pt,${p[4]?'text=pv'+p[4]+',':''}font=\\${/[A-Za-zα-ω]/.test(p[1])?'normalsize':'tiny'}] at (${n2(p[2])},${n2(p[3])}) {$${p[1].replace('′',"'").replace('″',"''")}$};`});
  return'\\begin{center}\n\\begin{tikzpicture}[x=.29mm,y=.29mm]\n'+o.join('\n')+'\n\\end{tikzpicture}\n\\end{center}';
}
const TIKZ_PRE='\\definecolor{pvcurve}{RGB}{194,38,28}\\definecolor{pvc1}{RGB}{42,92,180}\\definecolor{pvc2}{RGB}{30,125,72}\\definecolor{pvc3}{RGB}{128,66,184}\\definecolor{pvV}{RGB}{217,98,11}\\definecolor{pvA}{RGB}{12,143,143}\\definecolor{pvT}{RGB}{31,95,191}\\definecolor{pvN}{RGB}{28,125,68}\\definecolor{pvB}{RGB}{136,60,190}\\definecolor{pcurvec}{RGB}{194,38,28}\\definecolor{pisoc}{RGB}{140,104,30}\n'+Array.from({length:16},(_,i)=>`\\definecolor{ps${i}}{RGB}{${ramp(i)}}`).join('')+`
\\tikzset{pcurve/.style={pcurvec,line width=.9pt,line join=round}}
\\newcommand\\pT[7]{\\pgfsetlinewidth{.25pt}\\pgfsetcolor{ps#1}\\pgfpathmoveto{\\pgfpointxy{#2}{#3}}\\pgfpathlineto{\\pgfpointxy{#4}{#5}}\\pgfpathlineto{\\pgfpointxy{#6}{#7}}\\pgfpathclose\\pgfusepath{fill,stroke}}
\\newcommand\\pLaxis{\\pgfsetlinewidth{.4pt}\\pgfsetcolor{black}}\\newcommand\\pLiso{\\pgfsetlinewidth{.2pt}\\pgfsetcolor{pisoc}}\\newcommand\\pLcurve{\\pgfsetlinewidth{.9pt}\\pgfsetcolor{pcurvec}}
\\expandafter\\def\\csname pLc1\\endcsname{\\pgfsetlinewidth{.9pt}\\pgfsetcolor{pvc1}}\\expandafter\\def\\csname pLc2\\endcsname{\\pgfsetlinewidth{.9pt}\\pgfsetcolor{pvc2}}\\expandafter\\def\\csname pLc3\\endcsname{\\pgfsetlinewidth{.9pt}\\pgfsetcolor{pvc3}}\\newcommand\\pLV{\\pgfsetlinewidth{1pt}\\pgfsetcolor{pvV}}\\newcommand\\pLA{\\pgfsetlinewidth{1pt}\\pgfsetcolor{pvA}}\\newcommand\\pLT{\\pgfsetlinewidth{1pt}\\pgfsetcolor{pvT}}\\newcommand\\pLN{\\pgfsetlinewidth{1pt}\\pgfsetcolor{pvN}}\\newcommand\\pLB{\\pgfsetlinewidth{1pt}\\pgfsetcolor{pvB}}
\\newcommand\\pL[5]{\\csname pL#1\\endcsname\\pgfsetroundcap\\pgfpathmoveto{\\pgfpointxy{#2}{#3}}\\pgfpathlineto{\\pgfpointxy{#4}{#5}}\\pgfusepath{stroke}}
`;
Object.assign(window,{casesOf,plotFig,plotTikz,TIKZ_PRE});
}
