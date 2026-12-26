// The app icon, built from the game's own pictures. Run iconSVG() in the opened game page and
// save the result as favicon.svg (apple-touch-icon.png is the same picture at 180 x 180).
function iconSVG(){
  var need = {}, defs = "", body =
    "<rect width=\"240\" height=\"240\" fill=\"#FFD400\"/><g style=\"color:#FFB300\"><use href=\"#b-tone\" x=\"-14\" y=\"-14\" width=\"268\" height=\"268\"/></g>"+
    card("b", "drop", 24, 10, -17)+card("p", "flower", 120, 6, 15)+
    "<use href=\"#b-av-hb\" x=\"17\" y=\"42\" width=\"208\" height=\"208\"/>";
  function card(k, pip, x, y, a){
    return "<g transform=\"translate("+x+" "+y+") rotate("+a+" 50 70) scale(1.52)\"><rect x=\"3.5\" y=\"4.500\" width=\"66\" height=\"92\" rx=\"8\" fill=\"#1A1423\"/><rect x=\"-2\" y=\"-2\" width=\"70\" height=\"96\" rx=\"9.500\" fill=\"#1A1423\"/>"+
      "<g clip-path=\"url(#b-cc)\"><use href=\"#b-cf-"+k+"\" width=\"66\" height=\"92\"/></g><use href=\"#b-"+pip+"\" x=\""+(k==="b" ? 9 : 35)+"\" y=\"10\" width=\"22\" height=\"22\" fill=\"#fff\" stroke=\"#1A1423\" stroke-width=\"6\"/></g>";
  }
  (function collect(html){
    var re = /(?:href="#|url\((?:&quot;|["'])?#)([\w-]+)/g, m;
    while((m = re.exec(html))){
      if(need[m[1]]) continue;
      var e = document.getElementById(m[1]);
      if(!e) continue;
      need[m[1]] = 1;
      var s = new XMLSerializer().serializeToString(e).replace(/ xmlns="[^"]*"/g, "");
      defs += s;
      collect(s);
    }
  })(body);
  return "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 240 240\"><defs>"+defs+"</defs>"+body+"</svg>";
}
