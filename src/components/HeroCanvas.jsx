import { useEffect, useRef } from 'react';

// Full-screen WebGL ink/contour field behind the hero type.
// Distortion is driven by pointer position + live scroll velocity,
// mirroring the shader-driven feel of the reference site — with a
// graceful blank (pure black hero) if WebGL is unavailable.
const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `
precision highp float;
uniform vec2 u_res; uniform float u_time; uniform float u_vel; uniform vec2 u_mouse;
void main(){
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / u_res.y;
  vec2 p = (uv * 2.0 - 1.0); p.x *= aspect;
  vec2 m = u_mouse; m.x *= aspect;
  float t = u_time * 0.07;
  float v = sin(p.x * 2.6 + t * 2.0 + sin(p.y * 3.6 - t * 1.6) * 1.4);
  v += sin(p.y * 4.4 - t * 1.2 + sin(p.x * 1.8 + t * 0.8) * 1.1) * 0.65;
  v += u_vel * sin(p.y * 7.0 + p.x * 3.0) * 0.35;
  float d = length(p - m);
  v += sin(d * 13.0 - u_time * 3.2) * exp(-d * 2.0) * 1.5;
  float f = 1.0 - abs(sin(v * 3.14159));
  float line = pow(f, 9.0);
  vec3 col = vec3(0.0);
  col += vec3(1.0) * line * 0.14;
  col += vec3(0.46, 1.0, 0.31) * line * exp(-d * 1.6) * 0.85;
  float fade = smoothstep(1.6, 0.25, length(p * vec2(0.55, 1.0)));
  gl_FragColor = vec4(col * (0.35 + 0.65 * fade), 1.0);
}`;

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src); gl.compileShader(sh);
  return sh;
}

export default function HeroCanvas({ velocityRef }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return undefined;
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uVel = gl.getUniformLocation(prog, 'u_vel');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');

    let mouse = { x: 10, y: 10 };
    let visible = true;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(2, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(2, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    };
    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      mouse = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2 };
    };
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0 });
    io.observe(canvas);
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });

    let raf; const start = performance.now();
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      resize();
      const vel = Math.max(-2, Math.min(2, (velocityRef?.current || 0) / 12));
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.uniform1f(uVel, vel);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [velocityRef]);

  return <canvas ref={ref} className="lp-gl" aria-hidden="true" />;
}
