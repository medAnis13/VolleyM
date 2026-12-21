// The painted coast is a depth-mapped Pixi mesh. Gameplay remains in court units.
function coastRenderer(view, initial, low) {
  const P = window.PIXI;
  if (!P || location.protocol === "file:" || !P.utils.isWebGLSupported())
    return null;
  const renderer = new P.Renderer({
    view,
    width: low ? 960 : 1536,
    height: low ? 540 : 864,
    antialias: false,
    powerPreference: "low-power",
  });
  const world = new P.Container();
  const quad = new P.Geometry()
    .addAttribute("aPos", [0, 0, 1, 0, 1, 1, 0, 1], 2)
    .addIndex([0, 1, 2, 0, 2, 3]);
  const shader = P.Shader.from(
    `
 attribute vec2 aPos;
 varying vec2 uv;
 void main(){ uv=aPos; gl_Position=vec4(2.*aPos.x-1.,1.-2.*aPos.y,0.,1.); }`,
    `
 precision mediump float;
 varying vec2 uv;
 uniform sampler2D coast;
 uniform vec3 cam;
 uniform float time,evening,wind,fade;
 uniform vec3 power;
 void main(){
 vec2 court=(uv-cam.xy)/cam.z;
 float side=smoothstep(.22,.47,abs(court.x-.5));
 float nearPlane=max(side,smoothstep(.49,.74,court.y));
 vec2 p=mix(uv,court,.62+.38*nearPlane);
 float clouds=(1.-smoothstep(.26,.46,p.y))*(1.-side);
 p.x+=.018*sin(time*.14)*clouds;
 float trees=side*(1.-smoothstep(.02,.53,p.y));
 p.x+=trees*(.003+.013*wind)*sin(time*2.4+p.y*11.);
 float sea=smoothstep(.52,.56,p.y)*(1.-smoothstep(.58,.65,p.y))*(1.-side);
 p.y+=.0025*sea*sin(p.y*300.+time*3.+p.x*42.);
 float heat=power.z*(1.-smoothstep(.0,.17,length((court-power.xy)*vec2(1.7,1.))));
 p.x+=heat*.008*sin(p.y*160.+time*22.);
 vec3 col=texture2D(coast,clamp(p,0.,1.)).rgb;
 float gold=smoothstep(.0,.65,evening),dusk=smoothstep(.56,1.,evening);
 vec3 tint=mix(vec3(1.),vec3(1.06,.69,.48),gold);
 tint=mix(tint,vec3(.59,.43,.75),dusk);
 col*=tint;
 col+=vec3(.33,.085,.12)*gold*(1.-smoothstep(.0,.38,abs(p.y-.4)));
 vec2 ray=p-vec2(.67,.05+evening*.34);
 float beams=pow(max(0.,sin((p.x-.67)/(.35+p.y)*37.+time*.22)),6.);
 col+=vec3(1.,.79,.42)*(.14+gold*.34)*exp(-length(ray)*4.)*(.75+.48*beams);
 col*=1.-.085*smoothstep(.71,.81,p.y)*smoothstep(.2,.8,sin(time*.5+p.x*9.+p.y*4.));
 col+=heat*vec3(.35,.08,.01);
 col=mix(col,vec3(dot(col,vec3(.3,.59,.11))),fade);
 gl_FragColor=vec4(col,1.);
 }`,
    {
      coast: P.Texture.from(initial),
      cam: new Float32Array([0, 0, 1]),
      time: 0,
      evening: 0,
      wind: 0,
      fade: 0,
      power: new Float32Array(3),
    },
  );
  world.addChild(new P.Mesh(quad, shader));
  const count = low ? 42 : 100;
  const motes = world.addChild(
    new P.ParticleContainer(count, {
      position: true,
      rotation: true,
      alpha: true,
    }),
  );
  for (let i = 0; i < count; i++) {
    const leaf = motes.addChild(new P.Sprite(P.Texture.WHITE));
    leaf.anchor.set(0.5);
    leaf.width = 2 + (i % 5);
    leaf.height = 1.6;
    leaf.tint = i % 3 ? 0xffebad : 0xff9fbe;
  }
  let lost = false;
  view.addEventListener("webglcontextlost", () => {
    lost = true;
    view.hidden = true;
  });
  const draw = (m, t, sun, w, b, fade) => {
    if (lost) return false;
    const u = shader.uniforms;
    u.cam.set([m.e / 1280, m.f / 720, m.a]);
    u.coast = P.Texture.from(painting());
    u.time = t;
    u.evening = sun;
    u.wind = w;
    u.fade = fade;
    u.power.set([
      b.x / 1280,
      b.y / 720,
      Number(!!b.magic && team[b.last].id === 1),
    ]);
    motes.children.forEach((v, i) => {
      v.x =
        ((i * 0.618 + t * 0.033 + w * 0.08 * Math.sin(i + t)) % 1) *
        renderer.width;
      v.y = (0.04 + ((i * 0.382 + t * 0.041) % 0.78)) * renderer.height;
      v.rotation = i + t * 1.6;
      v.alpha = 0.25 + 0.22 * Math.sin(t * 2 + i);
    });
    renderer.render(world);
    return true;
  };
  draw.destroy = () => renderer.destroy(false);
  return draw;
}
