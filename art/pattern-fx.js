/* Motion of the card patterns. live: moving parts over a card back. hit: the mark a capture leaves
   on the table, { html, ms }. rain: sticker names that fall on the winning screen.
   A pattern that is not listed here stays still.
   Every place below is x, y, width, height in the 66 x 92 drawing of a card (tools/art/patterns.mjs). */
var PatternFx = (function(){
  "use strict";
  // The picture inside the inked rim. The rim itself is the still card underneath, so it never moves.
  var RIMMED = [7.5,7.5,51,77], BARE = [2,2,62,88], CARD = [0,0,66,92];
  function n(v){ return +v.toFixed(2); }
  function spot(b, o){ return "left:"+n((b[0]-o[0])/o[2]*100)+"%;top:"+n((b[1]-o[1])/o[3]*100)+"%;width:"+n(b[2]/o[2]*100)+"%;height:"+n(b[3]/o[3]*100)+"%"; }
  // A piece of a drawing, lying exactly where it is drawn on the card.
  function bit(name, cls, b, o, more){
    return "<svg class=\""+cls+"\" viewBox=\""+b.join(" ")+"\" style=\""+spot(b, o)+(more ? ";"+more : "")+"\"><use href=\"#b-"+name+"\"/></svg>";
  }
  // A narrow slanted gap that runs across the box and shows the drawing in it: the gap moves one way, the drawing the other.
  function slit(name, cls, b, o, w, more){
    var lean = b[3]*.15, from = -(w+lean), to = b[2]+lean, up = lean+2;
    return "<span class=\"pt-slit "+cls+"\" style=\""+spot([b[0],b[1]-up,w,b[3]+2*up], o)+";--a:"+n(from/w*100)+"%;--b:"+n(to/w*100)+"%"+(more ? ";"+more : "")+"\">"+
      "<svg viewBox=\""+b.join(" ")+"\" style=\"left:0;top:"+n(up/(b[3]+2*up)*100)+"%;width:"+n(b[2]/w*100)+"%;height:"+n(b[3]/(b[3]+2*up)*100)+"%;transform-origin:"+n(w/2/b[2]*100)+"% 50%;--a:"+n(-from/b[2]*100)+"%;--b:"+n(-to/b[2]*100)+"%\"><use href=\"#b-"+name+"\"/></svg></span>";
  }
  // A twinkle of radius r at x, y.
  function spark(x, y, r, o, color, more){
    return "<svg class=\"pt-spark\" viewBox=\"-12 -12 24 24\" style=\""+spot([x-r*1.2,y-r*1.2,r*2.4,r*2.4], o)+";fill:"+color+(more ? ";"+more : "")+"\"><use href=\"#b-ph-spark\"/></svg>";
  }
  function pane(cls, html){ return "<span class=\"pt-pane"+(cls ? " "+cls : "")+"\">"+html+"</span>"; }
  function ground(id, o){ return bit("pb-"+id, "", o, o); }
  var R = RIMMED, B = BARE;

  var LIVE = {
    // light runs through the cracks, then the gem flashes
    onyx: pane("", slit("pm-onyx-2", "", R, R, 22) + bit("pm-onyx-3", "pt-flash", [13,32,32,35], R) + spark(47,33,9, R, "#fff")),
    // the panes light up one group after another, then a beam crosses the window
    stained: pane("", bit("pm-stained-1", "pt-glow", R, R) + bit("pm-stained-2", "pt-glow", R, R, "animation-delay:.5s") + bit("pm-stained-3", "pt-glow", R, R, "animation-delay:1s") + "<i class=\"pt-beam\"></i>"),
    // the mask wags its head, the star on it winks
    harlequin: pane("", ground("harlequin", R) + "<span class=\"pt-wag\">"+bit("pm-harlequin-1", "", R, R) + bit("pm-harlequin-2", "pt-wink", [33,33,18,18], R)+"</span>"),
    // the tube goes out twice and comes back brighter
    neon: pane("", bit("pm-neon-2", "pt-breathe", R, R) + bit("pm-neon-3", "pt-breathe late", R, R) + bit("pm-neon-1", "pt-out", [10,8,46,74], R)),
    // the bands flow sideways, the stars twinkle in turn
    aurora: pane("", ground0() + "<svg class=\"pt-flow\" viewBox=\"0 0 128 92\" style=\""+spot([0,0,128,92], R)+"\"><use href=\"#b-pm-aurora-1\"/></svg>" + star(44,17,10,8,"0s") + star(17,58,11,-10,"1.2s") + star(48,72,9,12,"2.4s")),
    // the claws come down again and light runs over the marks
    tiger: pane("", ground("tiger", R) + "<span class=\"pt-rake\" style=\""+spot([16,27,38,41], R)+"\">"+bit("pm-tiger-1", "", [16,27,38,41], [16,27,38,41])+"</span>" + slit("pm-tiger-2", "late", [16,27,38,41], R, 13)),
    // the bone jumps in the ground and throws up earth
    bone: pane("", ground("bone", R) + clod(20,66,"-26%","-170%",8,"") + clod(44,60,"40%","-210%",7,"") + bit("pm-bone-1", "pt-hop", [6,22,54,52], R)),
    // the stalks sway, the panda tilts its head
    bamboo: pane("", ground("bamboo", R) + bit("pm-bamboo-1", "pt-tilt", [12,34,42,42], R) + bit("pm-bamboo-2", "pt-sway", [0,-3,44,98], R) + bit("pm-bamboo-3", "pt-sway other", [18,-3,48,98], R)),
    // the ring rocks round the planet, then a moon goes round it
    nebula: pane("bare", ground("nebula", B) + bit("pm-nebula-1", "pt-ring", [2,24,64,42], B) + moon("back") + bit("pm-nebula-2", "", [15,26,38,38], B) + bit("pm-nebula-3", "pt-ring", [2,24,64,42], B) + moon("front") + bit("pm-nebula-4", "pt-wink", [38,11,18,18], B) + bit("pm-nebula-5", "pt-wink late", [8,57,18,18], B)),
    // gold light crosses the whole card, the stones on the crown twinkle
    goldfoil: "<i class=\"pt-beam wide\"></i>" + spark(33,22,8, CARD, "#fff", "animation-delay:.75s") + spark(13,31,6, CARD, "#FFE66B", "animation-delay:.45s") + spark(53,31,6, CARD, "#FFE66B", "animation-delay:1.05s"),

    /* events: one small movement each */
    framecut: pane("", bit("pm-framecut-1", "pt-tap", [30,5,31,28], R, "transform-origin:60% 45%") + bit("pm-framecut-3", "pt-tap", [32,60,29,27], R, "transform-origin:52% 50%;animation-delay:.7s") + bit("pm-framecut-2", "pt-tap", [5,29,56,33], R, "animation-delay:.35s")),
    crystal: pane("", bit("pm-crystal-1", "pt-flash", [22,22,26,26], R) + spark(50,17,8, R, "#fff")),
    sakura: pane("", "<svg class=\"pt-fall\" viewBox=\"-9 -9 18 18\" style=\""+spot([28,0,20,20], R)+"\"><use href=\"#b-pm-sakura-1\"/></svg>"),
    snowflake: pane("", ground("snowflake", R) + bit("pm-snowflake-1", "pt-turn", [8,16,50,50], R)),
    pawprint: pane("", ground("pawprint", R) + bit("pm-pawprint-1", "pt-wave", [18,38,40,62], R)),
    barcode: pane("", ground("barcode", R) + bit("pm-barcode-1", "pt-scan", [7,16,52,6], R))
  };
  function ground0(){ return "<svg viewBox=\""+R.join(" ")+"\" style=\""+spot(R, R)+"\"><rect width=\"66\" height=\"92\" fill=\"url(#b-holo)\"/></svg>"; }
  function star(x, y, r, a, wait){
    return "<span class=\"pt-star\" style=\""+spot([x-r*1.2,y-r*1.2,r*2.4,r*2.4], R)+";animation-delay:"+wait+"\"><svg viewBox=\"-12 -12 24 24\" style=\"inset:0;width:100%;height:100%;transform:rotate("+a+"deg)\"><use href=\"#b-pm-aurora-2\"/></svg></span>";
  }
  function clod(x, y, dx, dy, r, more){
    return "<svg class=\"pt-clod\" viewBox=\"-9 -9 18 18\" style=\""+spot([x-r,y-r,r*2,r*2], R)+";--x:"+dx+";--y:"+dy+(more ? ";"+more : "")+"\"><use href=\"#b-ph-clod\"/></svg>";
  }
  function moon(side){ return "<svg class=\"pt-moon "+side+"\" viewBox=\"0 0 12 12\" style=\""+spot([28,39,12,12], B)+"\"><circle cx=\"6\" cy=\"6\" r=\"4.6\" fill=\"#BFEFFF\" stroke=\"#1A1423\" stroke-width=\"2\"/><path d=\"M4 5L5.500 3.700\" stroke=\"#fff\" stroke-width=\"1.500\"/></svg>"; }

  /* ---------- the marks ---------- */
  // A loose sticker of size s at x, y that flies by dx, dy (in its own size) and turns by a.
  function fly(name, cls, x, y, s, dx, dy, a, wait){
    return "<svg class=\""+cls+"\" viewBox=\"0 0 24 24\" style=\""+spot([x-s/2,y-s/2,s,s], CARD)+";--x:"+Math.round(dx/s*100)+"%;--y:"+Math.round(dy/s*100)+"%;--r:"+a+"deg"+(wait ? ";animation-delay:"+wait+"s" : "")+"\"><use href=\"#b-s-"+name+"\"/></svg>";
  }
  function tear(x, y, h, wait){
    var w = h*40/128;
    return "<span class=\"ph-tear\" style=\""+spot([x-w/2,y-h/2,w,h], CARD)+";--d:"+wait+"s\"><span><svg viewBox=\"-8 -2 40 128\"><use href=\"#b-ph-tear\"/></svg></span></span>";
  }
  function rock(i, dx, dy, a){ return bit("ph-rock-"+i, "ph-rock", CARD, CARD, "--x:"+dx+"%;--y:"+dy+"%;--r:"+a+"deg"); }
  function band(cls){ return "<span class=\"ph-band "+cls+"\" style=\""+spot([-42,4,150,84], CARD)+"\"><span><svg viewBox=\"-34 -26 268 150\"><use href=\"#b-ph-band\"/></svg></span></span>"; }
  function twinkle(x, y, r, color, wait){ return "<svg class=\"ph-spark\" viewBox=\"-12 -12 24 24\" style=\""+spot([x-r*1.2,y-r*1.2,r*2.4,r*2.4], CARD)+";fill:"+color+";animation-delay:"+wait+"s\"><use href=\"#b-ph-spark\"/></svg>"; }

  var HIT = {
    onyx: { ms:1050, html: rock(1,-26,-16,-24) + rock(2,30,-14,20) + rock(3,26,16,-18) + rock(4,-28,18,22) + fly("gem","ph-out",33,46,26,0,-62,20,.12) + fly("gem","ph-out",33,46,19,52,-16,60,.14) + fly("gem","ph-out",33,46,18,-52,-22,-70,.13) + fly("gem","ph-out",33,46,17,-34,46,-40,.15) + fly("gem","ph-out",33,46,20,36,48,50,.15) },
    stained: { ms:950, html: bit("pt-stained","ph-pane",CARD,CARD) + fly("glass3","ph-out",30,38,30,-16,-14,60,.1) + fly("glass2","ph-out",38,56,28,14,20,-70,.1) + fly("glass1","ph-out",18,22,40,-40,-30,-130,.1) + fly("glass2","ph-out",46,18,36,26,-46,120,.1) + fly("glass4","ph-out",54,42,38,46,-10,100,.12) + fly("glass3","ph-out",48,72,38,36,36,-110,.1) + fly("glass4","ph-out",18,70,34,-28,44,140,.12) + fly("glass2","ph-out",12,46,30,-50,12,-90,.12) + fly("glass3","ph-out",28,20,24,-10,-66,80,.13) + fly("glass1","ph-out",34,74,26,2,56,-150,.14) },
    harlequin: { ms:1100, html: "<svg class=\"ph-ribbon\" viewBox=\"-6 -4 32 54\" style=\""+spot([-22,-6,30,50], CARD)+";--r:-26deg\"><use href=\"#b-ph-ribbon\"/></svg><svg class=\"ph-ribbon\" viewBox=\"-6 -4 32 54\" style=\""+spot([58,-6,30,50], CARD)+";--r:26deg\"><use href=\"#b-ph-ribbon\"/></svg>" +
        fly("dia1","ph-pop",33,60,24,-46,-66,-140) + fly("dia2","ph-pop",33,60,20,-22,-88,120,.03) + fly("dia3","ph-pop",33,60,24,24,-86,-100,.02) + fly("dia1","ph-pop",33,60,20,50,-60,160,.05) + fly("dia2","ph-pop",33,60,22,58,-26,90,.06) + fly("dia3","ph-pop",33,60,20,-58,-28,-110,.05) +
        bit("pm-harlequin-1","ph-mask",R,CARD) },
    neon: { ms:1000, html: "<span class=\"ph-bolt\" style=\""+spot([-10,-34,90,160], CARD)+"\">"+bit("ph-bolt-0","",[-10,-34,90,160],[-10,-34,90,160])+bit("ph-bolt-1","lit",[-10,-34,90,160],[-10,-34,90,160])+"</span>" + fly("tube2","ph-buzz",-10,20,26,0,0,-20,.1) + fly("tube1","ph-buzz",78,72,26,0,0,16,.16) + fly("tube3","ph-buzz",76,8,20,0,0,10,.22) },
    aurora: { ms:1150, html: band("over") + band("under") + fly("wstar","ph-glint",4,4,24,0,0,-12,.3) + fly("hstar","ph-glint",60,40,30,0,0,10,.42) + fly("wstar","ph-glint",14,82,20,0,0,14,.54) },
    tiger: { ms:1250, html: tear(12,40,118,0) + tear(36,46,146,.05) + tear(62,54,118,.1) },
    bone: { ms:1050, html: fly("bone","ph-toss",33,64,58,0,0,0) + "<svg class=\"ph-heap\" viewBox=\"-10 60 86 36\" style=\""+spot([-10,66,86,36], CARD)+"\"><use href=\"#b-ph-heap\"/></svg>" + dirt(20,-40,-46,15) + dirt(30,-20,-66,12) + dirt(40,24,-62,14) + dirt(48,44,-40,16) },
    bamboo: { ms:1200, html: "<span class=\"ph-peek\" style=\""+spot([12,34,42,42], CARD)+"\">"+bit("ph-panda","",[12,34,42,42],[12,34,42,42])+bit("pm-bamboo-1","",[12,34,42,42],[12,34,42,42])+"</span>" + fly("bleaf1","ph-leaf",26,40,34,-48,34,-60) + fly("bleaf2","ph-leaf",36,40,30,46,40,70,.04) + fly("bleaf1","ph-leaf",40,30,28,54,-14,110,.08) + fly("bleaf2","ph-leaf",24,30,26,-54,-18,-120,.06) + fly("bleaf1","ph-leaf",33,24,26,10,-44,150,.1) + fly("bleaf1","ph-leaf",36,56,30,10,62,-90,.02) },
    nebula: { ms:1100, html: "<svg class=\"ph-comet\" viewBox=\"-34 -70 180 104\" style=\""+spot([-40,-30,190,109.8], CARD)+"\"><use href=\"#b-ph-comet\"/></svg>" + twinkle(74,2,13,"#fff",.24) + twinkle(44,30,17,"#FFE66B",.32) + twinkle(20,60,14,"#7CF2FF",.4) + twinkle(-6,86,11,"#fff",.48) },
    goldfoil: { ms:1100, html: fly("gold1","ph-pop",33,50,20,-50,-58,-150) + fly("gold1","ph-pop",33,50,15,-26,-84,120,.03) + fly("gold1","ph-pop",33,50,17,28,-82,-110,.02) + fly("gold1","ph-pop",33,50,21,52,-54,160,.05) + fly("gold1","ph-pop",33,50,14,62,-22,90,.06) + fly("gold1","ph-pop",33,50,15,-62,-24,-110,.05) + "<span class=\"ph-crown\" style=\""+spot([7,14,52,50], CARD)+"\">"+bit("ph-crown","",[7,14,52,50],[7,14,52,50])+bit("pm-goldfoil-1","",[7,14,52,50],[7,14,52,50])+"</span>" + twinkle(-4,30,12,"#FFF3B8",.3) + twinkle(70,24,14,"#FFE66B",.4) + twinkle(36,90,12,"#fff",.5) }
  };
  function dirt(x, dx, dy, s){ return "<svg class=\"ph-pop\" viewBox=\"-9 -9 18 18\" style=\""+spot([x-s/2,78-s/2,s,s], CARD)+";--x:"+Math.round(dx/s*100)+"%;--y:"+Math.round(dy/s*100)+"%;--r:"+dx*4+"deg\"><use href=\"#b-ph-clod\"/></svg>"; }

  var RAIN = {
    onyx:["gem","chip"], stained:["glass1","glass2","glass3","glass4"], harlequin:["dia1","dia2","dia3"], neon:["tube1","tube2","tube3"], aurora:["wstar","hstar"],
    tiger:["claw"], bone:["bone"], bamboo:["bleaf1","bleaf2"], nebula:["star","planet"], goldfoil:["gold1","gold2"]
  };
  function of(map, id){ return Object.prototype.hasOwnProperty.call(map, id) ? map[id] : null; }
  return {
    // more patterns from art/pattern-fx-*.js: add("id", { live, hit, rain }), drawn with these tools
    tools:{ RIMMED:RIMMED, BARE:BARE, CARD:CARD, spot:spot, bit:bit, slit:slit, spark:spark, pane:pane, ground:ground, fly:fly, twinkle:twinkle },
    add:function(id, o){ if(o.live) LIVE[id] = o.live; if(o.hit) HIT[id] = o.hit; if(o.rain) RAIN[id] = o.rain; },
    live:function(id){ var h = of(LIVE, id); return h ? "<span class=\"pt-live pt-live-"+id+"\" aria-hidden=\"true\">"+h+"</span>" : ""; },
    hit:function(id){ return of(HIT, id); },
    rain:function(id){ return of(RAIN, id); }
  };
})();
