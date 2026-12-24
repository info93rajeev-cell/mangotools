/** WebGL renderer for the CP-17 3D progress viewer. No external libraries. */
import type { SceneBuffers, Vec3 } from './modelGeometry.ts';

const VERT_SHADER = `
attribute vec3 p;
attribute vec3 n;
attribute vec4 c;
attribute float m;
uniform mat4 M;
varying vec3 P;
varying vec3 N;
varying vec4 K;
varying float T;
void main() {
  P = p;
  N = n;
  K = c;
  T = m;
  gl_Position = M * vec4(p, 1.0);
}`;

const FRAG_SHADER = `
precision highp float;
varying vec3 P;
varying vec3 N;
varying vec4 K;
varying float T;
float h(vec2 q) { return fract(sin(dot(q, vec2(12.98, 78.23))) * 43758.5); }
void main() {
  vec3 c = K.rgb;
  vec2 u = abs(N.x) > 0.5 ? P.yz : abs(N.y) > 0.5 ? P.xz : P.xy;
  if (T > 0.5 && T < 1.5) {
    float r = floor(u.y / 85.0);
    vec2 b = vec2(u.x + mod(r, 2.0) * 115.0, u.y);
    vec2 f = fract(b / vec2(230.0, 85.0));
    float w = smoothstep(0.0, 0.05, f.x) * smoothstep(0.0, 0.13, f.y);
    c = mix(vec3(0.80, 0.77, 0.72), c * (0.86 + 0.28 * h(floor(b / vec2(230.0, 85.0)))), w);
  } else if (T > 1.5 && T < 2.5) {
    c *= 0.94 + 0.10 * h(floor(u / 28.0));
  } else if (T > 2.5 && T < 3.5) {
    vec2 f = fract(u / 600.0);
    c *= mix(0.82, 1.0, step(0.012, f.x) * step(0.012, f.y));
  } else if (T > 3.5 && T < 4.5) {
    vec2 f = fract(u / 120.0);
    c *= 0.9 + 0.14 * step(0.5, fract(u.x / 240.0));
  }
  float l = 0.70 + 0.30 * max(0.0, dot(N, normalize(vec3(-0.45, -0.7, 0.55)))) + 0.20 * max(0.0, N.z);
  if (T > 8.5) l = 1.0;
  gl_FragColor = vec4(c * l, K.a);
}`;

export interface CameraState {
  yaw: number;
  pitch: number;
  dist: number;
  mid: Vec3;
}

export interface CameraFrame {
  mv: number[];
  eye: Vec3;
  forward: Vec3;
  right: Vec3;
  up: Vec3;
  tanHalfFov: number;
  aspect: number;
}

function mul4(a: number[], b: number[]): number[] {
  const out = new Array<number>(16).fill(0);
  for (let i = 0; i < 4; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) sum += b[i * 4 + k] * a[k * 4 + j];
      out[i * 4 + j] = sum;
    }
  }
  return out;
}

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function buildCameraFrame(cam: CameraState, width: number, height: number): CameraFrame {
  const cp = Math.cos(cam.pitch);
  const sp = Math.sin(cam.pitch);
  const forward: Vec3 = [Math.sin(cam.yaw) * cp, Math.cos(cam.yaw) * cp, -sp];
  const eye: Vec3 = [
    cam.mid[0] - forward[0] * cam.dist,
    cam.mid[1] - forward[1] * cam.dist,
    cam.mid[2] - forward[2] * cam.dist,
  ];
  const right: Vec3 = [Math.cos(cam.yaw), -Math.sin(cam.yaw), 0];
  const up: Vec3 = [
    right[1] * forward[2] - right[2] * forward[1],
    right[2] * forward[0] - right[0] * forward[2],
    right[0] * forward[1] - right[1] * forward[0],
  ];
  const view = [
    right[0],
    up[0],
    -forward[0],
    0,
    right[1],
    up[1],
    -forward[1],
    0,
    right[2],
    up[2],
    -forward[2],
    0,
    -dot(right, eye),
    -dot(up, eye),
    dot(forward, eye),
    1,
  ];
  const aspect = Math.max(0.1, width / Math.max(1, height));
  const halfAngle = aspect < 1 ? 0.42 / Math.min(1, aspect * 1.05) : 0.4;
  const tanHalfFov = Math.tan(halfAngle);
  const t = 1 / tanHalfFov;
  const near = 300;
  const far = 90000;
  const proj = [
    t / aspect,
    0,
    0,
    0,
    0,
    t,
    0,
    0,
    0,
    0,
    (far + near) / (near - far),
    -1,
    0,
    0,
    (2 * far * near) / (near - far),
    0,
  ];
  return { mv: mul4(proj, view), eye, forward, right, up, tanHalfFov, aspect };
}

export function projectPoint(
  mv: number[],
  point: Vec3,
  width: number,
  height: number,
): [number, number, number] {
  const o0 = mv[0] * point[0] + mv[4] * point[1] + mv[8] * point[2] + mv[12];
  const o1 = mv[1] * point[0] + mv[5] * point[1] + mv[9] * point[2] + mv[13];
  const o3 = mv[3] * point[0] + mv[7] * point[1] + mv[11] * point[2] + mv[15];
  return [(o0 / o3 + 1) * (width / 2), (1 - o1 / o3) * (height / 2), o3];
}

export function rayFromScreen(
  frame: CameraFrame,
  x: number,
  y: number,
  width: number,
  height: number,
): Vec3 {
  const a = ((x / Math.max(1, width)) * 2 - 1) * frame.tanHalfFov * frame.aspect;
  const b = (1 - (y / Math.max(1, height)) * 2) * frame.tanHalfFov;
  return [
    frame.forward[0] + frame.right[0] * a + frame.up[0] * b,
    frame.forward[1] + frame.right[1] * a + frame.up[1] * b,
    frame.forward[2] + frame.right[2] * a + frame.up[2] * b,
  ];
}

export interface WebglSceneController {
  draw: (buffers: SceneBuffers, frame: CameraFrame, width: number, height: number) => void;
  dispose: () => void;
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function createWebglController(canvas: HTMLCanvasElement): WebglSceneController | null {
  const gl = canvas.getContext('webgl', {
    antialias: true,
    alpha: true,
    premultipliedAlpha: false,
  });
  if (!gl) return null;
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SHADER);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const attribs: [string, number, number][] = [
    ['p', 3, 0],
    ['n', 3, 12],
    ['c', 4, 24],
    ['m', 1, 40],
  ];
  for (const [name, size, offset] of attribs) {
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 44, offset);
  }
  const uM = gl.getUniformLocation(program, 'M');

  const flush = (data: number[], mode: number) => {
    if (!data.length) return;
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
    gl.drawArrays(mode, 0, data.length / 11);
  };

  return {
    draw(buffers, frame, width, height) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const pw = Math.max(1, Math.round(width * dpr));
      const ph = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniformMatrix4fv(uM, false, new Float32Array(frame.mv));
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1, 1);
      flush(buffers.opaque, gl.TRIANGLES);
      flush(buffers.lines, gl.LINES);
      gl.depthMask(false);
      flush(buffers.transparent, gl.TRIANGLES);
      gl.depthMask(true);
    },
    dispose() {
      if (buffer) gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}
