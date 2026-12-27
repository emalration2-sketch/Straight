/* Motion, capture marks and falling stickers of the card patterns of bundle b (tools/art/patterns-b.mjs).
   Written by hand; the tools and the form are those of art/pattern-fx.js. */
(function(){
  "use strict";
  var T = PatternFx.tools, R = T.RIMMED, C = T.CARD, bit = T.bit, pane = T.pane, ground = T.ground, fly = T.fly, spark = T.spark, twinkle = T.twinkle, spot = T.spot;
  function wait(s){ return "animation-delay:"+s+"s"; }
  // A drawing of a mark, lying in its own box b on and around the card.
  function mark(name, cls, b, more){ return bit(name, cls, b, C, more); }

  // The part v of a drawing, laid in the box b.
  function put(name, cls, v, b){ return "<svg class=\""+cls+"\" viewBox=\""+v.join(" ")+"\" style=\""+spot(b, C)+"\"><use href=\"#b-"+name+"\"/></svg>"; }

  // the beat: the heart jumps twice, the rings behind it follow
  PatternFx.add("deer", {
    live: pane("", ground("deer", R) + bit("pm-deer-3","pb-beat",R,R,wait(.24)) + bit("pm-deer-2","pb-beat",R,R,wait(.12)) + bit("pm-deer-1","pb-beat big",R,R)),
    hit: { ms:1200, html: mark("ph-deer","pb-swell",[-6,16,78,74]) + mark("ph-deer-l","pb-half",[-6,16,78,74],"--x:-46%;--r:-34deg") + mark("ph-deer-r","pb-half",[-6,16,78,74],"--x:46%;--r:34deg") +
      fly("deer1","ph-out",33,48,30,-6,-66,-16,.35) + fly("deer2","ph-out",33,48,24,-48,-44,-40,.35) + fly("deer1","ph-out",33,48,26,50,-42,36,.35) + fly("deer2","ph-out",33,48,28,34,48,30,.35) + fly("deer1","ph-out",33,48,20,-38,46,-30,.35) },
    rain: ["deer1","deer2"]
  });

  // the jaws close twice, the teeth fit into each other
  PatternFx.add("croc", {
    live: pane("", ground("croc", R) + bit("pm-croc-2","pb-jaw low",R,R) + bit("pm-croc-1","pb-jaw",R,R)),
    hit: { ms:1100, html: mark("ph-croc-2","pb-bite low",[-20,50,106,60]) + mark("ph-croc-1","pb-bite",[-20,-4,106,64]) },
    rain: ["croc1","croc1","croc2"]
  });

  // another skin is drawn over the first one, stays and leaves on the other side; the eye looks round
  PatternFx.add("chameleon", {
    live: pane("", ground("chameleon", R) + T.slit("pm-chameleon-1","pb-wipe",R,R,92) + bit("pm-chameleon-3","",[20,27,26,26],R) + bit("pm-chameleon-2","pb-look",[20,27,26,26],R)),
    hit: { ms:1100, html: "<span class=\"pb-lick\" style=\""+spot([30,70,100,30], C)+"\"><span>"+bit("ph-chameleon-2","",[0,0,100,28],[0,0,100,28])+"</span><svg class=\"pb-prey\" viewBox=\"0 0 24 24\" style=\""+spot([78,0,28,28],[0,0,100,30])+"\"><use href=\"#b-s-chameleon1\"/></svg></span>" +
      mark("ph-chameleon-1","pb-gulp",[-26,38,74,68]) + fly("chameleon2","pb-burst",20,60,18,-30,-52,-30,.5) + fly("chameleon3","pb-burst",20,60,22,6,-66,20,.48) + fly("chameleon2","pb-burst",20,60,16,44,-40,50,.53) },
    rain: ["chameleon1","chameleon2","chameleon3"]
  });

  // the big bean rolls out on the right and comes in again from the left
  PatternFx.add("alpaca", {
    live: pane("", ground("alpaca", R) + "<span class=\"pb-roll\" style=\""+spot([12,20,42,42], R)+"\">"+bit("pm-alpaca-1","pb-spin",[12,20,42,42],[12,20,42,42])+"</span>" + bit("pm-alpaca-2","pb-froth",R,R)),
    hit: { ms:1180, html: mark("ph-alpaca","pb-stamp",[-22,-2,114,96]) + fly("alpaca1","ph-pop",33,46,26,-44,-50,-200,.1) + fly("alpaca1","ph-pop",33,46,22,6,-74,160,.12) + fly("alpaca1","ph-pop",33,46,28,46,-46,220,.1) + fly("alpaca1","ph-pop",33,46,20,56,-6,140,.14) + fly("alpaca1","ph-pop",33,46,20,-56,-6,-150,.14) },
    rain: ["alpaca1","alpaca1","alpaca2"]
  });

  // the notes jump one after the other
  PatternFx.add("parrot", {
    live: pane("", ground("parrot", R) + bit("pm-parrot-1","pb-note",[3,4,52,58],R) + bit("pm-parrot-2","pb-note late",[24,46,36,42],R)),
    hit: { ms:1180, html: fly("parrot2","ph-pop",33,50,34,-54,-44,-40,.08) + fly("parrot3","ph-pop",33,50,30,-24,-84,30,.1) + fly("parrot2","ph-pop",33,50,28,28,-86,-30,.12) + fly("parrot3","ph-pop",33,50,34,58,-44,40,.08) + fly("parrot3","ph-pop",33,50,26,-62,-2,-50,.14) + fly("parrot2","ph-pop",33,50,26,64,-2,50,.14) + fly("parrot1","pb-sing",33,46,62,0,0,0) },
    rain: ["parrot1","parrot2","parrot3"]
  });

  // the yolk wobbles like jelly, the white a little behind it
  PatternFx.add("rooster", {
    live: pane("", ground("rooster", R) + bit("pm-rooster-1","pb-jelly soft",R,R) + bit("pm-rooster-2","pb-jelly",[17,20,34,46],R)),
    hit: { ms:1150, html: mark("ph-rooster-3","pb-splat",C) + mark("ph-rooster-2","pb-shell",[0,-2,66,78],"--x:56%;--y:44%;--r:52deg") + mark("ph-rooster-1","pb-shell",[0,-2,66,78],"--x:-50%;--y:-48%;--r:-56deg") },
    rain: ["rooster1","rooster2"]
  });

  // two threads of honey run down the pot and pull themselves up again
  PatternFx.add("bee", {
    live: pane("", ground("bee", R) + bit("pm-bee-1","pb-drip",R,R) + bit("pm-bee-2","pb-drip late",R,R) + bit("pm-bee-3","",R,R)),
    hit: { ms:1200, html: strand(-11) + strand(15) + strand(41) + put("ph-bee-1","pb-lie",[-24,-10,114,36],[-24,70,114,36]) + put("ph-bee-1","pb-pull",[-24,-10,114,36],[-24,-22,114,36]) + fly("bee1","pb-burst",33,40,20,-46,-20,-30,.62) + fly("bee1","pb-burst",33,40,24,46,-26,30,.6) + fly("bee1","pb-burst",33,40,18,8,-50,10,.64) },
    rain: ["bee1","bee1","bee2"]
  });
  function strand(x){ return "<svg class=\"pb-strand\" viewBox=\"0 5 36 90\" preserveAspectRatio=\"none\" style=\""+spot([x,-3,36,84], C)+"\"><use href=\"#b-ph-bee-2\"/></svg>"; }

  // the present swings on its thread, dew flashes in the web
  PatternFx.add("spider", {
    live: pane("", ground("spider", R) + bit("pm-spider-1","pb-swing",[9,30,32,54],R) + spark(57,55,9,R,"#8CF0FF",wait(.4)) + spark(24,13,8,R,"#fff",wait(1))),
    hit: { ms:1100, html: mark("ph-spider","pb-web",[-40,-27,146,146]) + put("ph-spider-2","pb-caught",[-17,-22,34,42],[9,17,48,59]) },
    rain: ["spider1","spider2"]
  });

  // the slice tips to one side and the other, the butter slides after it
  PatternFx.add("toast", {
    live: pane("", ground("toast", R) + "<span class=\"pb-tip\">"+bit("pm-toast-1","",R,R) + bit("pm-toast-2","pb-butter",R,R)+"</span>"),
    hit: { ms:1150, html: fly("toast1","pb-pop",16,52,44,-30,-74,-28) + fly("toast1","pb-pop",50,52,44,30,-82,30,.05) + mark("ph-toast","pb-toaster",[-12,42,90,68]) },
    rain: ["toast1","toast1","toast2"]
  });

  // the fan closes and opens, then the big eye flashes
  PatternFx.add("peacock", {
    live: pane("", ground("peacock", R) + bit("pm-peacock-1","pb-fan left",R,R) + bit("pm-peacock-2","pb-fan",R,R) + bit("pm-peacock-3","",R,R) + spark(41,23,11,R,"#fff",wait(1.3))),
    hit: { ms:1250, html: [-66,66,-33,33,0].map(function(a){ return put("ph-peacock","pb-ray",[11,3,44,102],[4,-38,58,134.5]).replace("style=\"","style=\"--r:"+a+"deg;"); }).join("") +
      [["peacock1",-52,-44,-80],["peacock2",50,-46,70],["peacock3",-60,6,-50],["peacock1",62,2,120],["peacock2",-30,-84,-130],["peacock1",28,-88,60]].map(function(q, i){ return fly(q[0],"pb-late ph-leaf",33,44,24+i%3*3,q[1],q[2],q[3],.14+i*.02); }).join("") },
    rain: ["peacock1","peacock2","peacock3"]
  });

  // the dunes run by under the camel
  PatternFx.add("camel", {
    live: pane("", ground("camel", R) + bit("pm-camel-1","pb-walk",R,R) + bit("pm-camel-2","pb-sand",R,R) + bit("pm-camel-3","pb-sand near",R,R)),
    hit: { ms:1250, html: put("ph-camel-2","pb-dust",[-26,-14,52,26],[-20,74,60,30]) + put("ph-camel-2","pb-dust other",[-26,-14,52,26],[24,70,60,30]) + mark("ph-camel","pb-whirl",[-20,-30,108,104]) + fly("camel1","ph-leaf",33,40,34,-50,-30,-80,.06) + fly("camel2","ph-leaf",33,40,30,50,-44,70,.1) + fly("camel1","ph-leaf",33,60,30,54,18,140,.04) + fly("camel2","ph-leaf",33,60,26,-52,26,-120,.08) },
    rain: ["camel1","camel2"]
  });

  // the moon goes down behind the tray and comes up again, the cakes jump for joy
  PatternFx.add("songpyeon", {
    live: pane("", ground("songpyeon", R) + bit("pm-songpyeon-1","pb-moon",R,R) + bit("pm-songpyeon-2","",R,R) + bit("pm-songpyeon-3","pb-cake",[3.5,53.5,30,22],R) + bit("pm-songpyeon-4","pb-cake late",[32.5,53.5,30,22],R)),
    hit: { ms:1200, html: put("ph-songpyeon","pb-moonup",[0,0,66,66],[-18,-14,102,102]) + fly("songpyeon1","ph-pop",33,66,36,-46,-42,-50,.12) + fly("songpyeon2","ph-pop",33,66,36,46,-46,50,.14) + fly("songpyeon3","ph-pop",33,66,36,0,-66,-20,.1) + fly("songpyeon2","ph-pop",33,66,26,-58,-4,-90,.16) + fly("songpyeon1","ph-pop",33,66,26,60,-6,90,.16) },
    rain: ["songpyeon1","songpyeon2","songpyeon3"]
  });

  // the stocking swings on the line, the presents peep out
  PatternFx.add("sock", {
    live: pane("", ground("sock", R) + "<span class=\"pb-dangle\">"+bit("pm-sock-2","pb-peep",R,R) + bit("pm-sock-3","pb-peep late",R,R) + bit("pm-sock-1","",R,R)+"</span>"),
    hit: { ms:1200, html: fly("sock2","pb-burst2",28,20,32,-34,-62,-40,.2) + fly("sock3","pb-burst2",38,20,30,30,-70,40,.24) + fly("sock2","pb-burst2",38,20,24,56,-34,80,.3) + fly("sock3","pb-burst2",24,20,24,-56,-30,-70,.28) + mark("ph-sock","pb-shake",[6,18,60,72]) },
    rain: ["sock1","sock2","sock3"]
  });
})();
