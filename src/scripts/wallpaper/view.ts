import { fieldSize, makeFlow } from "./flow";
import { colorTable, makePalette, TABLE_HEIGHT, TABLE_WIDTH } from "./palette";
import { fieldShader, pageShader, vertexShader } from "./shaders";

/** How far grain may move a colour value, from 0 to 1. The app's own setting. */
const GRAIN = 0.022;

export interface Frame {
  /** The moment of the picture to show, in seconds since 1970. */
  time: number;
  /** Seconds it has been showing for. The edge of the opening moves with it. */
  clock: number;
  /** The line the page opens from: its middle, and half its length. In px, from the top left of the window. */
  name: { x: number; y: number; half: number };
  /** The size of the name, in px. */
  em: number;
  /** How far from the name the page is open, in px, give or take the waves. */
  reach: number;
  /** How far the waves in the edge go. The furthest are e to this power times as far out as `reach`. */
  waves: number;
  /** How wide the soft edge is, in px. It fades inwards from there. */
  edge: number;
  /** Whether that is the whole of the window. There is no edge to work out then. */
  whole: boolean;
}

interface Program {
  program: WebGLProgram;
  at: (name: string) => WebGLUniformLocation | null;
}

/** A canvas the size of the window, with Blumey's picture of one word in it. */
export class View {
  private gl: WebGL2RenderingContext;
  private flow;
  private table;
  private field!: Program;
  private page!: Program;
  private palette: WebGLTexture | null = null;
  private small: WebGLTexture | null = null;
  private target: WebGLFramebuffer | null = null;
  private smallSize = "";

  constructor(
    private canvas: HTMLCanvasElement,
    seed: string,
  ) {
    const gl = canvas.getContext("webgl2", {
      antialias: false,
      depth: false,
      // A browser that would draw this slowly on the CPU is better off without it.
      failIfMajorPerformanceCaveat: true,
      powerPreference: "low-power",
    });
    if (!gl) throw new Error("No WebGL");
    this.gl = gl;

    const palette = makePalette(seed);
    this.flow = makeFlow(seed, palette);
    this.table = colorTable(palette);
    this.setUp();

    canvas.addEventListener("webglcontextlost", (event) => event.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => this.setUp());
  }

  draw({ time, clock, name, em, reach, waves, edge, whole }: Frame) {
    const { gl, canvas, field, page } = this;
    if (gl.isContextLost()) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const [w, h] = fieldSize(canvas.clientWidth, canvas.clientHeight);
    if (this.smallSize !== `${w} ${h}`) this.resize(w, h);

    const u = this.flow(time, width, height);
    this.fill(field, this.target, w, h, this.palette);
    gl.uniformMatrix2fv(field.at("stretch"), false, u.stretch);
    gl.uniform4fv(field.at("boundaries"), u.boundaries);
    gl.uniform4fv(field.at("crispness"), u.crispness);
    gl.uniform3fv(field.at("fractions"), u.fractions);
    gl.uniform3iv(field.at("cells"), u.cells);
    gl.uniform2fv(field.at("extent"), u.extent);
    gl.uniform2fv(field.at("tilt"), u.tilt);
    gl.uniform1f(field.at("bands"), u.bands);
    gl.uniform1f(field.at("flow"), u.flow);
    gl.uniform1f(field.at("softness"), u.softness);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    this.fill(page, null, width, height, this.small);
    gl.uniform3f(page.at("name"), name.x * ratio, name.y * ratio, name.half * ratio);
    gl.uniform1f(page.at("em"), em * ratio);
    gl.uniform1f(page.at("reach"), reach * ratio);
    gl.uniform1f(page.at("waves"), waves);
    gl.uniform1f(page.at("edge"), edge * ratio);
    gl.uniform1f(page.at("clock"), clock);
    gl.uniform1i(page.at("whole"), Number(whole));
    gl.uniform1f(page.at("grain"), GRAIN);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Gets ready to cover a texture, or the canvas for null, reading from `source`. */
  private fill({ program, at }: Program, target: WebGLFramebuffer | null, w: number, h: number, source: WebGLTexture | null) {
    const { gl } = this;
    gl.useProgram(program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, w, h);
    gl.uniform2f(at("size"), w, h);
    gl.bindTexture(gl.TEXTURE_2D, source);
  }

  private setUp() {
    const { gl } = this;
    this.field = makeProgram(gl, fieldShader);
    this.page = makeProgram(gl, pageShader);
    this.palette = makeTexture(gl);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, TABLE_WIDTH, TABLE_HEIGHT, 0, gl.RGBA, gl.FLOAT, this.table);
    this.smallSize = "";
  }

  private resize(w: number, h: number) {
    const { gl } = this;
    gl.deleteTexture(this.small);
    gl.deleteFramebuffer(this.target);
    this.small = makeTexture(gl);
    // Ten bits a colour: always available, and enough once dithered.
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGB10_A2, w, h);
    this.target = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.small, 0);
    this.smallSize = `${w} ${h}`;
  }
}

function makeTexture(gl: WebGL2RenderingContext) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

function makeProgram(gl: WebGL2RenderingContext, fragment: string): Program {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  const found = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    at(name) {
      if (!found.has(name)) found.set(name, gl.getUniformLocation(program, name));
      return found.get(name)!;
    },
  };
}
