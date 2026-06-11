// 封面動畫:俯視一滴水落入湖面 → 漣漪盪開 → 文案浮現
// 水面由 WebGL fragment shader 即時計算:漣漪是帶衰減的環狀波包,
// 由波面坡度推出法線,再做光影、紙紋折射與波谷冷色,呈現日式極簡的水墨質感。

const canvas = document.getElementById("water");
const scene = document.getElementById("scene");
const drop = document.getElementById("drop");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const gl = canvas.getContext("webgl", { antialias: true });

if (!gl) {
  // 沒有 WebGL 就直接呈現靜態版:和紙底色 + 文案
  document.body.classList.add("no-webgl", "ready");
  scene.classList.add("revealed", "hinted");
} else {
  start(gl);
}

function start(gl) {
  const VERT = `
    attribute vec2 a_pos;
    void main() {
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAG = `
    precision highp float;

    uniform vec2 u_res;
    uniform float u_time;
    uniform int u_count;
    uniform vec4 u_ripples[12]; // xy: 落點(畫面座標) z: 起始時間 w: 強度

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    // 單一漣漪:從落點往外推進的環狀波包,隨時間與距離衰減
    float ripple(vec2 p, vec4 rp) {
      float t = u_time - rp.z;
      if (t <= 0.0) return 0.0;
      float r = length(p - rp.xy);
      float d = r - t * 0.30;                            // 波前推進
      float wave = cos(d * 52.0) * exp(-d * d * 160.0);  // 波包
      float att = exp(-t * 0.75) * exp(-r * 1.6);        // 衰減
      return rp.w * 0.016 * wave * att;
    }

    float height(vec2 p) {
      // 極輕微的環境波,讓湖面是「活的」
      float h = 0.0022 * sin(p.x * 3.1 + u_time * 0.40) * cos(p.y * 2.6 + u_time * 0.31)
              + 0.0016 * sin((p.x + p.y) * 4.5 - u_time * 0.22);
      for (int i = 0; i < 12; i++) {
        if (i >= u_count) break;
        h += ripple(p, u_ripples[i]);
      }
      return h;
    }

    void main() {
      float m = min(u_res.x, u_res.y);
      vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / m;

      // 由波面坡度求法線
      float e = 0.0045;
      vec2 g = vec2(
        height(p + vec2(e, 0.0)) - height(p - vec2(e, 0.0)),
        height(p + vec2(0.0, e)) - height(p - vec2(0.0, e))
      ) / (2.0 * e);
      vec3 n = normalize(vec3(-g, 1.0));

      // 和紙底色 + 細微紙紋(紙紋座標被波面折射,水感的關鍵)
      vec3 col = vec3(0.940, 0.932, 0.910);
      col += (hash(floor((p + g * 0.04) * m * 0.85)) - 0.5) * 0.016;

      // 輕柔暗角,視線聚向中央
      col *= mix(0.945, 1.0, smoothstep(1.3, 0.2, length(p)));

      // 光照:漣漪坡面的陰影與細高光
      vec3 L = normalize(vec3(0.35, 0.45, 0.82));
      col *= mix(0.84, 1.05, max(dot(n, L), 0.0));
      vec3 Hv = normalize(L + vec3(0.0, 0.0, 1.0));
      col += vec3(1.0) * pow(max(dot(n, Hv), 0.0), 110.0) * 0.16;

      // 波谷帶一點水的冷色
      col = mix(col, col * vec3(0.90, 0.94, 0.97), clamp(-height(p) * 55.0, 0.0, 1.0));

      // 入水瞬間的微光
      for (int i = 0; i < 12; i++) {
        if (i >= u_count) break;
        float t = u_time - u_ripples[i].z;
        if (t <= 0.0) continue;
        float r = length(p - u_ripples[i].xy);
        col += vec3(0.5) * u_ripples[i].w * exp(-r * r * 700.0) * exp(-t * 6.0) * 0.35;
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(s));
    }
    return s;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  // 全螢幕兩個三角形
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  );
  const aPos = gl.getAttribLocation(prog, "a_pos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, "u_res");
  const uTime = gl.getUniformLocation(prog, "u_time");
  const uCount = gl.getUniformLocation(prog, "u_count");
  const uRipples = gl.getUniformLocation(prog, "u_ripples");

  // ===== 漣漪管理 =====
  const MAX_RIPPLES = 12;
  const RIPPLE_LIFE = 9; // 秒,超過就移除
  const ripples = [];
  const rippleData = new Float32Array(MAX_RIPPLES * 4);

  const now = () => performance.now() / 1000;

  function addRipple(x, y, amp) {
    if (ripples.length >= MAX_RIPPLES) ripples.shift();
    ripples.push({ x, y, t0: now(), amp });
  }

  // 畫面座標:以畫面中心為原點、短邊為 1,與 shader 一致
  function clientToScene(cx, cy) {
    const m = Math.min(innerWidth, innerHeight);
    return [(cx - innerWidth / 2) / m, (innerHeight / 2 - cy) / m];
  }

  // ===== 尺寸 =====
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.floor(innerWidth * dpr);
    const h = Math.floor(innerHeight * dpr);
    if (w === canvas.width && h === canvas.height) return;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
  }
  window.addEventListener("resize", resize);
  resize();

  // ===== 繪製迴圈 =====
  function tick() {
    resize(); // 背景分頁載入時視窗可能是 0×0,每幀核對尺寸
    const t = now();

    for (let i = ripples.length - 1; i >= 0; i--) {
      if (t - ripples[i].t0 > RIPPLE_LIFE) ripples.splice(i, 1);
    }
    ripples.forEach((r, i) => {
      rippleData.set([r.x, r.y, r.t0, r.amp], i * 4);
    });

    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, t);
    gl.uniform1i(uCount, ripples.length);
    gl.uniform4fv(uRipples, rippleData);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    requestAnimationFrame(tick);
  }
  tick();

  // ===== 時間軸:靜水 → 水滴 → 漣漪 → 文案 =====
  requestAnimationFrame(() => document.body.classList.add("ready"));

  if (reduceMotion) {
    scene.classList.add("revealed", "hinted");
  } else {
    setTimeout(() => drop.classList.add("falling"), 1600);
    setTimeout(() => {
      drop.style.display = "none";
      addRipple(0, 0, 1.0); // 主漣漪
      setTimeout(() => addRipple(0, 0, 0.5), 480); // 回彈水珠的第二、三圈
      setTimeout(() => addRipple(0, 0, 0.26), 950);
    }, 2210);
    setTimeout(() => scene.classList.add("revealed"), 4300);
    setTimeout(() => scene.classList.add("hinted"), 7200);
  }

  // ===== 互動:點水面留下漣漪 =====
  canvas.addEventListener("pointerdown", (e) => {
    const [x, y] = clientToScene(e.clientX, e.clientY);
    addRipple(x, y, 0.55);
  });
}
