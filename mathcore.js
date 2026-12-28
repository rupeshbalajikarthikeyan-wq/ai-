// Dragon AI: offline maths engine (no API, no internet). Same engine as maths-offline.html.
(function(){
var $=function(i){var v='deg';try{v=localStorage.getItem('dragon_angle')||'deg'}catch(e){}return {value:v}};


var NOTES=[];
function E(m,fix){return {m:m,fix:fix}}
function fact(n){
  if(n<0||Math.abs(n-Math.round(n))>1e-9)throw E("Factorial (!) only works on whole numbers 0, 1, 2, ...","Use a whole number before !, like 5! = 5 × 4 × 3 × 2 × 1.");
  if(n>170)throw E("That factorial is too large to calculate","Use a number up to 170.");
  var r=1,l=[];for(var i=2;i<=n;i++)r*=i;for(var k=n;k>=1&&n<=8;k--)l.push(k);
  NOTES.push(n+"! = "+(l.length?l.join(" × ")+" = ":"")+r);return r}
function logb(a,b){
  if(a<=0)throw E("log of "+fmt(a)+" is not defined","A logarithm only works for numbers greater than 0. Log of 0 or of a negative number has no answer. Check the number inside log( ).");
  if(b<=0||b===1)throw E("The log base must be more than 0 and not equal to 1","Use base 10 (log), base 2 (log2) or base e (ln).");
  var r=Math.log(a)/Math.log(b),whole=Math.abs(r-Math.round(r))<1e-9,rr=whole?Math.round(r):r,bs=b===Math.E?"e":fmt(b);
  NOTES.push((b===Math.E?"ln":"log base "+bs)+"("+fmt(a)+") = "+fmt(rr)+(whole?" because "+bs+"^"+fmt(rr)+" = "+fmt(a):", the power you raise "+bs+" to in order to get "+fmt(a)));
  return r}
function apply(x,a,deg){
  var r,u=deg?"°":" rad",rad=deg?a*Math.PI/180:a;
  if(x==="sqrt"){if(a<0)throw E("The square root of a negative number is not a real number","Check the sign inside sqrt( ). Only 0 or positive numbers have a real square root.");r=Math.sqrt(a);NOTES.push("√"+fmt(a)+" = "+fmt(r)+" because "+fmt(r)+" × "+fmt(r)+" = "+fmt(a));return r}
  if(x==="cbrt"){r=Math.cbrt(a);NOTES.push("Cube root of "+fmt(a)+" = "+fmt(r));return r}
  if(x==="abs"){NOTES.push("|"+fmt(a)+"| = "+fmt(Math.abs(a))+" (distance from 0, so never negative)");return Math.abs(a)}
  if(x==="exp"){return Math.exp(a)}
  if(x==="floor"||x==="ceil"||x==="round"){return Math[x](a)}
  if(x==="ln")return logb(a,Math.E);
  if(x==="log"||x==="log10")return logb(a,10);
  if(x==="log2")return logb(a,2);
  if(x==="sin"||x==="cos"||x==="tan"){
    if(x==="tan"&&Math.abs(Math.cos(rad))<1e-12)throw E("tan("+fmt(a)+u+") is undefined","tan = sin ÷ cos, and cos is 0 at 90°, 270°, and so on, so it would mean dividing by zero. Choose a different angle.");
    r=Math[x](rad);
    NOTES.push(x+"("+fmt(a)+u+") = "+fmt(r)+(x==="tan"?" (tan = sin ÷ cos = opposite ÷ adjacent)":x==="sin"?" (sin = opposite ÷ hypotenuse)":" (cos = adjacent ÷ hypotenuse)"));
    return r}
  if(x==="asin"||x==="acos"){if(Math.abs(a)>1)throw E(x+" needs a number from −1 to 1","Sine and cosine never go above 1 or below −1, so "+fmt(a)+" has no angle.")}
  r=Math[x](a);if(deg)r=r*180/Math.PI;
  NOTES.push(x+"("+fmt(a)+") = "+fmt(r)+u+", the angle whose "+x.slice(1)+" is "+fmt(a));
  return r}
var FN=["sqrt","cbrt","abs","ln","log","log2","log10","exp","floor","ceil","round","sin","cos","tan","asin","acos","atan"];

function calc(src,vars,deg){
  var s=src.toLowerCase().replace(/²/g,"^2").replace(/³/g,"^3").replace(/×/g,"*").replace(/÷/g,"/").replace(/−/g,"-").replace(/√/g,"sqrt").replace(/π/g,"pi").replace(/°/g,"");
  var t=s.match(/\d+\.?\d*[eE][+-]?\d+|\.\d+[eE][+-]?\d+|\d+\.?\d*|\.\d+|log10|log2|[a-z]+|[-+*\/^()!,]/g)||[],p=0;
  if(t.join("").length!==s.replace(/\s/g,"").length)throw E("I could not read some characters","Use only numbers, x, brackets, + − × ÷ ^ and words like sin, cos, tan, log, ln, sqrt.");
  var bad=E("A bracket ( is not closed","Count your brackets. Every ( needs a matching ).");
  function isVal(x){return x!==undefined&&/^(\d|\.|[a-z]|\()/.test(x)}
  function expr(){var v=term();while(t[p]==="+"||t[p]==="-"){var o=t[p++],r=term();v=o==="+"?v+r:v-r}return v}
  function term(){var v=unary();for(;;){if(t[p]==="*"){p++;v*=unary()}else if(t[p]==="/"){p++;var d=unary();if(d===0)throw E("Cannot divide by zero","Dividing by 0 has no answer. Check the bottom part (denominator) of your fraction.");v/=d}else if(isVal(t[p])){v*=unary()}else return v}}
  function unary(){if(t[p]==="-"){p++;return -unary()}if(t[p]==="+"){p++;return unary()}return pow()}
  function pow(){var b=post();if(t[p]==="^"){p++;var e=unary(),r=Math.pow(b,e);
    if(isNaN(r))throw E("That power has no real answer","A negative number raised to a fractional power is not real. For cube roots, use cbrt( ).");
    if(!isFinite(r))throw E("That power is not defined or too large","Zero to a negative power means dividing by zero. Check the base and the power.");
    NOTES.push(fmt(b)+"^"+fmt(e)+" = "+fmt(r)+" ("+fmt(b)+" multiplied by itself "+fmt(e)+" times, using the exponent/power rule)");
    return r}return b}
  function post(){var v=prim();while(t[p]==="!"){p++;v=fact(v)}return v}
  function prim(){
    var x=t[p++];
    if(x===undefined)throw E("The expression looks incomplete","Something is missing at the end, for example a number after a + or × sign.");
    if(x==="("){var v=expr();if(t[p++]!==")")throw bad;return v}
    if(/^[\d.]/.test(x))return parseFloat(x);
    if(x==="pi")return Math.PI;
    if(x==="e")return Math.E;
    if(vars&&x in vars)return vars[x];
    if((x==="ncr"||x==="npr")&&t[p]==="("){
      p++;var a1=expr();
      if(t[p]!==",")throw E(x+" needs two numbers","Write it like "+x+"(5,3) or 5"+(x==="ncr"?"C":"P")+"3.");
      p++;var b1=expr();if(t[p++]!==")")throw bad;
      return x==="ncr"?nCr(a1,b1):nPr(a1,b1);
    }
    if(FN.indexOf(x)>=0){
      if(x==="log"&&t[p]==="("){p++;var a1=expr(),b1=10;if(t[p]===","){p++;b1=expr()}if(t[p++]!==")")throw bad;return logb(a1,b1)}
      if(!isVal(t[p])&&t[p]!=="-")throw E("'"+x+"' needs a number after it","Write it like "+x+"(100) or "+x+" 100.");
      var a=t[p]==="("?prim():unary();
      return apply(x,a,deg)}
    throw E("I don't know '"+x+"'","Use sin, cos, tan, asin, acos, atan, log, ln, log2, sqrt, abs, pi, e, or the letter x.")
  }
  var r=expr();if(p<t.length)throw E("Unexpected '"+t[p]+"'","Check for a misplaced symbol or bracket near '"+t[p]+"'.");
  return r;
}
function rawFact(n){
  if(n<0||Math.abs(n-Math.round(n))>1e-9)throw E("nCr / nPr need whole numbers","Both numbers should be whole numbers (0, 1, 2, ...).");
  if(n>170)throw E("That factorial is too large to calculate","Use smaller numbers.");
  var r=1;for(var i=2;i<=n;i++)r*=i;return r}
function nCr(n,r){
  if(r<0||r>n)throw E("nCr needs 0 ≤ r ≤ n","r cannot be negative or bigger than n. Check "+n+"C"+r+".");
  var val=Math.round(rawFact(n)/(rawFact(r)*rawFact(n-r)));
  NOTES.push(n+"C"+r+" = "+n+"! ÷ ("+r+"! × "+(n-r)+"!) = "+val+"  (ways to choose "+r+" from "+n+", order doesn't matter)");
  return val}
function nPr(n,r){
  if(r<0||r>n)throw E("nPr needs 0 ≤ r ≤ n","r cannot be negative or bigger than n. Check "+n+"P"+r+".");
  var val=Math.round(rawFact(n)/rawFact(n-r));
  NOTES.push(n+"P"+r+" = "+n+"! ÷ "+(n-r)+"! = "+val+"  (ordered arrangements of "+r+" from "+n+")");
  return val}
function gcd(a,b){return b?gcd(b,a%b):Math.abs(a)}
function frac(n){for(var d=1;d<=1000;d++){var m=Math.round(n*d);if(Math.abs(n-m/d)<1e-9)return d===1?String(m):m+"/"+d}return null}
function fmt(n){
  if(!isFinite(n))return "undefined";
  if(Math.abs(n)<1e-12)return "0";
  var f=frac(n),dec=String(parseFloat(n.toPrecision(10)));
  if(f===null)return dec;
  return f.indexOf("/")>0?f+"  (≈ "+dec+")":f}
function primeFactors(n){var r=[],d=2;while(n>1&&d*d<=n){while(n%d===0){r.push(d);n/=d}d++}if(n>1)r.push(n);return r}
function checkVar(L,R,v,known,val,deg){
  var vars={};for(var k in known)vars[k]=known[k];vars[v]=val;
  var l=calc(L,vars,deg),r=calc(R,vars,deg);
  return "  "+v+" = "+fmt(val)+": left side = "+fmt(l)+", right side = "+fmt(r)+(Math.abs(l-r)<1e-6*(1+Math.abs(l))?"  ✔ equal":"  ≈")}

var TOKRE=/\d+\.?\d*[eE][+-]?\d+|\.\d+[eE][+-]?\d+|\d+\.?\d*|\.\d+|log10|log2|[a-z]+|[-+*\/^()!,]/g;
function extractVars(s){var toks=s.match(TOKRE)||[],out=[];toks.forEach(function(tk){if(/^[a-z]$/.test(tk)&&tk!=="e"&&out.indexOf(tk)<0)out.push(tk)});return out}
function splitClauses(s){var parts=[],depth=0,cur="";for(var i=0;i<s.length;i++){var ch=s[i];if(ch==="(")depth++;if(ch===")")depth--;if(ch===","&&depth===0){parts.push(cur);cur=""}else cur+=ch}parts.push(cur);return parts.map(function(x){return x.trim()}).filter(Boolean)}

function solveOneVar(L,R,v,known,deg,eqStr){
  if(!L.trim()||!R.trim())throw E("One side of '"+eqStr+"' is empty","Write both sides, for example a + 2 = 5.");
  var sub=function(val){var vars={};for(var k in known)vars[k]=known[k];vars[v]=val;return vars};
  var f=function(val){return calc(L,sub(val),deg)-calc(R,sub(val),deg)};
  var c=f(0),f1=f(1),fm=f(-1),a=(f1+fm)/2-c,b=(f1-fm)/2;
  var tol=1e-7*(1+Math.abs(a)+Math.abs(b)+Math.abs(c));
  if(Math.abs(f(2)-(4*a+2*b+c))>tol||Math.abs(f(3)-(9*a+3*b+c))>tol)throw E("I can only solve linear or quadratic equations for one unknown letter","Break '"+eqStr+"' into a simpler equation using only + − × ÷ ^ with one unknown letter.");
  var note=Object.keys(known).length?" (using "+Object.keys(known).map(function(k){return k+" = "+fmt(known[k])}).join(", ")+")":"";
  if(Math.abs(a)<1e-9){
    if(Math.abs(b)<1e-9){
      if(Math.abs(c)<1e-9)throw E("'"+eqStr+"' is true for every value of "+v,"This equation alone doesn't pin down "+v+". Give another equation.");
      throw E("'"+eqStr+"' has no solution"+note,"The two sides can never be equal for any "+v+".");
    }
    var val=-c/b;
    return {kind:"linear",value:val,text:eqStr+note+"\n  → "+fmt(b)+v+" + ("+fmt(c)+") = 0\n  → "+v+" = "+fmt(val)+"\n"+checkVar(L,R,v,known,val,deg)};
  }
  var D=b*b-4*a*c;
  if(Math.abs(D)<1e-9){var val=-b/(2*a);return {kind:"linear",value:val,text:eqStr+note+" (quadratic, repeated root)\n  → D = 0, "+v+" = "+fmt(val)+"\n"+checkVar(L,R,v,known,val,deg)}}
  if(D>0){var s=Math.sqrt(D),x1=(-b+s)/(2*a),x2=(-b-s)/(2*a);
    return {kind:"quadratic",roots:[x1,x2],text:eqStr+note+" (quadratic)\n  → D = "+fmt(D)+"\n  → "+v+" = "+fmt(x1)+"  or  "+v+" = "+fmt(x2)+"\n"+checkVar(L,R,v,known,x1,deg)+"\n"+checkVar(L,R,v,known,x2,deg)};}
  var real=-b/(2*a),imag=Math.sqrt(-D)/(2*a);
  return {kind:"complex",real:real,imag:imag,text:eqStr+note+" (quadratic)\n  → D = "+fmt(D)+", which is negative, so there is no real solution.\n  → complex: "+v+" = "+fmt(real)+" ± "+fmt(imag)+"i"};
}

function gaussSolve(A,b){
  var m=A.length,n=A[0].length,M=A.map(function(row,i){return row.concat([b[i]])}),row=0,pivots=[];
  for(var col=0;col<n&&row<m;col++){
    var piv=-1,best=1e-9;
    for(var r=row;r<m;r++){if(Math.abs(M[r][col])>best){best=Math.abs(M[r][col]);piv=r}}
    if(piv<0)continue;
    var tmp=M[row];M[row]=M[piv];M[piv]=tmp;
    var pv=M[row][col];
    for(var c=col;c<=n;c++)M[row][c]/=pv;
    for(var r2=0;r2<m;r2++){if(r2!==row){var factor=M[r2][col];for(var c2=col;c2<=n;c2++)M[r2][c2]-=factor*M[row][c2]}}
    pivots.push(col);row++;
  }
  for(var r3=row;r3<m;r3++){var allzero=true;for(var c3=0;c3<n;c3++)if(Math.abs(M[r3][c3])>1e-7)allzero=false;if(allzero&&Math.abs(M[r3][n])>1e-6)return {status:"inconsistent"}}
  if(pivots.length<n)return {status:"underdetermined"};
  var sol=new Array(n).fill(0);
  for(var i=0;i<pivots.length;i++)sol[pivots[i]]=M[i][n];
  return {status:"ok",sol:sol};
}
function trySolveSystem(eqs,idxs,vars,known,deg){
  var A=[],bcol=[];
  for(var ii=0;ii<idxs.length;ii++){
    var eq=eqs[idxs[ii]],p=eq.indexOf("="),L=eq.slice(0,p),R=eq.slice(p+1);
    function f(assign){var vs={};for(var k in known)vs[k]=known[k];vars.forEach(function(v,j){vs[v]=assign[j]});return calc(L,vs,deg)-calc(R,vs,deg)}
    var zero=vars.map(function(){return 0}),c0=f(zero),row=[];
    for(var j=0;j<vars.length;j++){
      var e=zero.slice();e[j]=1;var c1=f(e);var coeff=c1-c0;
      var e2=zero.slice();e2[j]=2;var c2=f(e2);
      if(Math.abs((c2-c0)-2*coeff)>1e-6*(1+Math.abs(coeff)+Math.abs(c0)))return null;
      row.push(coeff);
    }
    A.push(row);bcol.push(-c0);
  }
  var r=gaussSolve(A,bcol);
  return r.status==="ok"?r.sol:null;
}

function algebraSolve(full,deg){
  var clauses=splitClauses(full),targets=[],eqs=[];
  clauses.forEach(function(cl){
    var m=cl.match(/^(?:find|solve for|what is)\s+(?:the\s+values?\s+of\s+)?([a-z](?:\s*(?:,|and)\s*[a-z])*)\??$/);
    if(m){m[1].split(/\s*(?:,|and)\s*/).forEach(function(v){if(targets.indexOf(v)<0)targets.push(v)});return}
    if(cl.indexOf("=")<0){
      if(/^[a-z]\??$/.test(cl)){var lv=cl.replace("?","");if(targets.indexOf(lv)<0)targets.push(lv);return}
      throw E("I couldn't understand '"+cl+"'","Each part should be an equation like a + b = 5, or a 'find a' instruction.");
    }
    eqs.push(cl);
  });
  if(!eqs.length)throw E("No equation given","Give at least one equation, for example a + b = 5.");
  var allVars=[];
  eqs.forEach(function(e){extractVars(e).forEach(function(v){if(allVars.indexOf(v)<0)allVars.push(v)})});
  if(!targets.length){
    if(allVars.length===1)targets=[allVars[0]];
    else if(eqs.length>=allVars.length)targets=allVars.slice();
    else throw E("Please say which letter to find","There's more than one unknown ("+allVars.join(", ")+"). Add ', find a' (with the letter you want) at the end.");
  }
  var known={},steps=[],solved={},progress=true,guard=0;
  while(progress&&guard++<25){
    progress=false;
    for(var i=0;i<eqs.length;i++){
      if(solved[i])continue;
      var eq=eqs[i],idx=eq.indexOf("="),L=eq.slice(0,idx),R=eq.slice(idx+1);
      var need=extractVars(eq).filter(function(v){return !(v in known)});
      if(need.length===1){
        var v=need[0],res=solveOneVar(L,R,v,known,deg,eq);
        steps.push(res.text);
        if(res.kind==="linear"){known[v]=res.value;solved[i]=true;progress=true}
        else if(res.kind==="quadratic"){
          if(targets.indexOf(v)>=0&&targets.length===1)return steps.join("\n\n")+"\n\n✅ "+v+" = "+fmt(res.roots[0])+"\n✅ "+v+" = "+fmt(res.roots[1]);
          known[v]=res.roots[0];solved[i]=true;progress=true;
        } else {
          if(targets.indexOf(v)>=0&&targets.length===1)return steps.join("\n\n")+"\n\n✅ "+v+" = "+fmt(res.real)+" ± "+fmt(res.imag)+"i (complex, no real solution)";
          throw E("'"+eq+"' has no real solution for "+v,"A later equation needs a real value of "+v+", but this one only has a complex answer.");
        }
      }
    }
  }
  var missing=targets.filter(function(t){return !(t in known)});
  if(missing.length){
    var idxs=[],vars=[];
    for(var i2=0;i2<eqs.length;i2++){
      if(solved[i2])continue;
      idxs.push(i2);
      extractVars(eqs[i2]).forEach(function(v){if(!(v in known)&&vars.indexOf(v)<0)vars.push(v)});
    }
    if(idxs.length>=vars.length&&vars.length>0){
      var sol=trySolveSystem(eqs,idxs,vars,known,deg);
      if(sol){
        vars.forEach(function(v,j){known[v]=sol[j]});
        steps.push("Solved together as simultaneous equations:\n"+idxs.map(function(i3){return "  "+eqs[i3]}).join("\n")+"\n  → "+vars.map(function(v,j){return v+" = "+fmt(sol[j])}).join(", "));
      }
    }
    missing=targets.filter(function(t){return !(t in known)});
  }
  if(missing.length)throw E("Not enough information to find "+missing.join(", "),"I need an equation where only "+missing.join(", ")+" is unknown once the other values are substituted in.");
  return steps.join("\n\n")+"\n\n"+targets.map(function(t){return "✅ "+t+" = "+fmt(known[t])}).join("\n");
}

function answer(q){
  var deg=$("ang").value==="deg",lc=q.toLowerCase().trim();NOTES=[];
  lc=lc.replace(/(\d+(?:\.\d+)?)\s*c\s*(\d+(?:\.\d+)?)/g,"ncr($1,$2)").replace(/(\d+(?:\.\d+)?)\s*p\s*(\d+(?:\.\d+)?)/g,"npr($1,$2)");
  var m=lc.match(/^(hcf|gcd|lcm)\s*\(?\s*(\d+)\s*[\s,]\s*(\d+)\s*\)?$/);
  if(m){var a=+m[2],b=+m[3],g=gcd(a,b);
    return m[1]==="lcm"?"LCM("+a+", "+b+") = "+a+" × "+b+" ÷ HCF\n= "+(a*b)+" ÷ "+g+"\n\n✅ "+(a*b/g)+"\n\n📘 The LCM is the smallest number both "+a+" and "+b+" divide into.":"Prime factors of "+a+": "+primeFactors(a).join(" × ")+"\nPrime factors of "+b+": "+primeFactors(b).join(" × ")+"\n\n✅ HCF("+a+", "+b+") = "+g+"\n\n📘 The HCF is the biggest number that divides both "+a+" and "+b+" exactly."}
  if(/^(hcf|gcd|lcm)\b/.test(lc))throw E("hcf/lcm needs exactly two whole numbers","Write it like hcf 36 48, hcf 36,48, or hcf(36,48). You gave: '"+q+"'.");
  m=lc.match(/^(factor|factors|prime)\s*\(?\s*(\d+)\s*\)?$/);
  if(m){var n=+m[2],pf=primeFactors(n);return n+" = "+pf.join(" × ")+(pf.length===1&&n>1?"\n\n✅ "+n+" is a prime number":"")}
  if(/^(factor|factors|prime)\b/.test(lc))throw E("'"+q+"' needs exactly one whole number","Write it like factor 360 or factor(360).");
  if(lc.indexOf("=")>=0||/^(find|solve for|what is)\b/.test(lc))return algebraSolve(lc,deg);
  var vs=extractVars(lc);
  if(vs.length)throw E("'"+vs.join(", ")+"' is unknown here","Add '=' to make an equation (e.g. "+q+" = 0), or write it as 'a + b = 5, find a'.");
  var v=calc(lc,null,deg);
  if(!isFinite(v))throw E("The answer is undefined or too large to show","Check for division by zero or a very big power.");
  var ex=NOTES.slice(),ops=(lc.match(/[+\-*\/^×÷]/g)||[]).length;
  if(ops>=2||lc.indexOf("(")>=0)ex.push("Order of operations (BODMAS): Brackets first, then Orders (powers and roots), then Division and Multiplication, then Addition and Subtraction.");
  return q+"\n\n✅ = "+fmt(v)+(ex.length?"\n\n📘 Explanation:\n• "+ex.join("\n• "):"")
}

/* Offline assistant extensions: all calculations run locally; no API is needed. */
(function(){
  var originalAnswer = answer;
  function numericList(s){
    return s.split(/[\s,;]+/).filter(Boolean).map(Number);
  }
  function statsAnswer(q){
    var m=q.match(/^(mean|average|median|mode|variance|standard deviation|std|sd|statistics|stats)\s*[:(]?\s*([0-9.,;\s-]+)\)?$/i);
    if(!m)return null;
    var a=numericList(m[2]);
    if(!a.length||a.some(function(x){return !isFinite(x)}))throw E("Please provide a list of numbers","Example: mean 4, 6, 8, 10 or statistics 2, 4, 6, 8.");
    var sorted=a.slice().sort(function(x,y){return x-y}),sum=a.reduce(function(x,y){return x+y},0),mean=sum/a.length;
    var mid=Math.floor(sorted.length/2),median=sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
    var counts={};a.forEach(function(x){counts[x]=(counts[x]||0)+1});
    var max=Math.max.apply(null,Object.keys(counts).map(function(k){return counts[k]}));
    var modes=Object.keys(counts).filter(function(k){return counts[k]===max}).map(Number);
    var variance=a.reduce(function(s,x){return s+Math.pow(x-mean,2)},0)/a.length;
    var which=m[1].toLowerCase();
    var out="Data: "+a.join(", ")+"\nCount = "+a.length+"\nSum = "+fmt(sum)+"\nMean = "+fmt(mean)+"\nMedian = "+fmt(median)+"\nMode = "+(max===1?"No repeated value":modes.map(fmt).join(", "))+"\nPopulation variance = "+fmt(variance)+"\nStandard deviation = "+fmt(Math.sqrt(variance));
    if(which==="mean"||which==="average")return "Mean = sum ÷ count\n= "+fmt(sum)+" ÷ "+a.length+"\n✅ "+fmt(mean);
    if(which==="median")return "Sorted data: "+sorted.join(", ")+"\n✅ Median = "+fmt(median);
    if(which==="mode")return "✅ Mode = "+(max===1?"No repeated value":modes.map(fmt).join(", "));
    if(which==="variance")return "Mean = "+fmt(mean)+"\nVariance = Σ(x − mean)² ÷ n\n✅ "+fmt(variance);
    if(which==="standard deviation"||which==="std"||which==="sd")return "Standard deviation = √variance\n= √"+fmt(variance)+"\n✅ "+fmt(Math.sqrt(variance));
    return out;
  }
  function derivativeAnswer(q){
    var m=q.match(/^(?:differentiate|derivative|derive|d\/dx)\s+(.+)$/i);
    if(!m)return null;
    var expr=m[1].trim(),h=1e-5;
    try{
      var f=function(x){return calc(expr,{x:x},$("ang").value==="deg")};
      var x0=0, y0=f(x0), d=(f(h)-f(-h))/(2*h);
      var samples=[-2,-1,0,1,2].map(function(x){return "x="+x+": "+fmt(f(x))});
      return "Offline numerical differentiation\nExpression: "+expr+"\nAt x = 0:\nf(0) = "+fmt(y0)+"\nf′(0) ≈ [f(h) − f(−h)] ÷ 2h\n✅ f′(0) ≈ "+fmt(d)+"\n\nFunction checks:\n"+samples.join("\n")+"\n\nFor an exact symbolic polynomial derivative, use the built-in polynomial format: derivative of x^3+2x^2-5x.";
    }catch(e){throw E("I could not differentiate that expression","Use an expression in x, for example: derivative sin(x)+x^2 or differentiate 3*x^2+2*x.");}
  }
  function polynomialDerivative(q){
    var m=q.match(/^(?:exact derivative|polynomial derivative|derivative of)\s+(.+)$/i);
    if(!m)return null;
    var s=m[1].replace(/\s+/g,"").replace(/-/g,"+-"),terms=s.split("+").filter(Boolean),out=[];
    terms.forEach(function(t){
      var z=t.match(/^([+-]?(?:\d*\.?\d+)?)x(?:\^(\d+))?$/i);
      if(z){
        var c=z[1];if(c===""||c==="+")c=1;else if(c==="-")c=-1;else c=Number(c);
        var n=z[2]?Number(z[2]):1;if(n)c*=n;else c=0;
        if(n>1)out.push((c<0?"-":"+")+Math.abs(c)+"x^"+(n-1));
        else if(n===1)out.push((c<0?"-":"+")+Math.abs(c));
      }else if(/^[+-]?\d+(?:\.\d+)?$/.test(t)){}
      else throw E("That is not a simple polynomial","Example: derivative of 3x^3 + 2x^2 - 5x + 7");
    });
    var result=out.join("").replace(/^\+/,"").replace(/\^1\b/g,"");
    return "Polynomial power rule: d/dx(axⁿ) = a·n·xⁿ⁻¹\n"+m[1]+"\n✅ f′(x) = "+(result||"0");
  }
  function percentAnswer(q){
    var m=q.match(/^(\d+(?:\.\d+)?)\s*%\s*(?:of)\s*(-?\d+(?:\.\d+)?)$/i);
    if(m){var a=Number(m[1]),b=Number(m[2]);return a+"% of "+b+" = ("+a+" ÷ 100) × "+b+"\n✅ "+fmt(a*b/100);}
    m=q.match(/^(-?\d+(?:\.\d+)?)\s*(?:as a percentage of|is what percent of)\s*(-?\d+(?:\.\d+)?)$/i);
    if(m){var a=Number(m[1]),b=Number(m[2]);if(!b)throw E("Cannot divide by zero","The reference value must not be zero.");return a+" ÷ "+b+" × 100\n✅ "+fmt(a/b*100)+"%";}
    return null;
  }
  function matrixAnswer(q){
    var m=q.match(/^det(?:erminant)?\s*[:(]?\s*(.+)$/i);
    if(!m)return null;
    var rows=m[1].replace(/[\[\]()]/g,"").split(/[;|]/).map(numericList);
    if(rows.length===1&&rows[0].length===4)rows=[rows[0].slice(0,2),rows[0].slice(2,4)];
    if(rows.some(function(r){return r.length!==rows.length})||rows.length<2||rows.length>3)
      throw E("Please enter a 2×2 or 3×3 square matrix","Examples: det 1,2;3,4  or  det 1,2,3;4,5,6;7,8,9");
    var d=rows.length===2?rows[0][0]*rows[1][1]-rows[0][1]*rows[1][0]:
      rows[0][0]*(rows[1][1]*rows[2][2]-rows[1][2]*rows[2][1])-rows[0][1]*(rows[1][0]*rows[2][2]-rows[1][2]*rows[2][0])+rows[0][2]*(rows[1][0]*rows[2][1]-rows[1][1]*rows[2][0]);
    return "Matrix:\n"+rows.map(function(r){return "[ "+r.join("   ")+" ]"}).join("\n")+"\n\nDeterminant = "+(rows.length===2?"ad − bc":"a(ei − fh) − b(di − fg) + c(dh − eg)")+"\n✅ "+fmt(d);
  }
  function conversationAnswer(q){
    var s=q.toLowerCase().trim();
    if(/^(hi|hello|hey|good morning|good evening)[!. ]*$/.test(s))return "Hello! I’m your offline Maths Solver. I can calculate, explain steps, solve linear and quadratic equations, work with trigonometry, logarithms, factorials, HCF/LCM, factors, combinations, statistics, percentages, and matrix determinants. Type Help for examples.";
    if(/^(who are you|what can you do|capabilities|help me)$/.test(s))return "I’m Maths Solver running locally in your browser. I do not need an API key or internet for offline calculations. I can solve supported maths problems and show working. Tap Help for examples and Formulas for the full formula sheet.";
    return null;
  }
  function normalizeAlg(s){
    s=s.trim().replace(/[?!]+$/,"");
    s=s.replace(/^(?:please\s+)?(?:can you\s+)?(?:solve|work out|calculate)\s+(?!for\b)(?:this\s+)?/i,"");
    var m=s.match(/^(?:find|solve for|solve|determine)\s+(?:the\s+values?\s+of\s+)?([a-z](?:\s*(?:,|and|&)\s*[a-z])*)\s*[:\-]\s*(.+=.+)$/i);
    if(m)s=m[2]+", find "+m[1];
    s=s.replace(/^solve\s*:\s*/i,"");
    s=s.replace(/\s*[,;]?\s+(find|solve for|determine)\s+(?:the\s+values?\s+of\s+)?(?:both\s+)?([a-z](?:\s*(?:,|and|&)\s*[a-z])*)\s*$/i,", find $2");
    if(s.indexOf("=")>=0&&!/^\s*det\b/i.test(s))s=s.replace(/;/g,",");
    if(s.indexOf("=")>=0)s=s.split(",").map(function(cl){var p=cl.split(/\s+and\s+/i);return p.length>1&&p.every(function(x){return x.indexOf("=")>=0})?p.join(", "):cl}).join(",");
    return s;
  }
  function wordProblem(s){
    var t=s.toLowerCase().replace(/[?.]+$/,"");
    if(!/\btwo\s+(?:positive\s+|whole\s+|natural\s+|real\s+)?numbers?\b/.test(t))return null;
    var W={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10},eqs=[],m,k;
    var N="(-?\\d+(?:\\.\\d+)?)";
    if(m=t.match(new RegExp("sum\\b.*?\\b(?:is|equals?|=)\\s*"+N)))eqs.push("x+y="+m[1]);
    if(m=t.match(new RegExp("difference\\b.*?\\b(?:is|equals?|=)\\s*"+N)))eqs.push("x-y="+m[1]);
    if(m=t.match(new RegExp("product\\b.*?\\b(?:is|equals?|=)\\s*"+N)))eqs.push("x*y="+m[1]);
    if(m=t.match(/\bone\s+(?:number\s+)?is\s+(twice|double|thrice|triple|half|(\d+(?:\.\d+)?|[a-z]+)\s+times)\s+(?:of\s+|as\s+(?:much|large)\s+as\s+)?(?:the\s+)?other/)){
      k=/twice|double/.test(m[1])?2:/thrice|triple/.test(m[1])?3:/half/.test(m[1])?0.5:(isNaN(+m[2])?W[m[2]]:+m[2]);
      if(k)eqs.push("x="+k+"*y");
    }
    if(m=t.match(new RegExp("\\bone\\s+(?:number\\s+)?is\\s+"+N+"\\s+(?:more|greater|larger|bigger)\\s+than\\s+(?:the\\s+)?other")))eqs.push("x-y="+m[1]);
    if(m=t.match(new RegExp("\\bone\\s+(?:number\\s+)?is\\s+"+N+"\\s+(?:less|smaller|lesser)\\s+than\\s+(?:the\\s+)?other")))eqs.push("y-x="+m[1]);
    return eqs.length>=2?eqs.join(", ")+", find x and y":null;
  }
  window.dragonNormalizeAlg=normalizeAlg;
  answer=function(q){
    var s=q.trim(),r,pre="";
    var wp=wordProblem(s);
    if(wp){pre="Let the two numbers be x and y (x is the first/larger one).\nSo: "+wp.replace(", find x and y","").replace(/, /g,"  and  ")+"\n\n";s=wp}
    s=normalizeAlg(s);
    r=conversationAnswer(s);if(r!==null)return r;
    r=statsAnswer(s);if(r!==null)return "Sure — here’s the result, with the working:\n\n"+r;
    r=percentAnswer(s);if(r!==null)return "Let’s calculate it step by step.\n\n"+r;
    r=matrixAnswer(s);if(r!==null)return "I’ll work out the determinant for you.\n\n"+r;
    r=polynomialDerivative(s);if(r!==null)return "Let’s use the power rule.\n\n"+r;
    r=derivativeAnswer(s);if(r!==null)return "I’ll estimate the derivative numerically and show the checks.\n\n"+r;
    r=originalAnswer(s);
    if(s.indexOf("=")>=0 || /^(find|solve for|what is)\b/i.test(s))
      return "Sure — let’s solve this step by step.\n\n"+pre+r+"\n\nThat’s the solution. You can ask me to explain any step in simpler words.";
    return "Here’s the calculation.\n\n"+r;
  };
})();
window.dragonMath={
 // does this message look like a maths problem this engine could answer?
 looks:function(t){t=String(t||'').trim();if(!t||t.length>260||/[\n]{2,}/.test(t))return false;
  if(/^(hi|hello|hey|help)\b/i.test(t))return false;
  if(/\bexplain\b|\bwhy\b|\bhow\b|\bdefine\b|\bderive\b|\bprove\b|\bmeaning\b/i.test(t))return false;
  if(/\bpage\b|\bopen\b|\bimage\b|\bwrite\b|\bessay\b|\bppt\b/i.test(t)&&!/=/.test(t))return false;
  if(/=/.test(t)&&/[0-9a-z]/i.test(t)&&/\d|\b[a-z]\b/i.test(t))return true;
  if(/^\s*(?:what is|calculate|solve|find|evaluate|compute|simplify|please solve)?\s*[-+*\/^().!%\d\sx×÷a-z]*\d[-+*\/^()!%×÷][-+*\/^().!%\d\sa-z×÷]*\??$/i.test(t)&&/\d/.test(t))return true;
  if(/^\s*(hcf|gcd|lcm|factors?|prime|det|mean|average|median|mode|variance|std|standard deviation|derivative|d\/dx)\b/i.test(t))return true;
  if(/^[\d.]+\s*%\s*of\s*[\d.]+\??$/i.test(t)||/\b\d+\s*(c|p)\s*\d+\b/i.test(t))return true;
  if(/\btwo\s+(?:positive\s+|whole\s+|natural\s+|real\s+)?numbers?\b/i.test(t)&&/sum|difference|product/i.test(t))return true;
  return false},
 // returns {ok:true,text} or {ok:false,msg,fix}
 solve:function(q){try{var r=answer(q);return {ok:true,text:String(r)}}catch(e){return {ok:false,msg:e&&e.m?e.m:'I could not understand that.',fix:e&&e.fix?e.fix:''}}}
};
})();
