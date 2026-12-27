/* Motion of the card patterns in tools/art/patterns-a.mjs: live, hit and rain as in pattern-fx.js.
   Every place is x, y, width, height in the 66 x 92 drawing of a card. */
(function(){
  "use strict";
  var T = PatternFx.tools, R = T.RIMMED, C = T.CARD, bit = T.bit, spot = T.spot, fly = T.fly, twinkle = T.twinkle;
  function pane(id, html){ return T.pane("", T.ground(id, R)+html); }
  // a still part of the drawing that lies over a moving one
  function over(name){ return bit(name, "", R, R); }
  function wait(s){ return "animation-delay:"+s+"s"; }
  // a piece of a mark: drawn in the box b, moved by the class cls
  function part(name, cls, b, more){ return bit("ph-"+name, cls, b, C, more); }
  function clod(x, dx, dy, s, d){ return "<svg class=\"ph-pop\" viewBox=\"-9 -9 18 18\" style=\""+spot([x-s/2,76-s/2,s,s], C)+";--x:"+Math.round(dx/s*100)+"%;--y:"+Math.round(dy/s*100)+"%;--r:"+dx*4+"deg;"+wait(d)+"\"><use href=\"#b-ph-clod\"/></svg>"; }

  // the diver kicks, the water leaps up and a ring runs out
  PatternFx.add("hippo", {
    live: pane("hippo", bit("pm-hippo-1","pa-kick",[4,8,58,62],R) + over("pm-hippo-2") + bit("pm-hippo-5","pa-ring",[1,58,64,24],R) + bit("pm-hippo-3","pa-gush",[2,44,62,38],R)),
    hit: { ms:1150, html: fly("hippo-drop","ph-pop",33,60,22,-58,-58,-60,.06) + fly("hippo-drop","ph-pop",33,60,17,-28,-92,-24,.04) + fly("hippo-drop","ph-pop",33,60,19,30,-88,24,.05) + fly("hippo-drop","ph-pop",33,60,23,60,-54,60,.07) +
      part("hippo-1","pa-dunk",[0,4,66,66]) + part("hippo-2","pa-crown",[2,42,62,40]) },
    rain: ["hippo-drop","hippo-peel"]
  });
  // the bulbs go on one after another, the last one brightest
  PatternFx.add("bear", {
    live: T.pane("", bit("pm-bear-1","pa-lit",[2,8,31,38],R,wait(.2)) + bit("pm-bear-2","pa-lit",[34,14,31,38],R,wait(.55)) + bit("pm-bear-3","pa-lit big",[12,20,42,46],R,wait(.95))),
    hit: { ms:1150, html: "<span class=\"pa-lamp\" style=\""+spot([-16,-32,98,112],C)+"\">"+bit("ph-bear-1","",[-16,-32,98,112],[-16,-32,98,112])+bit("ph-bear-2","pa-lampon",[-16,-32,98,112],[-16,-32,98,112])+"</span>" + twinkle(-14,8,15,"#fff",.42) + twinkle(82,-2,18,"#fff",.5) + twinkle(74,64,13,"#FFE66B",.58) + twinkle(-6,70,12,"#FFE66B",.64) },
    rain: ["bear-bulb","bear-star"]
  });
  // the ears come up with a face under them, the carrots hop
  PatternFx.add("rabbit", {
    live: pane("rabbit", bit("pm-rabbit-1","pa-peek",[4,6,32,62],R) + over("pm-rabbit-2") + bit("pm-rabbit-3","pa-hop",[-3,38,72,48],R) + over("pm-rabbit-4") + bit("pm-rabbit-5","pa-pull",[16,22,38,68],R) + over("pm-rabbit-6")),
    hit: { ms:1200, html: part("rabbit-2","pa-hole",[-10,64,86,34]) + "<span class=\"pa-cave\" style=\""+spot([-24,-80,114,166],C)+"\">"+"<svg class=\"pa-yank\" viewBox=\"-22 -32 44 72\" style=\""+spot([-3,-42,72,118],[-24,-80,114,166])+"\"><use href=\"#b-ph-rabbit-1\"/></svg></span>" + part("rabbit-3","pa-hole",[-10,64,86,34]) + clod(18,-50,-50,16,.24) + clod(28,-22,-72,12,.22) + clod(40,26,-70,14,.23) + clod(50,54,-44,17,.25) },
    rain: ["rabbit-carrot","rabbit-ears"]
  });
  // the suckers close and open again, one after another
  PatternFx.add("octopus", {
    live: T.pane("", bit("pm-octopus-1","pa-suck",[9,72.5,19.5,19.500],R) + bit("pm-octopus-2","pa-suck",[29.5,65,17.5,17.500],R,wait(.18)) + bit("pm-octopus-3","pa-suck",[42,55.5,14,14],R,wait(.36))),
    hit: { ms:1250, html: fly("octopus-cup","pa-stick",46,96,27,0,0,0,.42) + fly("octopus-cup","pa-stick",24,72,24,0,0,20,.47) + fly("octopus-cup","pa-stick",16,42,21,0,0,40,.52) + fly("octopus-cup","pa-stick",30,14,18,0,0,60,.57) + fly("octopus-cup","pa-stick",54,4,15,0,0,80,.62) + part("octopus-2","pa-hole",[4,86,80,28]) + "<span class=\"pa-cave\" style=\""+spot([-40,-50,160,152],C)+"\">"+bit("ph-octopus-1","pa-slap",[0,-18,86,150],[-40,-50,160,152])+"</span>" + part("octopus-3","pa-hole",[4,86,80,28]) },
    rain: ["octopus-ink","octopus-tip"]
  });
})();
