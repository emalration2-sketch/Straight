/* Motion of the card patterns. live: moving parts over a card back. hit: the mark a capture leaves
   on the table, { html, ms }. rain: sticker names that fall on the winning screen.
   A pattern that is not listed here stays still. */
var PatternFx = (function(){
  "use strict";
  var LIVE = {}, HIT = {}, RAIN = {};
  function of(map, id){ return Object.prototype.hasOwnProperty.call(map, id) ? map[id] : null; }
  return {
    live:function(id){ var h = of(LIVE, id); return h ? "<span class=\"pt-live pt-live-"+id+"\" aria-hidden=\"true\">"+h+"</span>" : ""; },
    hit:function(id){ return of(HIT, id); },
    rain:function(id){ return of(RAIN, id); }
  };
})();
