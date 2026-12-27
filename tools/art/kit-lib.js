// Shared drawing helpers. Every picture is an SVG symbol that a file in art/ has put in the page.
window.Art = (function(){
  var INK = "#1A1423";
  var SUITS = {
    PINK:   { key:"p", pip:"flower", base:"#FF4F93", deep:"#D92E73" },
    BLUE:   { key:"b", pip:"drop",   base:"#2D7BFF", deep:"#1557D6" },
    YELLOW: { key:"y", pip:"star",   base:"#FFC21A", deep:"#E09A00" },
    GREEN:  { key:"g", pip:"leaf",   base:"#17B26A", deep:"#0B8A4E" }
  };
  function use(id, attrs){ return "<use href=\"#b-"+id+"\""+(attrs ? " "+attrs : "")+"/>"; }
  function num(label, x, y, size, line){
    var wide = label==="10" ? " letter-spacing=\""+(-size*0.045)+"\" dx=\""+(-size*0.02)+"\"" : "";
    return "<text class=\"card-num\" x=\""+x+"\" y=\""+y+"\" font-size=\""+size+"\" text-anchor=\"middle\" fill=\"#fff\" stroke=\""+INK+"\" stroke-width=\""+line+"\" stroke-linejoin=\"round\" paint-order=\"stroke\""+wide+">"+label+"</text>";
  }
  // The rim a pattern's grade earns: hologram = shop, gold foil = 레전드, white = event only.
  function rim(grade){
    var fill = { paid:"url(#b-holo-s)", gm:"url(#b-gold-s)", event:"#fff" }[grade];
    return fill ? "<rect x=\"4.5\" y=\"4.5\" width=\"57\" height=\"83\" rx=\"4.5\" fill=\"none\" stroke=\""+fill+"\" stroke-width=\"5\"/>" : "";
  }
  function frame(inner, over, kind){
    var prism = kind==="prism", joker = kind==="joker";
    return "<svg class=\"card-art\" viewBox=\"0 0 66 92\" aria-hidden=\"true\">"+
      "<rect class=\"card-sh\" width=\"66\" height=\"92\" rx=\"8\"/>"+
      "<rect class=\"card-ring\" x=\"-3\" y=\"-3\" width=\"72\" height=\"98\" rx=\"10.5\" fill=\"none\" stroke-width=\"4.4\"/>"+
      (prism ? "<rect x=\"-1.5\" y=\"-1.5\" width=\"69\" height=\"95\" rx=\"9.5\" fill=\"#fff\" stroke=\""+INK+"\" stroke-width=\"1\"/>" : "")+
      "<g clip-path=\"url(#b-cc)\">"+inner+"</g>"+
      "<rect x=\"1\" y=\"1\" width=\"64\" height=\"90\" rx=\"7\" fill=\"none\" stroke=\""+(joker ? "#fff" : INK)+"\" stroke-width=\"2\"/>"+
      (joker ? "<rect x=\"-.5\" y=\"-.5\" width=\"67\" height=\"93\" rx=\"8.5\" fill=\"none\" stroke=\""+INK+"\" stroke-width=\"1.4\"/>" : "")+
      over+"<rect class=\"card-veil\" width=\"66\" height=\"92\" rx=\"8\" fill=\"#fff\"/></svg>";
  }
  var sweep = "<g class=\"card-sweep\"><path d=\"M-70 92L-30 0H-8L-48 92ZM-38 92L2 0H8L-32 92Z\" fill=\"#fff\"/></g>";
  // card: { color, value label, isPrism, isJoker, isReset }; pat: { id, grade } or null for a plain face.
  function face(card, label, pat){
    if(card.isReset) return frame(use("cf-m","width=\"66\" height=\"92\""), "", "bomb");
    if(card.isJoker) return frame(use("cf-j","width=\"66\" height=\"92\""), "", "joker");
    var framed = pat && /paid|gm|event/.test(pat.grade||""), i = framed ? 9 : 6.5, inner, pips, glint;
    if(card.isPrism){
      inner = use("cf-x","width=\"66\" height=\"92\"")+(pat ? "<g opacity=\".2\">"+use("pf-"+pat.id,"fill=\""+INK+"\" color=\""+INK+"\"")+"</g>"+rim(pat.grade) : "");
      pips = use("quad","x=\""+(framed ? 8.5 : 6.5)+"\" y=\""+(framed ? 8.5 : 6.5)+"\"");
      glint = framed ? "M44 18.5L50 10M50.5 18.5L54 13.500" : "M47 16.5L54 6.5M54.5 16.5L58.5 10.5";
    } else {
      var s = SUITS[card.color] || SUITS.PINK;
      inner = pat ? "<rect width=\"66\" height=\"92\" fill=\""+s.base+"\"/>"+"<g mask=\"url(#b-mid)\">"+use("pf-"+pat.id,"fill=\""+s.deep+"\" color=\""+s.deep+"\"")+"</g>"+rim(pat.grade)
                  : use("cf-"+s.key,"width=\"66\" height=\"92\"");
      pips = "<g fill=\"#fff\" stroke=\""+INK+"\" stroke-width=\"4.5\">"+use(s.pip,"x=\""+i+"\" y=\""+i+"\" width=\"13\" height=\"13\"")+"</g>";
      glint = framed ? "M46 18L52 9.5M52.5 18L55.5 13.5" : "M49 15.5L55.5 6.5M55.5 15.5L59 10.5";
    }
    return frame(inner+(framed ? sweep : ""),
      "<path d=\""+glint+"\" stroke=\"#fff\" stroke-width=\"2.6\" stroke-linecap=\"round\"/>"+pips+
      num(label, 33, label==="10" ? 64 : 66, label==="10" ? 47 : 55, card.isPrism ? 5 : 4), card.isPrism ? "prism" : "");
  }
  function back(pat){
    return frame(use(pat ? "pt-"+pat.id : "bk","width=\"66\" height=\"92\"")+(pat && /paid|gm|event/.test(pat.grade||"") ? sweep : ""), "", "");
  }
  // The small card in the collected piles: number on top, colour shape under it.
  function mini(card, label){
    var kind = card.isReset ? "cf-m" : card.isJoker ? "cf-j" : card.isPrism ? "cs-x" : "cs-"+(SUITS[card.color]||SUITS.PINK).key;
    var special = card.isReset || card.isJoker, s = SUITS[card.color];
    return "<svg class=\"card-art\" viewBox=\"0 0 32 44\" aria-hidden=\"true\"><rect class=\"card-sh\" width=\"32\" height=\"44\" rx=\"5.5\"/>"+
      "<rect class=\"card-ring\" x=\"-2\" y=\"-2\" width=\"36\" height=\"48\" rx=\"7\" fill=\"none\" stroke-width=\"4\"/>"+
      "<g clip-path=\"url(#b-ccs)\">"+use(kind,"width=\"32\" height=\"44\"")+"</g>"+
      "<rect x=\".9\" y=\".9\" width=\"30.2\" height=\"42.2\" rx=\"4.6\" fill=\"none\" stroke=\""+INK+"\" stroke-width=\"1.8\"/>"+
      (special ? "" : num(label, 16, card.isPrism ? 25 : 24.5, label==="10" ? 21 : 24, 2.4)+
        (s ? use(s.pip,"x=\"11.5\" y=\"29.5\" width=\"9\" height=\"9\" fill=\"#fff\"")
           : "<g transform=\"translate(9.8 28) scale(.78)\">"+use("quad")+"</g>"))+
      "<rect class=\"card-veil\" width=\"32\" height=\"44\" rx=\"5.5\" fill=\"#fff\"/></svg>";
  }
  function avatar(key){ return "<svg class=\"av\" aria-hidden=\"true\"><use href=\"#b-av-"+key+"\"/></svg>"; }
  // Filled by art/avatars*.js. FIT: [x %, y %, scale] that centres a sticker in its box.
  // MOVE: { l: layers bottom to top (a number stands still, a list moves), x: sparks and steam, b: the whole sticker }.
  var FIT = {}, MOVE = {};
  function mvAttr(q){
    var v = q[4], s = "transform-origin:"+q[1][0]+"% "+q[1][1]+"%;animation-duration:"+q[2]+"s";
    if(q[3]) s += ";animation-delay:"+q[3]+"s";
    for(var k in v) s += ";--"+k+":"+(k==="r" ? v[k]+"deg" : k==="x" || k==="y" ? (v[k]/2.4).toFixed(2)+"%" : v[k]);
    return " am-"+q[0]+"\" style=\""+s;
  }
  // The avatar cut into layers that move (art/avatar-motion.css). "" when it has none.
  function moving(key){
    var m = MOVE[key];
    if(!m) return "";
    function svg(cls, n){ return "<svg class=\"avl"+cls+"\" viewBox=\"0 0 240 240\" aria-hidden=\"true\"><use href=\"#b-avl-"+key+"-"+n+"\"/></svg>"; }
    var h = m.l.map(function(q){ return Array.isArray(q) ? svg(mvAttr(q.slice(1)), q[0]) : svg("", q); }).join("")+
      m.x.map(function(q){ return svg(" avx"+mvAttr(q.slice(1)), q[0]); }).join("");
    return "<span class=\"av-live\"><span class=\"avl"+(m.b ? mvAttr(m.b) : "")+"\">"+h+"</span></span>";
  }
  function fit(key, html){
    var f = FIT[key] || [0,0,1];
    return "<span class=\"av-fit\" style=\"transform:translate("+f[0]+"%,"+f[1]+"%) scale("+f[2]+")\">"+html+"</span>";
  }
  // One of the four faces of a 표현 세트: "tiger-1" (art/cheers.js).
  function cheer(name, cls){ return "<svg class=\"em"+(cls ? " "+cls : "")+"\" aria-hidden=\"true\"><use href=\"#b-em-"+name+"\"/></svg>"; }
  function icon(name, cls){ return "<svg class=\"ic"+(cls ? " "+cls : "")+"\" aria-hidden=\"true\"><use href=\"#b-i-"+name+"\"/></svg>"; }
  function sticker(name, cls, style){ return "<svg class=\"stk"+(cls ? " "+cls : "")+"\""+(style ? " style=\""+style+"\"" : "")+" aria-hidden=\"true\"><use href=\"#b-"+name+"\"/></svg>"; }
  // The title lettering, five steps climbing like a straight. plate: on a yellow plate, no white rim.
  function logo(plate){
    if(typeof I18N!=="undefined" && I18N.lang!=="ko") return logoLatin(plate);
    function layer(c, w){ return "<g fill=\""+c+"\" stroke=\""+c+"\" stroke-linejoin=\"round\">"+use("logo","stroke-width=\""+(10.5+w)+"\"")+use("logo-x","stroke-width=\""+w+"\"")+"</g>"; }
    var top = use("logo","stroke=\""+INK+"\" stroke-width=\"10.5\" stroke-linejoin=\"miter\"");
    return "<svg class=\"logo\" viewBox=\"-14 -62 386 138\" stroke-linecap=\"square\" role=\"img\" aria-label=\"스트레이트!\">"+
      (plate ? top+use("logo-x","fill=\"#FF3B30\" stroke=\""+INK+"\" stroke-width=\"7\" paint-order=\"stroke\" stroke-linejoin=\"round\"")
             : "<g transform=\"translate(4 4)\">"+layer(INK,16)+"</g>"+layer(INK,16)+layer("#fff",12)+top+use("logo-x","fill=\"#FF3B30\""))+"</svg>";
  }

  // Outside Korean the name is written STRAIGHT!, in the same layers and with the same hop.
  function logoLatin(plate){
    var L = [["S",-4,4,-4],["T",37,-4,3],["R",74.5,3,-3],["A",119,-3,2],["I",168.5,4,-3],["G",201,-3,3],["H",247.5,4,-2],["T",296,-3,3],["!",334,-9,8]];
    function put(set, attr){
      return "<g "+attr+">"+L.map(function(l, i){
        return (set==="x")===(i===8) || set==="all" ? "<text x=\""+l[1]+"\" y=\""+(33+l[2])+"\" transform=\"rotate("+l[3]+" "+(l[1]+20)+" 10)\">"+l[0]+"</text>" : "";
      }).join("")+"</g>";
    }
    function layer(c, w){ return put("all", "fill=\""+c+"\" stroke=\""+c+"\" stroke-width=\""+w+"\" stroke-linejoin=\"round\""); }
    return "<svg class=\"logo\" viewBox=\"-14 -62 386 138\" font-family=\"'Lilita One',sans-serif\" font-size=\"74\" role=\"img\" aria-label=\"STRAIGHT!\">"+
      (plate ? put("w", "fill=\""+INK+"\"")+put("x", "fill=\"#FF3B30\" stroke=\""+INK+"\" stroke-width=\"7\" paint-order=\"stroke\" stroke-linejoin=\"round\"")
             : "<g transform=\"translate(4 4)\">"+layer(INK,17)+"</g>"+layer(INK,17)+layer("#fff",11)+put("w", "fill=\""+INK+"\"")+put("x", "fill=\"#FF3B30\""))+"</svg>";
  }

  // Emoji in the code are short names for our own icons: phones draw emoji differently, so every
  // one that reaches the page is swapped for its symbol before it is painted.
  var EMOJI = {
    "⚡":"bolt","🏆":"trophy","🚫":"ban","👑":"crown","👥":"friend","⚠":"warn","🎁":"gift","✋":"hand","👋":"hand","🙋":"hand",
    "✅":"check","✔":"check","✓":"check","💳":"card","📮":"mail","📨":"mail","💌":"letter","📋":"mission","🎉":"party","🏳":"flag","🚩":"redflag",
    "★":"star","⭐":"star","🌟":"star","🛠":"wrench","🥇":"medal1","🥈":"medal2","🥉":"medal3","🏅":"medal1","↩":"undo","↪":"redo","🔥":"flame","✨":"sparkle",
    "🎪":"tent","📖":"book","🔁":"again","🔄":"again","🔀":"shuffle","🎲":"shuffle","💣":"bomb","💥":"boom","🔎":"search","🔍":"search","📢":"horn",
    "🔒":"lock","💎":"album","⚙":"gear","🤝":"shake","🙂":"smile","😀":"emote","🥲":"tear","😢":"cry","😜":"tongue","👍":"thumb",
    "✏":"pencil","🛍":"bag","✕":"close","✖":"close","❌":"close","⚖":"scale","🤖":"robot","🔑":"key","🌈":"prism","🃏":"joker","🎴":"cards",
    "📅":"calendar","🎮":"pad","📊":"chart","🐞":"bug","🗑":"trash","💬":"talk","🌐":"globe","➕":"plus","＋":"plus","⇅":"sort","🏠":"home","⚔":"swords",
    "❓":"question","⏳":"clock","⏱":"clock","⏰":"clock","🎟":"ticket","🟢":"online","👀":"eyes","🎯":"target","🎨":"palette","🔊":"sound",
    "←":"back","❄":"snow","🪙":"coin"
  };
  var KEYS = Object.keys(EMOJI).sort(function(a,b){ return b.length-a.length; });
  var RE = new RegExp("("+KEYS.join("|")+")\\uFE0F?", "g"), HAS = new RegExp(KEYS.join("|"));
  function swapText(node){
    var text = node.nodeValue;
    if(!text || !HAS.test(text)) return;
    var parent = node.parentNode;
    if(!parent || /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE|text)$/.test(parent.nodeName)) return;
    var frag = document.createDocumentFragment(), last = 0;
    text.replace(RE, function(all, ch, at){
      if(at>last) frag.appendChild(document.createTextNode(text.slice(last, at)));
      var holder = document.createElement("span");
      holder.innerHTML = icon(EMOJI[ch], "ic-t");
      frag.appendChild(holder.firstChild);
      last = at + all.length;
      return all;
    });
    if(last<text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    parent.replaceChild(frag, node);
  }
  function swapIn(root){
    if(root.nodeType===3){ swapText(root); return; }
    if(root.nodeType!==1 || !HAS.test(root.textContent)) return;
    var walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    while(walk.nextNode()) if(HAS.test(walk.currentNode.nodeValue)) list.push(walk.currentNode);
    list.forEach(swapText);
  }
  function watchEmoji(){
    swapIn(document.body);
    new MutationObserver(function(muts){
      muts.forEach(function(m){
        if(m.type==="characterData") swapText(m.target);
        else Array.prototype.forEach.call(m.addedNodes, function(n){ if(n.isConnected) swapIn(n); });
      });
    }).observe(document.body, { childList:true, characterData:true, subtree:true });
  }
  // The drawings of the avatars, patterns and faces wait as text. One is built when something on the page
  // first points at it: before the next picture is painted, so nobody sees it missing.
  var WAIT = {}, INNER = {}, box = null;
  function build(id, out){
    if(!own(WAIT, id)) id = own(INNER, id) ? INNER[id] : "";
    if(!id || !WAIT[id]) return;
    var s = WAIT[id];
    WAIT[id] = "";
    out.push(s);
    s.replace(/#(b-[\w-]+)/g, function(all, ref){ build(ref, out); });
  }
  function own(o, k){ return Object.prototype.hasOwnProperty.call(o, k); }
  function need(root){
    if(root.nodeType!==1) return;
    var out = [], list = root.localName==="use" ? [root] : root.getElementsByTagName("use");
    for(var i=0; i<list.length; i++) build((list[i].getAttribute("href") || "").slice(1), out);
    if(!out.length) return;
    if(!box){
      box = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      box.setAttribute("width", 0); box.setAttribute("height", 0); box.setAttribute("aria-hidden", "true");
      box.setAttribute("style", "position:absolute");
      document.body.insertBefore(box, document.body.firstChild);
    }
    box.insertAdjacentHTML("beforeend", out.join(""));
  }
  function defs(pieces, inner){
    for(var k in pieces) WAIT[k] = pieces[k];
    for(var j in inner) INNER[j] = inner[j];
    need(document.documentElement);
  }
  new MutationObserver(function(muts){
    muts.forEach(function(m){ if(m.target!==box) Array.prototype.forEach.call(m.addedNodes, need); });
  }).observe(document.documentElement, { childList:true, subtree:true });
  return { defs:defs, SUITS:SUITS, use:use, face:face, back:back, mini:mini, avatar:avatar, moving:moving, cheer:cheer, fit:fit, FIT:FIT, MOVE:MOVE, icon:icon, sticker:sticker, logo:logo, watchEmoji:watchEmoji, EMOJI:EMOJI };
})();
