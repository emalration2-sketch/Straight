/* Motion, capture marks and falling stickers of the card patterns of bundle b (tools/art/patterns-b.mjs).
   Written by hand; the tools and the form are those of art/pattern-fx.js. */
(function(){
  "use strict";
  var T = PatternFx.tools, R = T.RIMMED, C = T.CARD, bit = T.bit, pane = T.pane, ground = T.ground, fly = T.fly, spark = T.spark, twinkle = T.twinkle, spot = T.spot;
  function wait(s){ return "animation-delay:"+s+"s"; }
  // A drawing of a mark, lying in its own box b on and around the card.
  function mark(name, cls, b, more){ return bit(name, cls, b, C, more); }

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
      mark("ph-chameleon-1","pb-gulp",[-26,38,74,68]) + fly("chameleon2","ph-pop",20,60,18,-30,-52,-30,.55) + fly("chameleon3","ph-pop",20,60,22,6,-66,20,.52) + fly("chameleon2","ph-pop",20,60,16,44,-40,50,.56) },
    rain: ["chameleon1","chameleon2","chameleon3"]
  });

  // the big bean rolls out on the right and comes in again from the left
  PatternFx.add("alpaca", {
    live: pane("", ground("alpaca", R) + "<span class=\"pb-roll\" style=\""+spot([12,20,42,42], R)+"\">"+bit("pm-alpaca-1","pb-spin",[12,20,42,42],[12,20,42,42])+"</span>" + bit("pm-alpaca-2","pb-froth",R,R)),
    hit: { ms:1150, html: mark("ph-alpaca","pb-stamp",[-22,-2,114,96]) + fly("alpaca1","ph-pop",33,46,26,-44,-50,-200,.1) + fly("alpaca1","ph-pop",33,46,22,6,-74,160,.12) + fly("alpaca1","ph-pop",33,46,28,46,-46,220,.1) + fly("alpaca1","ph-pop",33,46,20,56,-6,140,.14) + fly("alpaca1","ph-pop",33,46,20,-56,-6,-150,.14) },
    rain: ["alpaca1","alpaca1","alpaca2"]
  });
})();
