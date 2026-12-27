/* Motion of the achievement patterns, and the capture marks and falling stickers of the achievement and event
   patterns (tools/art/patterns.mjs). Written by hand; the tools and the form are those of art/pattern-fx.js.
   One step calmer than the shop: one or two things move. */
(function(){
  "use strict";
  var T = PatternFx.tools, B = T.BARE, C = T.CARD, bit = T.bit, pane = T.pane, ground = T.ground, fly = T.fly, twinkle = T.twinkle, spot = T.spot;
  function wait(s){ return "animation-delay:"+s+"s"; }
  // The part v of a drawing, laid in the box b on and around the card.
  function put(name, cls, v, b, more){ return "<svg class=\""+cls+"\" viewBox=\""+v.join(" ")+"\" style=\""+spot(b, C)+(more ? ";"+more : "")+"\"><use href=\"#b-"+name+"\"/></svg>"; }
  // The same for several drawings that move as one.
  function group(names, cls, v, b){ return "<span class=\""+cls+"\" style=\""+spot(b, C)+"\">"+names.map(function(n){ return bit(n,"",v,v); }).join("")+"</span>"; }

  // the plane flies off and comes in again along its trail; the mark: it loops the loop
  PatternFx.add("diagonal", {
    live: pane("bare", ground("diagonal", B) + bit("pm-diagonal-2","po-trail",B,B) + bit("pm-diagonal-1","po-plane",[8,14,50,50],B)),
    hit: { ms:1220, html: [[-2,69,-20,.12],[22,61,-5,.2],[45.6,57,-22,.27],[59,43.6,-67,.32],[59,24.4,-112,.37],[45.6,11,-157,.42],[26.4,11,-202,.47],[13,24.4,-247,.52],[13,43.6,-292,.57],[26.4,57,-337,.62],[58,54,-24,.7],[84,37,-38,.78]].map(function(q){
        return put("ph-diagonal","po-dash",[-8,-5,16,10],[q[0]-8,q[1]-5,16,10],"--r:"+q[2]+"deg;"+wait(q[3])); }).join("") + fly("diagonal1","po-loop",33,46,56,0,0,0) },
    rain: ["diagonal1","diagonal2"]
  });

  // the duck rocks and sends out rings; the mark: it plops into its puddle
  PatternFx.add("ripple", {
    live: pane("bare", ground("ripple", B) + bit("pm-ripple-2","po-ring",[-3,30,72,56],B) + bit("pm-ripple-2","po-ring",[-3,30,72,56],B,wait(.8)) + bit("pm-ripple-1","po-bob",[4,24,54,50],B)),
    hit: { ms:1200, html: put("ph-ripple-2","po-puddle",[-60,-27,120,54],[-27,50,120,54]) + put("pm-ripple-2","po-spread",[-3,30,72,56],[-3,49,72,56]) + group(["ph-ripple-1","pm-ripple-1"],"po-plop",[0,20,62,60],[-8,8,82,79.4]) },
    rain: ["ripple1","ripple1","ripple2"]
  });

  // the lips smack, the fins flap; the mark: one big kiss that blows bubbles
  PatternFx.add("scale", {
    live: pane("bare", ground("scale", B) + bit("pm-scale-2","po-fin",[-4,46,22,22],B) + bit("pm-scale-3","po-fin right",[48,46,22,22],B) + bit("pm-scale-1","po-lips",[20,22,26,18],B)),
    hit: { ms:1200, html: fly("scale3","po-bubble",33,56,26,-34,-58,0,.42) + fly("scale3","po-bubble",33,56,18,4,-80,0,.5) + fly("scale3","po-bubble",33,56,32,34,-56,0,.46) + fly("scale3","po-bubble",33,56,15,54,-26,0,.52) + put("ph-scale","po-kiss",[-14,26,94,66],[-14,16,94,66]) },
    rain: ["scale1","scale2","scale3"]
  });

  // honey sinks and pulls itself up, light goes down the comb; the mark: seven cells click together, the bee looks out
  PatternFx.add("honeycomb", {
    live: pane("bare", ground("honeycomb", B) + bit("pm-honeycomb-2","po-cells",B,B) + bit("pm-honeycomb-3","po-cells",B,B,wait(.35)) + bit("pm-honeycomb-4","po-cells",B,B,wait(.7)) + bit("pm-honeycomb-1","po-sink",[36,0,17,32],B)),
    hit: { ms:1240, html: [[33,0],[16.5,28.6],[-16.5,28.6],[-33,0],[-16.5,-28.6],[16.5,-28.6]].map(function(q, i){ return fly("honeycomb1","po-snap",33+q[0],46+q[1],30,q[0]*1.3,q[1]*1.3,i%2 ? 90 : -90,i*.045); }).join("") + fly("honeycomb2","po-snap",33,46,30,0,0,0,.28) + fly("honeycomb3","po-buzz",33,46,40,0,0,0,.44) },
    rain: ["honeycomb1","honeycomb2","honeycomb3"]
  });

  // the moon nods in its sleep, the pompom swings; the mark: it drops into a bed of cloud
  PatternFx.add("cosmic", {
    live: pane("bare", ground("cosmic", B) + "<span class=\"po-doze\">"+bit("pm-cosmic-1","",B,B)+bit("pm-cosmic-2","po-pom",[42,10,22,24],B)+"</span>" + bit("pm-cosmic-3","pt-wink",[45,35,18,18],B) + bit("pm-cosmic-4","",B,B)),
    hit: { ms:1220, html: fly("star","po-toss",33,60,24,-46,-66,-120,.24) + fly("star","po-toss",33,60,18,-14,-92,90,.27) + fly("star","po-toss",33,60,26,50,-62,130,.25) + group(["ph-cosmic-3","ph-cosmic-2","pm-cosmic-1","pm-cosmic-2"],"po-drop",[-4,2,72,82],[-10,-12,86,98]) + put("ph-cosmic-1","po-bed",[-32,46,126,58],[-30,48,126,58]) },
    rain: ["cosmic1","cosmic2"]
  });

  // the cube breaks up into its two colours, then hangs in the light; the mark: it is beamed onto the table in slices
  PatternFx.add("hologram", {
    live: pane("bare", ground("hologram", B) + bit("pm-hologram-4","po-light",B,B) + bit("pm-hologram-5","",B,B) + "<span class=\"po-hover\">"+bit("pm-hologram-2","po-split",[6,12,54,54],B)+bit("pm-hologram-3","po-split blue",[6,12,54,54],B)+bit("pm-hologram-1","po-jump",[6,12,54,54],B)+"</span>"),
    hit: { ms:1150, html: put("ph-hologram-1","po-beam",[-16,10,98,80],[-16,6,98,80]) + put("pm-hologram-2","po-ghost",[8,13,50,50],[-14.5,-19.5,95,95]) + put("pm-hologram-3","po-ghost blue",[8,13,50,50],[-14.5,-19.5,95,95]) +
      [18,-26,22,-16].map(function(x, i){ return "<svg class=\"po-slice\" viewBox=\"8 "+(13+12.5*i)+" 50 12.8\" style=\""+spot([-14.5,-19.5+23.75*i,95,24.32], C)+";--x:"+x+"%\"><use href=\"#b-ph-hologram-2\"/><use href=\"#b-pm-hologram-1\"/></svg>"; }).join("") + group(["ph-hologram-3","pm-hologram-5"],"po-disc",[2,66,62,26],[-9,66,84,35.2]) },
    rain: ["hologram1","hologram2"]
  });

  // the rocket goes up and becomes the heart, a new one stands behind the roofs; the mark: a rocket and three rings
  PatternFx.add("fireworks", {
    live: pane("bare", ground("fireworks", B) + bit("pm-fireworks-1","po-open late",[2,6,36,36],B) + bit("pm-fireworks-2","po-open",[30,23,36,36],B) + bit("pm-fireworks-3","po-rocket",[22,46,28,38],B) + bit("pm-fireworks-4","",B,B)),
    hit: { ms:1220, html: put("ph-fireworks-1","po-blow",[-62,-62,124,124],[-29,-28,124,124],wait(.34)) + put("ph-fireworks-2","po-blow",[-44,-44,88,88],[-11,-10,88,88],wait(.29)) + put("ph-fireworks-3","po-blow",[-26,-26,52,52],[7,8,52,52],wait(.24)) + fly("fireworks1","po-launch",33,34,42,0,0,0) },
    rain: ["fireworks1","fireworks2"]
  });

  /* events: their motion is in art/pattern-fx.js */
  // three panels cut in from the sides
  PatternFx.add("framecut", {
    hit: { ms:1150, html: group(["ph-framecut-1","pm-framecut-1"],"po-cutin",[28,3,35,32],[24,-28,63,57.6]) + group(["ph-framecut-3","pm-framecut-3"],"po-cutin left low",[30,58,33,31],[-24,68,59.4,55.8]) + group(["ph-framecut-2","pm-framecut-2"],"po-cutin left mid",[3,27,60,37],[-20,14,105,64.75]) },
    rain: ["framecut1","framecut2","framecut3"]
  });

  // crystals shoot up out of the table
  PatternFx.add("crystal", {
    hit: { ms:1150, html: [["3",[-14,-62,28,66],58,.1],["2",[-14,-62,28,66],-56,.06],["1",[-17,-84,34,88],-27,.08],["2",[-14,-62,28,66],30,.03],["1",[-17,-84,34,88],3,0]].map(function(q){ var v = q[1]; return put("ph-crystal-"+q[0],"po-grow",v,[33+v[0],84+v[1],v[2],v[3]],"--r:"+q[2]+"deg;"+wait(q[3])); }).join("") + put("ph-crystal-4","po-crust",[-40,-18,80,30],[-7,72,80,30]) +
      twinkle(38,-2,14,"#fff",.3) + twinkle(-16,34,12,"#FFE0EE",.4) + twinkle(80,42,13,"#fff",.5) },
    rain: ["crystal1","crystal2"]
  });

  // a blossom opens and whirls its petals round
  var O = [-23,-10,112,112];
  PatternFx.add("sakura", {
    hit: { ms:1200, html: "<span class=\"po-whirl\" style=\""+spot(O, C)+"\">"+[[0,50,30],[62,46,24],[118,52,32],[180,46,26],[236,52,30],[300,46,22]].map(function(q){ var a = q[0]*Math.PI/180, s = q[2]; return "<svg viewBox=\"0 0 24 24\" style=\""+spot([33+q[1]*Math.cos(a)-s/2,46+q[1]*Math.sin(a)-s/2,s,s], O)+";transform:rotate("+(q[0]+150)+"deg)\"><use href=\"#b-s-sakura2\"/></svg>"; }).join("")+"</span>" + put("ph-sakura","po-bloom",[-6,7,78,78],[-6,7,78,78]) },
    rain: ["sakura1","sakura2","sakura2"]
  });

  // a snowball lands on the card
  PatternFx.add("snowflake", {
    hit: { ms:1180, html: put("ph-snowflake-1","po-splat",[-32,-14,130,120],[-32,-14,130,120]) + fly("snowflake1","ph-out",33,46,26,-52,-44,-60,.2) + fly("snowflake1","ph-out",33,46,20,4,-70,40,.22) + fly("snowflake1","ph-out",33,46,28,54,-38,80,.2) + fly("snowflake1","ph-out",33,46,20,-58,24,-90,.23) + fly("snowflake1","ph-out",33,46,22,56,34,60,.22) + put("ph-snowflake-2","po-ball",[5,18,56,56],[0,13,66,66]) },
    rain: ["snowflake1","snowflake1","snowflake2"]
  });

  // the paw comes up, slaps the card and leaves its print
  PatternFx.add("pawprint", {
    hit: { ms:1220, html: put("ph-pawprint-1","po-print",[-38,-33,76,70],[-7,8,80,73.7]) + group(["ph-pawprint-2","pm-pawprint-1"],"po-slap",[14,36,48,66],[1,18,67.2,92.4]) },
    rain: ["pawprint1","pawprint2"]
  });

  // the zebra is scanned into being and rings up its price tags
  PatternFx.add("barcode", {
    hit: { ms:1230, html: fly("barcode2","po-toss",33,50,30,-54,-46,-60,.3) + fly("barcode2","po-toss",33,50,26,-32,-78,40,.34) + fly("barcode2","po-toss",33,50,26,34,-80,-30,.32) + fly("barcode2","po-toss",33,50,30,58,-44,50,.36) +
      "<span class=\"po-zebra\" style=\""+spot([-6,-18,78,110], C)+"\"><span>"+group2()+"</span></span>" + put("ph-barcode-3","po-laser",[-20,-6,106,12],[-20,-20,106,12]) },
    rain: ["barcode1","barcode2"]
  });
  function group2(){ var v = [8,15,50,70.5]; return bit("ph-barcode-2","",v,v)+bit("ph-barcode-1","",v,v); }
})();
