// Paint the distant trees once. Keep the clearing bright behind the flock.
export function woodland() {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'woods';
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const portrait = matchMedia('(orientation: portrait)');
  function paint() {
    const w = canvas.width = portrait.matches ? 850 : 1600;
    const h = canvas.height = portrait.matches ? 1550 : 1000;
    let seed = 91;
    function random() {
      seed = seed * 16807 % 2147483647;
      return seed / 2147483647;
    }
    function glow(x, y, r, center, edge) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, center);
      g.addColorStop(1, edge);
      ctx.fillStyle = g;
      ctx.fillRect(x-r, y-r, r*2, r*2);
    }
    ctx.fillStyle = '#23605a';
    ctx.fillRect(0, 0, w, h);
    glow(w*.52, h*.43, h*.88, '#fff8b2', '#62a87d00');
    for (let i = 0; i < 55; i++) {
      const x = random()*w;
      const tilt = random()*240-120;
      const r = random()*40+4;
      const bark = ctx.createLinearGradient(x-r, 0, x+r, -tilt*2*r/h);
      bark.addColorStop(0, '#0f403e00');
      bark.addColorStop(.4, '#153f4088');
      bark.addColorStop(1, '#ffe59911');
      ctx.fillStyle = bark;
      ctx.beginPath();
      ctx.moveTo(x-r, 0);
      ctx.lineTo(x+r, 0);
      ctx.lineTo(x+tilt+2*r, h);
      ctx.lineTo(x+tilt-2*r, h);
      ctx.fill();
    }
    for (let i = 0; i < 900; i++) {
      const color = ['#cce75d55','#003f39aa','#93cf7188','#fffcba88'][i%4];
      glow(random()*w, random()*h, random()*90+12, color, color.slice(0,7)+'00');
    }
    for (let i = 0; i < 190; i++) {
      ctx.fillStyle = '#fffcc32b';
      ctx.beginPath();
      ctx.arc(random()*w, random()*h, random()*18+2, 0, Math.PI*2);
      ctx.fill();
    }
    ctx.save();
    ctx.scale(w, h);
    glow(.5, .48, .68, '#fff8c9', '#fffbb600');
    ctx.restore();

    function leaf(x, y, angle, size) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle);
      ctx.scale(size,size);
      const green = ctx.createLinearGradient(0, -.25, .8, .2);
      green.addColorStop(0, '#093e32');
      green.addColorStop(.5, random()>.5 ? '#347a32' : '#196347');
      green.addColorStop(1, '#b6cc4e');
      ctx.fillStyle = green;
      ctx.fill(new Path2D('M0 0Q.3 -.46 1 -.06Q.46 .38 0 0'));
      ctx.strokeStyle = '#dfe57066';
      ctx.lineWidth = .012;
      ctx.stroke(new Path2D('M0 0Q.5 -.08 .96 -.06M.3 -.03l.18 -.15M.43 -.05l.22 .13M.59 -.05l.16 -.08'));
      ctx.restore();
    }
    for (const side of [1,-1]) {
      ctx.save();
      if (side < 0) { ctx.translate(w,0); ctx.scale(-1,1); }
      const margin = portrait.matches ? 35 : 130;
      for (let i = 0; i < 38; i++) {
        const y = random()*h;
        const x = random()*margin + (Math.abs(y/h-.5)>.4 ? random()*w*.32 : 0);
        const rise = random()*200-100;
        ctx.strokeStyle = '#3a3825';
        ctx.lineWidth = 2+random()*5;
        ctx.beginPath();
        ctx.moveTo(-10,y+rise);
        ctx.quadraticCurveTo(x*.5,y+rise,x,y);
        ctx.stroke();
        for (let j = 0; j < 7; j++) {
          const t = (j + 1) / 7;
          leaf(x*t - 10*(1-t)**2, y+rise*(1-t*t), random()*3-1.5, 25+random()*margin*.55);
        }
      }
      ctx.restore();
    }
  }
  portrait.onchange = paint;
  paint();
}
