// 佔位版背景:緩慢漂浮的光點。正式封面動畫確定構想後會整個重做。
const canvas = document.getElementById("bg");
const ctx = canvas.getContext("2d");

let w, h, dots;

function resize() {
  w = canvas.width = window.innerWidth * devicePixelRatio;
  h = canvas.height = window.innerHeight * devicePixelRatio;
}

function init() {
  resize();
  const count = Math.floor((w * h) / (38000 * devicePixelRatio));
  dots = Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: (Math.random() * 1.6 + 0.4) * devicePixelRatio,
    vx: (Math.random() - 0.5) * 0.15 * devicePixelRatio,
    vy: (Math.random() - 0.5) * 0.15 * devicePixelRatio,
    a: Math.random() * 0.5 + 0.1,
  }));
}

function tick() {
  ctx.clearRect(0, 0, w, h);
  for (const d of dots) {
    d.x = (d.x + d.vx + w) % w;
    d.y = (d.y + d.vy + h) % h;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(110, 231, 255, ${d.a})`;
    ctx.fill();
  }
  requestAnimationFrame(tick);
}

window.addEventListener("resize", init);
init();
tick();
