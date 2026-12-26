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
      "<rect class=\"card-ring\" x=\"-3\" y=\"-3\" width=\"72\" height=\"98\" rx=\"10.5\" fill=\"none\" stroke-width=\"5\"/>"+
      (prism ? "<rect x=\"-1.5\" y=\"-1.5\" width=\"69\" height=\"95\" rx=\"9.5\" fill=\"#fff\" stroke=\""+INK+"\" stroke-width=\"1\"/>" : "")+
      "<g clip-path=\"url(#b-cc)\">"+inner+"</g>"+
      "<rect x=\"1.5\" y=\"1.5\" width=\"63\" height=\"89\" rx=\"6.5\" fill=\"none\" stroke=\""+(joker ? "#fff" : INK)+"\" stroke-width=\"3\"/>"+
      (joker ? "<rect x=\"-.5\" y=\"-.5\" width=\"67\" height=\"93\" rx=\"8.5\" fill=\"none\" stroke=\""+INK+"\" stroke-width=\"2\"/>" : "")+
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
      pips = use("quad","x=\""+(framed ? 8.5 : 6.5)+"\" y=\""+(framed ? 8.5 : 6.5)+"\"")+use("quad","x=\""+(framed ? 41.3 : 43.3)+"\" y=\""+(framed ? 67.3 : 69.3)+"\"");
      glint = framed ? "M44 18.5L50 10M50.5 18.5L54 13.500" : "M47 16.5L54 6.5M54.5 16.5L58.5 10.5";
    } else {
      var s = SUITS[card.color] || SUITS.PINK;
      inner = pat ? "<rect width=\"66\" height=\"92\" fill=\""+s.base+"\"/>"+use("pf-"+pat.id,"fill=\""+s.deep+"\" color=\""+s.deep+"\"")+rim(pat.grade)
                  : use("cf-"+s.key,"width=\"66\" height=\"92\"");
      pips = "<g fill=\"#fff\" stroke=\""+INK+"\" stroke-width=\"8\">"+use(s.pip,"x=\""+i+"\" y=\""+i+"\" width=\"12\" height=\"12\"")+use(s.pip,"x=\""+(54-i)+"\" y=\""+(80-i)+"\" width=\"12\" height=\"12\"")+"</g>";
      glint = framed ? "M27 20L34 10M34.5 20L38.5 14" : "M25 16.5L32 6.5M32.5 16.5L36.5 10.5";
    }
    return frame(inner+(framed ? sweep : ""),
      "<path d=\""+glint+"\" stroke=\"#fff\" stroke-width=\"3\" stroke-linecap=\"round\"/>"+pips+
      num(label, 33, label==="10" ? 63 : 64, label==="10" ? 45 : 52, card.isPrism ? 8 : 6.5), card.isPrism ? "prism" : "");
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
      "<rect x=\"1.5\" y=\"1.5\" width=\"29\" height=\"41\" rx=\"4\" fill=\"none\" stroke=\""+INK+"\" stroke-width=\"3\"/>"+
      (special ? "" : num(label, 16, card.isPrism ? 25 : 24.5, label==="10" ? 21 : 23, 4.4)+
        (s ? use(s.pip,"x=\"11.5\" y=\"29.5\" width=\"9\" height=\"9\" fill=\"#fff\" stroke=\""+INK+"\" stroke-width=\"8\"")
           : "<g transform=\"translate(9.8 28) scale(.78)\">"+use("quad")+"</g>"))+
      "<rect class=\"card-veil\" width=\"32\" height=\"44\" rx=\"5.5\" fill=\"#fff\"/></svg>";
  }
  function avatar(key){ return "<svg class=\"av\" aria-hidden=\"true\"><use href=\"#b-av-"+key+"\"/></svg>"; }
  function icon(name, cls){ return "<svg class=\"ic"+(cls ? " "+cls : "")+"\" aria-hidden=\"true\"><use href=\"#b-i-"+name+"\"/></svg>"; }
  function sticker(name, cls, style){ return "<svg class=\"stk"+(cls ? " "+cls : "")+"\""+(style ? " style=\""+style+"\"" : "")+" aria-hidden=\"true\"><use href=\"#b-"+name+"\"/></svg>"; }
  // The title lettering, five steps climbing like a straight. plate: on a yellow plate, no white rim.
  function logo(plate){
    function layer(c, w){ return "<g fill=\""+c+"\" stroke=\""+c+"\" stroke-linejoin=\"round\">"+use("logo","stroke-width=\""+(10.5+w)+"\"")+use("logo-x","stroke-width=\""+w+"\"")+"</g>"; }
    var top = use("logo","stroke=\""+INK+"\" stroke-width=\"10.5\" stroke-linejoin=\"miter\"");
    return "<svg class=\"logo\" viewBox=\"-14 -62 386 138\" stroke-linecap=\"square\" role=\"img\" aria-label=\"스트레이트!\">"+
      (plate ? top+use("logo-x","fill=\"#FF3B30\" stroke=\""+INK+"\" stroke-width=\"7\" paint-order=\"stroke\" stroke-linejoin=\"round\"")
             : "<g transform=\"translate(6 6)\">"+layer(INK,18)+"</g>"+layer(INK,18)+layer("#fff",12)+top+use("logo-x","fill=\"#FF3B30\""))+"</svg>";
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
  return { SUITS:SUITS, use:use, face:face, back:back, mini:mini, avatar:avatar, icon:icon, sticker:sticker, logo:logo, watchEmoji:watchEmoji, EMOJI:EMOJI };
})();
