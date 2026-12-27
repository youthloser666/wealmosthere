import {
  DISPOCAM_PRESETS,
  applyFilterToImageData,
  bakePresetLut,
  type DispocamFilterId,
} from "@/lib/dispocam-filters";

const VERTEX_SHADER_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_video;
uniform sampler2D u_lut;
uniform float u_vigAmount;
uniform float u_vigMid;
uniform float u_vigFeather;
uniform float u_grainAmount;
uniform float u_grainScale;
uniform float u_roughness;
uniform vec2 u_resolution;
uniform float u_seed;

float hash2d(vec2 p, float seed) {
  return fract(sin(dot(p, vec2(127.1, 311.7)) + seed * 74.7) * 43758.5453123);
}

vec3 sampleLut3D(sampler2D lutTex, vec3 color) {
  float size = 17.0;
  float sliceMax = size - 1.0;
  float texWidth = size * size;
  vec3 c = clamp(color, 0.0, 1.0);
  float bVal = c.b * sliceMax;
  float b0 = floor(bVal);
  float b1 = min(sliceMax, b0 + 1.0);
  float bf = bVal - b0;

  float uOff = (0.5 + c.r * sliceMax) / texWidth;
  float v = (0.5 + c.g * sliceMax) / size;

  vec3 s0 = texture2D(lutTex, vec2(uOff + (b0 * size) / texWidth, v)).rgb;
  vec3 s1 = texture2D(lutTex, vec2(uOff + (b1 * size) / texWidth, v)).rgb;
  return mix(s0, s1, bf);
}

void main() {
  vec4 src = texture2D(u_video, v_uv);
  vec3 col = sampleLut3D(u_lut, src.rgb);

  if (abs(u_vigAmount) > 0.001) {
    vec2 centered = v_uv - 0.5;
    float dist = length(centered) * 1.4142135;
    float mask = smoothstep(u_vigMid - u_vigFeather * 0.5, u_vigMid + u_vigFeather * 0.5, dist);
    float factor = max(0.15, 1.0 + u_vigAmount * mask * 1.15);
    col *= factor;
  }

  if (u_grainAmount > 0.0001) {
    vec2 px = v_uv * u_resolution;
    vec2 gpx = floor(px / u_grainScale);
    float fine = hash2d(floor(px), u_seed) - 0.5;
    float coarse = hash2d(gpx, u_seed + 13.7) - 0.5;
    float noise = mix(coarse, fine, 0.35 + u_roughness * 0.5);
    float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float lumWeight = 0.55 + 0.45 * (1.0 - abs(lum * 2.0 - 1.0));
    col += vec3(noise * u_grainAmount * lumWeight);
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export interface DispocamRenderer {
  render: (
    video: HTMLVideoElement,
    filterId: DispocamFilterId,
    seed?: number
  ) => boolean;
  dispose: () => void;
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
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

/**
 * Creates a reusable WebGL 1 shader renderer for live video LUT + vignette + grain.
 * Returns null if WebGL is unavailable so callers fall back cleanly to 2D Canvas.
 */
export function createDispocamRenderer(
  canvas: HTMLCanvasElement
): DispocamRenderer | null {
  const gl = (canvas.getContext("webgl", {
    preserveDrawingBuffer: true,
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
  }) ??
    canvas.getContext("experimental-webgl", {
      preserveDrawingBuffer: true,
      alpha: false,
      antialias: false,
    })) as WebGLRenderingContext | null;

  if (!gl) return null;

  const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
  if (!vert || !frag) {
    if (vert) gl.deleteShader(vert);
    if (frag) gl.deleteShader(frag);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    return null;
  }

  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  gl.deleteShader(vert);
  gl.deleteShader(frag);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const quadBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );

  const aPos = gl.getAttribLocation(program, "a_pos");
  const uVideo = gl.getUniformLocation(program, "u_video");
  const uLut = gl.getUniformLocation(program, "u_lut");
  const uVigAmount = gl.getUniformLocation(program, "u_vigAmount");
  const uVigMid = gl.getUniformLocation(program, "u_vigMid");
  const uVigFeather = gl.getUniformLocation(program, "u_vigFeather");
  const uGrainAmount = gl.getUniformLocation(program, "u_grainAmount");
  const uGrainScale = gl.getUniformLocation(program, "u_grainScale");
  const uRoughness = gl.getUniformLocation(program, "u_roughness");
  const uResolution = gl.getUniformLocation(program, "u_resolution");
  const uSeed = gl.getUniformLocation(program, "u_seed");

  const videoTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, videoTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const lutTextures = new Map<Exclude<DispocamFilterId, "none">, WebGLTexture>();
  let disposed = false;

  const getLutTexture = (
    filterId: Exclude<DispocamFilterId, "none">
  ): WebGLTexture | null => {
    const existing = lutTextures.get(filterId);
    if (existing) return existing;

    const lut = bakePresetLut(filterId, 17);
    const tex = gl.createTexture();
    if (!tex) return null;

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      lut.width,
      lut.height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      lut.data
    );

    lutTextures.set(filterId, tex);
    return tex;
  };

  return {
    render(video, filterId, seed = 1) {
      if (disposed || filterId === "none") return false;
      if (gl.isContextLost()) return false;
      if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
        return false;
      }

      const preset = DISPOCAM_PRESETS[filterId];
      const lutTex = getLutTexture(filterId);
      if (!lutTex || !videoTex) return false;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);

      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, videoTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        video
      );
      gl.uniform1i(uVideo, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, lutTex);
      gl.uniform1i(uLut, 1);

      gl.uniform1f(uVigAmount, preset.vignette.amount / 100);
      gl.uniform1f(
        uVigMid,
        Math.max(0.15, (preset.vignette.midpoint / 100) * 0.95)
      );
      gl.uniform1f(
        uVigFeather,
        Math.max(0.18, (preset.vignette.feather / 100) * 0.85)
      );
      gl.uniform1f(uGrainAmount, (preset.grain.amount / 100) * 0.16);
      gl.uniform1f(uGrainScale, 1 + (preset.grain.size / 100) * 1.4);
      gl.uniform1f(uRoughness, preset.grain.roughness / 100);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uSeed, seed);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      return true;
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      lutTextures.forEach((tex) => gl.deleteTexture(tex));
      lutTextures.clear();
      if (videoTex) gl.deleteTexture(videoTex);
      if (quadBuffer) gl.deleteBuffer(quadBuffer);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/**
 * Renders a single filtered frame into targetCanvas via WebGL, falling back
 * automatically to the identical 2D Canvas CPU pipeline if WebGL is unavailable.
 */
export function renderFilteredFrame(
  video: HTMLVideoElement,
  targetCanvas: HTMLCanvasElement,
  filterId: DispocamFilterId,
  width: number,
  height: number,
  seed = 1
): void {
  const ctx = targetCanvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context tidak tersedia");
  }

  targetCanvas.width = width;
  targetCanvas.height = height;

  if (filterId === "none") {
    ctx.drawImage(video, 0, 0, width, height);
    return;
  }

  const glCanvas = document.createElement("canvas");
  glCanvas.width = width;
  glCanvas.height = height;

  const renderer = createDispocamRenderer(glCanvas);
  if (renderer) {
    try {
      const ok = renderer.render(video, filterId, seed);
      if (ok) {
        ctx.drawImage(glCanvas, 0, 0, width, height);
        return;
      }
    } finally {
      renderer.dispose();
    }
  }

  // Automatic 2D Canvas CPU fallback
  ctx.drawImage(video, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  applyFilterToImageData(imageData, filterId, seed);
  ctx.putImageData(imageData, 0, 0);
}
