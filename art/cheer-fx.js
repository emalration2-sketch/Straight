/* The win effect of a 표현 세트: it runs once over the red stage when its owner wins, for everybody at the table.
   CheerFx.win(id) gives { html, ms }; the page puts the html into .cheer-win.cheer-win-<id> and takes it out
   after ms. Pieces: b-ew-<set>-<n> in art/cheers.js (tools/art/cheers.mjs), motion: art/cheer-fx.css.
   Every effect starts and ends on an empty stage. cw-x marks what html.low-power leaves out.
   Sizes are in --u (1% of the width, less on a flat stage such as the preview of the collection). */
var CheerFx = (function(){
  "use strict";
  // width : height of each piece
  var RATIO = { "tiger-1":.297, "tiger-2":.103, "tiger-3":1, "tiger-4":1.072, "panda-1":.986, "panda-2":.9, "panda-3":1.888, "crow-1":1.555, "crow-2":.684, "crow-3":1.093, "crow-4":1.013, "crow-5":.927,
    "unicorn-1":1, "unicorn-2":1.172, "unicorn-3":1.041, "unicorn-4":1.041, "unicorn-5":1.041, "duck-1":2, "duck-2":2, "duck-3":1.236, "duck-4":1.049, "duck-5":.795, "rabbit-1":1.006, "rabbit-2":.788, "rabbit-3":.514 };
  function pic(name, cls, css){ return "<svg class=\"" + cls + "\" viewBox=\"0 0 " + (RATIO[name]*100).toFixed(1) + " 100\"" + (css ? " style=\"" + css + "\"" : "") + "><use href=\"#b-ew-" + name + "\"/></svg>"; }
  function box(cls, css, inner){ return "<span class=\"" + cls + "\"" + (css ? " style=\"" + css + "\"" : "") + ">" + inner + "</span>"; }
  function each(list, fn){ return list.map(fn).join(""); }
  function u(n){ return "calc(" + (+n.toFixed(2)) + "*var(--u))"; }
  function at(){ return "animation-delay:" + Array.prototype.map.call(arguments, function(s){ return +s.toFixed(3) + "s"; }).join(); }
  function light(i){ return i%2 ? " cw-x" : ""; }

  // two swipes of a paw, one from each side; the stage tears and closes again
  function tiger(){
    function rake(side, t, life){
      return box("cw-rake" + side, "", each([[-40,4],[-20,-5],[0,-1],[20,8]], function(r, i){
        return pic("tiger-2", "cw-rip" + (i%3 ? "" : " cw-x"), "left:" + u(r[0]) + ";top:" + u(r[1]-80) + ";" + at(t+.1+i*.025) + ";animation-duration:" + life + "s");
      }) + pic("tiger-1", "cw-paw", at(t)));
    }
    return rake("", .06, .84) + rake(" cw-other", 1.15, .5) +
      each([["tiger-3",-44,-30,-260,.24,12],["tiger-4",40,-22,300,.3,10],["tiger-3",48,-38,340,1.32,14],["tiger-4",-46,-34,-320,1.36,13]], function(s, i){
        return pic(s[0], "cw-scrap" + light(i), "width:" + u(s[5]) + ";--x:" + s[1] + "cqw;--y:" + u(s[2]) + ";--r:" + s[3] + "deg;" + at(s[4]));
      });
  }

  // a big one rolls in, pops open and rolls on; two small ones bounce past
  function panda(){
    function kid(side, t){ return box("cw-kid" + side, at(t), box("cw-hop", at(t), pic("panda-1", "cw-spin", at(t)))); }
    return kid("", .4) + kid(" cw-back cw-x", 1.15) +
      box("cw-ball", "", pic("panda-1", "cw-roll") + pic("panda-2", "cw-tada")) +
      each([[-46,-62,-200,20],[-26,-84,160,17],[4,-94,-140,15],[30,-80,220,18],[48,-58,-180,20]], function(l, i){
        return pic("panda-3", "cw-leaf" + light(i), "width:" + u(l[3]) + ";--x:" + l[0] + "cqw;--y:" + u(l[1]) + ";--r:" + l[2] + "deg;" + at(.98+i*.03));
      });
  }

  // three crows swoop past and drop what they carry; the last one takes it all back
  function crow(){
    var START = 1.62, SPEED = 230; // when it comes in, and how much of the width it flies in a second (cwThief)
    function bird(cls, w, css){ return box("cw-bird" + cls, "width:" + u(w) + ";" + css, pic("crow-1", "cw-body") + pic("crow-2", "cw-wing")); }
    return each([[56,24,.02],[42,11,.34],[36,31,.58]], function(b, i){ return box("cw-swing" + light(i), "top:" + b[1] + "cqh;" + at(b[2]), bird("", b[0], "margin:" + u(-b[0]*.32) + " 0 0 " + u(-b[0]/2))); }) +
      each([[82,"crow-3",15,.38],[62,"crow-5",12,.46],[44,"crow-4",14,.6],[24,"crow-3",12,.72],[8,"crow-5",15,.66],[72,"crow-4",11,.86]], function(g, i){
        return pic(g[1], "cw-gem" + light(i), "left:" + g[0] + "cqw;bottom:calc(" + g[0]/100 + "*var(--tilt) + " + (i%2 ? 2 : 0) + "*var(--u));width:" + u(g[2]) + ";--go:" + (-g[0]-30) + "cqw;" + at(g[3], START+(112-g[0])/SPEED) + ";animation-duration:.8s," + ((g[0]+30)/SPEED).toFixed(3) + "s");
      }) + bird(" cw-thief", 60, at(START));
  }

  // a unicorn gallops over the stage and leaves a rainbow; stars drop out of it
  function unicorn(){
    return box("cw-sky", "", box("cw-wheel", "", pic("unicorn-1", "cw-bow") + box("cw-lead", "", pic("unicorn-2", "cw-gallop")))) +
      each([[4,26,3,17,.62],[80,24,5,15,.74],[24,14,4,12,.86],[62,13,3,14,.98],[88,30,4,11,1.1],[10,30,5,12,1.2],[44,10,4,11,1.3],[70,16,3,12,1.42]], function(s, i){
        return pic("unicorn-" + s[2], "cw-star" + light(i), "left:" + s[0] + "cqw;top:" + s[1] + "cqh;width:" + u(s[3]) + ";--r:" + (i%2 ? -200 : 220) + "deg;--s:" + (i%2 ? -5 : 5) + "cqw;" + at(s[4]));
      });
  }

  // the bath runs in, the ducks sail by, one of them has been under water all the time
  function duck(){
    return box("cw-sea", "", pic("duck-2", "cw-wave cw-far") +
      box("cw-boat", "--w:38;" + at(.25), pic("duck-3", "cw-bob")) + box("cw-boat cw-x", "--w:22;" + at(.75) + ";animation-duration:1.7s", pic("duck-3", "cw-bob cw-late")) +
      box("cw-boat cw-diver", "--w:36", pic("duck-4", "cw-up")) + pic("duck-1", "cw-wave")) +
      each([[-30,-34,9,1.32],[-12,-52,12,1.3],[14,-56,10,1.32],[32,-36,12,1.3]], function(d, i){
        return pic("duck-5", "cw-drop" + light(i), "width:" + u(d[2]) + ";--x:" + d[0] + "cqw;--y:" + u(d[1]) + ";" + at(d[3]));
      });
  }

  // carrots stick in the floor, rabbits jump over the winner, somebody pulls the carrots in
  function rabbit(){
    return each([[2,16,-9,.06,1.98],[17,14,6,.3,2.06],[30,15,-5,.16,2.26],[58,15,7,.42,2.28],[72,14,-7,.22,2.12],[86,16,10,.5,2.02]], function(c, i){
        return pic("rabbit-3", "cw-carrot" + light(i), "left:" + c[0] + "cqw;width:" + u(c[1]) + ";bottom:calc(" + c[0]/100 + "*var(--tilt) - " + (c[1]*.7).toFixed(1) + "*var(--u));--r:" + c[2] + "deg;" + at(c[3], c[4]));
      }) +
      each([["",.1,44],[" cw-back",.74,38],["",1.38,48]], function(r, i){
        return box("cw-leap" + r[0] + light(i), "--w:" + r[2] + ";" + at(r[1]), box("cw-arc", at(r[1]), pic("rabbit-1", "cw-fig")));
      }) + pic("rabbit-2", "cw-peek");
  }

  var WIN = { tiger:[tiger, 2450], panda:[panda, 2800], crow:[crow, 2500], unicorn:[unicorn, 2950], duck:[duck, 2650], rabbit:[rabbit, 2700] };
  return { win: function(id){ var w = Object.prototype.hasOwnProperty.call(WIN, id) ? WIN[id] : null; return w ? { html:w[0](), ms:w[1] } : null; } };
})();
