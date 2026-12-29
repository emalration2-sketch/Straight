/* Motion, capture marks and falling stickers of the card patterns of bundle c (tools/art/patterns-c.mjs).
   Written by hand; the tools and the form are those of art/pattern-fx.js. A mark is over within .7s. */
(function(){
  "use strict";
  var T = PatternFx.tools, R = T.RIMMED, C = T.CARD, bit = T.bit, pane = T.pane, ground = T.ground, fly = T.fly, spark = T.spark, twinkle = T.twinkle, spot = T.spot;
  function wait(s){ return "animation-delay:"+s+"s"; }
  // A drawing of a mark, lying in its own box b on and around the card.
  function mark(name, cls, b, more){ return bit(name, cls, b, C, more); }
  // The part v of a drawing, laid in the box b.
  function put(name, cls, v, b, more){ return "<svg class=\""+cls+"\" viewBox=\""+v.join(" ")+"\" style=\""+spot(b, C)+(more ? ";"+more : "")+"\"><use href=\"#b-"+name+"\"/></svg>"; }
  // Something that comes up out of the ground: only what is above the lower edge of the box b shows.
  function rise(name, cls, b){ return "<span class=\"pc-pit\" style=\""+spot(b, C)+"\">"+bit(name, cls, b, b)+"</span>"; }

  // the flower sways and nods, the ladybird walks out on the right and comes in again from the left
  PatternFx.add("meadow", {
    live: pane("", ground("meadow", R) + "<span class=\"pc-sway\">"+bit("pm-meadow-1","",R,R) + bit("pm-meadow-2","pc-nod",R,R)+"</span>" + bit("pm-meadow-3","",R,R) +
      "<svg class=\"pc-crawl\" viewBox=\"-10 -9 23 17\" style=\""+spot([36,58.5,23,17], R)+"\"><use href=\"#b-pm-meadow-4\"/></svg>"),
    hit: { ms:690, html: fly("meadow2","pc-out",33,46,26,-46,-34,-70) + fly("meadow2","pc-out",33,46,24,48,-28,60) + fly("meadow1","pc-out",33,46,26,-40,40,-60) + fly("meadow1","pc-out",33,46,28,42,42,80) + fly("meadow1","pc-out",33,46,22,4,-62,40) + mark("ph-meadow","pc-open",[-9,4,84,84]) },
    rain: ["meadow1","meadow1","meadow2"]
  });

  // the tail flops twice, dust puffs up where the owner has gone
  PatternFx.add("tailcut", {
    live: pane("", ground("tailcut", R) + bit("pm-tailcut-2","pc-dust",[36,9,22,17],R) + bit("pm-tailcut-1","pc-flop",R,R) + bit("pm-tailcut-3","pc-dust late",[42,70,18,14],R)),
    hit: { ms:690, html: puffs(74) + mark("ph-tailcut","pc-spring",[2,20,60,66]) + fly("tailcut2","pc-out",33,40,17,-40,-34,-50) + fly("tailcut2","pc-out",33,40,20,42,-38,40) },
    rain: ["tailcut1","tailcut2","tailcut1"]
  });
  function puffs(y){ return [[-1,14,34],[1,52,32],[-1,24,22],[1,42,24]].map(function(q, i){ return put("ph-tailcut-2","pc-puff",[-13,-10,26,20],[q[1]-q[2]/2,y-q[2]*.2,q[2],q[2]*.77],"--a:"+q[0]*(i<2 ? 70 : 40)+"%"); }).join(""); }

  // the clouds swell one after the other
  PatternFx.add("fumes", {
    live: pane("", ground("fumes", R) + bit("pm-fumes-3","pc-swell last",[39,61,22,20],R) + bit("pm-fumes-2","pc-swell late",[4,16,26,22],R) + bit("pm-fumes-1","pc-swell",[8,24,48,52],R)),
    hit: { ms:690, html: fly("fumes1","pc-out",33,46,32,-46,-32,-30) + fly("fumes1","pc-out",33,46,28,46,-36,30) + fly("fumes1","pc-out",33,46,26,-40,40,20) + fly("fumes1","pc-out",33,46,32,44,38,-20) + mark("ph-fumes","pc-boom",[-14,10,94,72]) + fly("fumes2","pc-out",36,30,30,10,-48,150) },
    rain: ["fumes1","fumes1","fumes2"]
  });

  // the white dots hop, then the pink ones, then the snout sniffs
  PatternFx.add("polka", {
    live: pane("", ground("polka", R) + bit("pm-polka-1","pc-hop",R,R) + bit("pm-polka-2","pc-hop late",R,R) + bit("pm-polka-3","pc-sniff",[11,27,44,38],R)),
    hit: { ms:690, html: mark("ph-polka-2","pc-ring",[-14,-1,94,94]) + fly("polka3","pc-late",33,46,20,-38,-34,0) + fly("polka2","pc-late",33,46,24,40,-32,40) + fly("polka2","pc-late",33,46,20,-42,30,-40) + fly("polka3","pc-late",33,46,24,38,36,0) + mark("ph-polka","pc-blow",[7,23,52,46]) },
    rain: ["polka1","polka2","polka3"]
  });

  // the two banks of fog pass each other, the lantern burns brighter behind them
  PatternFx.add("fog", {
    live: pane("", ground("fog", R) + bit("ph-fog-0","pc-glow",R,R) + bit("pm-fog-1","pc-drift",R,R) + bit("pm-fog-4","",R,R) + bit("pm-fog-5","",R,R) + bit("pm-fog-2","pc-drift near",R,R)),
    hit: { ms:690, html: put("ph-fog-3","pc-peep",[10,35,46,50],[1,11,64,69.6]) + mark("ph-fog-1","pc-part",[-20,16,72,60],"--a:-1") + mark("ph-fog-2","pc-part",[14,16,72,60],"--a:1") + fly("fog2","pc-out",33,40,20,-16,-56,-60) + fly("fog2","pc-out",33,40,18,22,-52,70) },
    rain: ["fog1","fog1","fog2"]
  });

  // the one above ducks, the one below pops up, then they change back
  PatternFx.add("burrow", {
    live: pane("", ground("burrow", R) + bit("pm-burrow-1","pc-duck",R,R) + bit("pm-burrow-2","pc-pop",R,R) + bit("pm-burrow-3","",R,R)),
    hit: { ms:690, html: mark("ph-burrow-1","pc-hole",[-18,56,102,48]) + rise("ph-burrow-3","pc-up",[3,8,60,78]) + mark("ph-burrow-2","pc-hole",[-18,56,102,48]) + fly("burrow1","pc-out",33,74,22,-46,-44,-120) + fly("burrow1","pc-out",33,74,18,-26,-74,140) + fly("burrow1","pc-out",33,74,20,30,-72,-140) + fly("burrow1","pc-out",33,74,24,48,-40,120) + fly("burrow2","pc-out",33,74,22,60,-12,60) + fly("burrow2","pc-out",33,74,22,-60,-10,-60) },
    rain: ["burrow1","burrow2"]
  });

  // the mane rolls in two waves, the star turns
  PatternFx.add("rainbow", {
    live: pane("", ground("rainbow", R) + bit("pm-rainbow-1","pc-wave",R,R) + bit("pm-rainbow-2","pc-wave late",R,R) + bit("pm-rainbow-4","",R,R) + bit("pm-rainbow-3","pc-star",[38,6.5,16,16],R)),
    hit: { ms:690, html: mark("ph-rainbow","pc-swish",[-56,20,178,176]) + fly("rainbow1","pc-out",40,30,24,34,-34,70,.04) + fly("rainbow1","pc-out",30,26,20,-20,-40,-60,.02) + twinkle(76,44,13,"#fff",.16) + twinkle(-8,56,11,"#FFE66B",.08) },
    rain: ["rainbow1","rainbow1","rainbow2"]
  });

  // the shoots go down and shoot up again, the big one first
  PatternFx.add("shoots", {
    live: pane("", ground("shoots", R) + bit("pm-shoots-2","pc-sprout late",R,R) + bit("pm-shoots-3","pc-sprout last",R,R) + bit("pm-shoots-1","pc-sprout",R,R) + bit("pm-shoots-4","",R,R)),
    hit: { ms:690, html: rise("ph-shoots-1","pc-up",[-4,-26,74,116]) + mark("ph-shoots-2","pc-hole",[-24,68,114,42]) + fly("shoots2","pc-out",33,70,26,-46,-46,-80) + fly("shoots2","pc-out",33,70,26,48,-42,70) + fly("burrow1","pc-out",33,78,16,-54,-20,-120) + fly("burrow1","pc-out",33,78,16,54,-22,120) },
    rain: ["shoots1","shoots2","shoots1"]
  });
})();
