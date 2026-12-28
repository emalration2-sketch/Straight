/* Languages. The game is written in Korean, and saved values and everything that travels between
   players stay Korean; this file puts another language on the page as text reaches it. In Korean
   it does nothing at all. Words: i18n/<lang>.js (tools/i18n/README.md says how the keys are made). */
(function(){
  "use strict";
  var LANGS = [["ko","한국어"],["en","English"],["ja","日本語"],["zh-Hans","简体中文"],["zh-Hant","繁體中文"]];
  var HAN = /[\u3131-\u318e\uac00-\ud7a3]/, VER = (/\?v=\w+/.exec((document.currentScript || {}).src || "") || [""])[0];
  function known(l){ return LANGS.some(function(x){ return x[0]===l; }); }
  function device(){
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "ko"];
    for(var i=0;i<list.length;i++){
      var l = String(list[i]).toLowerCase();
      if(/^zh/.test(l)) return /hant|tw|hk|mo/.test(l) ? "zh-Hant" : "zh-Hans";
      if(known(l.slice(0,2))) return l.slice(0,2);
    }
    return "en";
  }
  var lang = "";
  try{ lang = localStorage.getItem("straight-lang") || ""; }catch(e){}
  if(!known(lang)) lang = device();
  var I = window.I18N = {
    lang: lang, LANGS: LANGS, missing: {},
    set: function(l){ try{ localStorage.setItem("straight-lang", l); }catch(e){} location.reload(); },
    t: function(s){ return s; }, now: function(){}, add: function(){}
  };
  document.documentElement.lang = lang;
  if(lang==="ko") return;

  /* ---- the dictionary: exact text, text with numbers {0}, and patterns with any words in {0} ---- */
  var D = {}, NAMES = {}, PATTERNS = [], cache = {}, cached = 0;
  function own(o, k){ return Object.prototype.hasOwnProperty.call(o, k); }
  I.add = function(d){
    Object.keys(d.names || {}).forEach(function(k){ NAMES[k] = d.names[k]; D[k] = d.names[k]; });
    Object.keys(d.text || {}).forEach(function(k){
      D[k] = d.text[k];
      if(k.indexOf("{")===-1) return;
      var lit = k.replace(/\{\d\}/g, "");
      PATTERNS.push({ len:lit.length, words:lit.replace(/[^\uac00-\ud7a3]/g, "").length, spaced:/ /.test(lit), dotted:lit.indexOf(" · ")!==-1, out:d.text[k], order:(k.match(/\{\d\}/g) || []).map(function(h){ return +h.charAt(1); }),
        re:new RegExp("^"+k.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{\d\}/g, "([^]*?)")+"$") });
    });
    PATTERNS.sort(function(a, b){ return b.len-a.len; });
  };
  // "{0}" takes the value, "{0|coin|coins}" the first word for one and the second otherwise.
  function fill(out, v){
    if(typeof out==="function") return out.apply(null, v);
    return out.replace(/\{(\d)(?:\|([^|}]*)\|([^}]*))?\}/g, function(all, i, one, many){
      var x = v[i]===undefined ? "" : v[i];
      return one===undefined ? x : String(x).replace(/,/g, "")==="1" ? one : many;
    });
  }
  // A pattern with next to no words of its own ("{0}시", "{0}로") would also fit a nickname: what it
  // takes must be a number or something that can be translated.
  function usable(p, m, depth){
    if(p.words>2 || (p.words===2 && p.spaced)) return true;
    for(var i=1;i<m.length;i++) if(!/^[\d.,A]+$/.test(m[i]) && !(HAN.test(m[i]) && part(m[i], depth)!==m[i])) return false;
    return true;
  }
  function patterns(core, depth, dotted){
    for(var i=0;i<PATTERNS.length;i++){
      var p = PATTERNS[i], m = p.dotted===dotted ? p.re.exec(core) : null;
      if(!m || !usable(p, m, depth)) continue;
      var v = [];
      p.order.forEach(function(h, k){ v[h] = HAN.test(m[k+1]) ? part(m[k+1], depth) : m[k+1]; });
      var r = fill(p.out, v);
      if(r!==null) return r;
    }
    return null;
  }
  // Pieces around the words: a picture before or after them, a colon or a dot at the end.
  var EDGE = [/^((?:\p{Extended_Pictographic}\uFE0F?|<\d\/>) )([^]+)()$/u, /^()([^]+?)( (?:\p{Extended_Pictographic}\uFE0F?|<\d\/>|·))$/u, /^()([^:]+)(:)$/];
  function exact(core){
    if(own(D, core)) return fill(D[core], []);
    var nums = [], key = core.replace(/\d(?:[\d,.]*\d)?/g, function(n, at){
      // the numbers of <0> … </0> are places, not values
      return /<\/?$/.test(core.slice(0, at)) ? n : "{"+(nums.push(n)-1)+"}";
    });
    return nums.length && own(D, key) ? fill(D[key], nums) : null;
  }
  function look(core, depth){
    var whole = exact(core), e = EDGE[0].exec(core);
    if(whole===null && e && (whole = exact(e[2]))!==null) whole = e[1]+whole;
    if(whole!==null) return whole;
    var r = patterns(core, depth, true), m;
    if(r!==null) return r;
    if(core.indexOf(" · ")!==-1){
      var list = core.split(" · "), got = list.map(function(x){ return HAN.test(x) ? look(x, depth+1) : x; });
      if(got.every(function(x){ return x!==null; })) return got.join(" · ");
    }
    r = patterns(core, depth, false);
    if(r!==null || depth>2) return r;
    for(var i=0;i<EDGE.length;i++) if((m = EDGE[i].exec(core))){
      r = look(m[2], depth+1);
      if(r!==null) return m[1]+r+m[3];
      if(m[3]===":") return null;
    }
    // a line of chat, "name: words"; the name stays unless it is an avatar's
    if((m = /^([^:<]{1,24}): (<\d\/> )?([^]+)$/.exec(core))){
      r = HAN.test(m[3]) ? look(m[3], depth+1) : m[3];
      if(r!==null) return (own(NAMES, m[1]) ? NAMES[m[1]] : m[1])+": "+(m[2] || "")+r;
    }
    return null;
  }
  function part(s, depth){
    var m = /^(\s*)([^]*?)(\s*)$/.exec(s), r = depth<3 ? look(m[2], depth+1) : null;
    return r===null ? s : m[1]+r+m[3];
  }
  function word(s){
    if(!s || !HAN.test(s)) return null;
    if(own(cache, s)) return cache[s];
    // a name with its particle comes marked (josa() in index.html): it travels as one sign, without the particle
    var held = [], m = /^(\s*)([^]*?)(\s*)$/.exec(s), core = m[2].replace(/\u2060([^\u2060]*)\u2060(으로|로|이라|라|이|가|을|를|과|와)/g, function(all, w){
      return String.fromCharCode(0xE000+held.push(w)-1);
    }).replace(/\s+/g, " "), r = look(core, 0);
    if(r!==null && held.length) r = r.replace(/[\uE000-\uE00F]/g, function(c){
      var w = held[c.charCodeAt(0)-0xE000];
      return own(NAMES, w) ? NAMES[w] : /^((핑크|블루|옐로우|그린|프리즘) (A|\d+)|조커|폭탄 카드)$/.test(w) ? I.t(w) : w;
    });
    if(r===null && m[2].indexOf("\n")!==-1){ r = m[2].split("\n").map(I.t).join("\n"); if(r===m[2]) r = null; }
    if(cached++>3000){ cache = {}; cached = 0; }
    if(r===null) I.missing[core] = 1;
    return (cache[s] = r===null ? null : m[1]+r+m[3]);
  }
  I.t = function(s){ var r = word(String(s)); return r===null ? String(s) : r; };

  /* ---- a sentence with pieces inside: "코인 <0>220</0>이 필요해요" is looked up whole ---- */
  function sentence(e){
    var kids = Array.prototype.slice.call(e.childNodes), first = -1, last = -1;
    kids.forEach(function(n, i){ if(n.nodeType===3 && n.nodeValue.trim()){ if(first<0) first = i; last = i; } });
    // pieces before the first words and after the last ones keep their place, unless they hold words
    while(first>0 && wordy(kids[first-1])) first--;
    while(last>=0 && last<kids.length-1 && wordy(kids[last+1])) last++;
    var run = kids.slice(first, last+1), els = [], key = "";
    if(!run.some(function(n){ return n.nodeType===1; })) return false;
    run.forEach(function(n){
      if(n.nodeType===3) key += n.nodeValue;
      else if(n.nodeName==="BR") key += "<br>";
      else if(n.nodeType===1){
        var i = els.push(n)-1;
        key += n.children.length || !n.textContent ? "<"+i+"/>" : "<"+i+">"+n.textContent+"</"+i+">";
      }
    });
    var out = word(key.replace(/\s+/g, " ").trim());
    if(out===null) return false;
    var mark = document.createComment("");
    e.insertBefore(mark, run[0]);
    run.forEach(function(n){ if(n.nodeType!==1 || n.nodeName==="BR") n.remove(); });
    out.replace(/<br>|<(\d)\/>|<(\d)>([^]*?)<\/\2>|[^<]+/g, function(all, empty, full, text){
      var n = empty!==undefined ? els[empty] : full!==undefined ? els[full] : all==="<br>" ? document.createElement("br") : document.createTextNode(all);
      if(!n) return "";
      if(full!==undefined && n.textContent!==text) n.textContent = text;
      e.insertBefore(n, mark);
      return "";
    });
    mark.remove();
    return true;
  }
  function wordy(n){ return n.nodeType===1 && n.nodeName!=="BR" && !n.children.length && !!n.textContent.trim() && !/^(BUTTON|OPTION|SELECT|SMALL|INPUT)$/.test(n.nodeName) && getInline(n); }
  function getInline(n){ return /^(A|B|I|EM|STRONG|SPAN|S)$/.test(n.nodeName); }

  // Players' names (translate="no") stay as they are, but a player without one goes by the avatar's name.
  function nick(s){
    var m = /^(\s*)([^]*?)( \(나\))?(\s*)$/.exec(s);
    if(!own(NAMES, m[2]) && !m[3]) return null;
    return m[1]+(own(NAMES, m[2]) ? NAMES[m[2]] : m[2])+(m[3] ? " ("+I.t("나")+")" : "")+m[4];
  }
  var ATTR = ["placeholder","aria-label","title","alt"];
  function off(e){ return e.closest && e.closest("[data-ko],script,style,textarea"); }
  function offAttr(e){ return e.closest && e.closest("[data-ko],script,style"); }
  function text(n){
    var p = n.parentNode;
    if(!p || !HAN.test(n.nodeValue) || off(p)) return;
    var no = p.closest("[translate=no]");
    var r = no ? nick(n.nodeValue) : word(n.nodeValue);
    if(r!==null) n.nodeValue = r;
  }
  function attrs(e){
    for(var i=0;i<ATTR.length;i++){
      var v = e.getAttribute(ATTR[i]);
      if(v && HAN.test(v)){ var r = word(v); if(r!==null) e.setAttribute(ATTR[i], r); }
    }
  }
  function mixed(e){
    if(!e.children.length || e.closest("[translate=no]")) return;
    for(var n = e.firstChild; n; n = n.nextSibling) if(n.nodeType===3 && HAN.test(n.nodeValue)){ sentence(e); return; }
  }
  function walk(root){
    if(root.nodeType===3){ if(root.parentNode && root.parentNode.nodeType===1 && !off(root.parentNode)) mixed(root.parentNode); text(root); return; }
    if(root.nodeType!==1 || offAttr(root)) return;
    var all = [root].concat(Array.prototype.slice.call(root.getElementsByTagName("*")));
    all.forEach(function(e){ if(!offAttr(e)) attrs(e); if(!off(e)) mixed(e); });
    if(!HAN.test(root.textContent)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    while(w.nextNode()) list.push(w.currentNode);
    list.forEach(text);
  }
  function handle(muts){
    muts.forEach(function(m){
      if(m.type==="characterData"){ if(HAN.test(m.target.nodeValue || "")) walk(m.target); }
      else if(m.type==="attributes") { if(!offAttr(m.target)) attrs(m.target); }
      else Array.prototype.forEach.call(m.addedNodes, function(n){ if(n.isConnected) walk(n); });
    });
  }
  // Before something is measured: the words that just reached the page, now rather than a moment later.
  var watch = null;
  I.now = function(node){ if(node) walk(node); else if(watch) handle(watch.takeRecords()); };
  I.watch = function(){
    walk(document.body);
    document.title = I.t(document.title);
    watch = new MutationObserver(handle);
    watch.observe(document.body, { childList:true, characterData:true, subtree:true, attributes:true, attributeFilter:ATTR });
  };
  ["alert","confirm"].forEach(function(f){ var old = window[f]; window[f] = function(s){ return old.call(window, I.t(s)); }; });

  /* ---- letters for each language ---- */
  var FONT = { en:null, ja:["Dela+Gothic+One&family=M+PLUS+1p:wght@700;900", "\"Dela Gothic One\"", "\"M PLUS 1p\""],
    "zh-Hans":["Noto+Sans+SC:wght@700;900", "\"Noto Sans SC\"", "\"Noto Sans SC\""], "zh-Hant":["Noto+Sans+TC:wght@700;900", "\"Noto Sans TC\"", "\"Noto Sans TC\""] }[lang];
  var css = "";
  if(FONT){
    document.write("<link rel=\"stylesheet\" href=\"https://fonts.googleapis.com/css2?family="+FONT[0]+"&display=swap\">");
    css = "html:root{--han:"+FONT[1]+",\"Black Han Sans\",sans-serif;--body:"+FONT[2]+",\"Gothic A1\",sans-serif;}html:root,html:root body{word-break:normal;word-break:auto-phrase;line-break:strict;overflow-wrap:anywhere;}html:root .coll-item:not(.set-card,.month-card) .coll-item-name{font-size:12.5px;letter-spacing:-.04em;white-space:nowrap;}@media (max-width:359px){html:root .coll-item:not(.set-card,.month-card) .coll-item-name{font-size:11px;}}";
  } else css = "html:root{--han:\"Lilita One\",\"Black Han Sans\",sans-serif;}@media (max-width:389px){html:root .coll-tab{font-size:12px;letter-spacing:-.05em;}html:root .coll-tab.primary{font-size:13px;}html:root .coll-item:not(.set-card,.month-card) .coll-item-name{font-size:13.5px;}}@media (max-width:359px){html:root .ms-tab{font-size:12px;letter-spacing:-.03em;}html:root .ms-tabs{gap:5px;}html:root .coll-tab{font-size:11px;}html:root .coll-tab.primary{font-size:12px;}html:root .coll-item:not(.set-card,.month-card) .coll-item-name{font-size:12px;}}";
  document.write("<style>"+css+"</style><script src=\"i18n/"+lang+".js"+VER+"\"><\/script>");
})();
