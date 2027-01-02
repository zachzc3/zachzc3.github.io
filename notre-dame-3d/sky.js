import * as THREE from 'three';

// One shader paints the sky, the sun glow, the clouds and (below the horizon) the ground haze.
// The same shader lights the scene through the environment map, so reflections, fog and sky always agree.
export function makeSky(clouds) {
  clouds.wrapS = THREE.RepeatWrapping; clouds.wrapT = THREE.ClampToEdgeWrapping; clouds.generateMipmaps = false; clouds.minFilter = THREE.LinearFilter; clouds.needsUpdate = true;
  const uniforms = {
    uSun: { value: new THREE.Vector3(0.5, 0.5, 0.5).normalize() },
    uSunCol: { value: new THREE.Color(1, 0.9, 0.75) },
    uZenith: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uGlow: { value: new THREE.Color() },
    uGround: { value: new THREE.Color() },
    uNight: { value: 0 },
    tClouds: { value: clouds },
    uGain: { value: 1 },
  };
  const vertexShader = `
    varying vec3 vDir;
    void main() {
      vDir = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`;
  const fragmentShader = `
    uniform vec3 uSun, uSunCol, uZenith, uHorizon, uGlow, uGround;
    uniform float uNight, uGain; uniform sampler2D tClouds;
    varying vec3 vDir;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec3 d = normalize(vDir);
      float up = max(d.y, 0.);
      float sd = max(dot(d, uSun), 0.);
      vec3 col = mix(uHorizon, uZenith, 1. - exp(-up * 3.6));
      col += uGlow * (pow(sd, 6.) * .35 + pow(sd, 48.) * .5) * (1. - uNight * .7);
      col += uSunCol * (smoothstep(.99965, .99985, sd) * 14. + pow(sd, 900.) * 1.6) * step(0., d.y) * (1. - uNight);
      if (d.y > .0) {
        // photographed clouds, turned so the sun in the photo sits over the real one, then relit for the hour
        float az = atan(d.z, d.x) - atan(uSun.z, uSun.x);
        vec4 ph = texture2D(tClouds, vec2(fract(az / 6.28318530718 + .5935), 1. - acos(clamp(d.y, -1., 1.)) / 1.57079632679));
        float dens = ph.g * smoothstep(.0, .05, d.y), b = ph.r * ph.r * 1.15;
        vec3 lit = uSunCol * 1.05 + uZenith * .45, dark = mix(uHorizon, uZenith, .35) * .55 + uSunCol * .10;
        vec3 cc = mix(dark, lit, smoothstep(.28, 1.05, b));
        cc += uSunCol * pow(sd, 8.) * .5 * (1. - uNight);
        cc = mix(cc, uHorizon, exp(-d.y * 9.) * .7);
        col = mix(col, cc, dens);
        // stars
        vec3 sp = floor(d * 520.); float st = step(.9990, hash(sp.xy + sp.z * 17.3));
        col += st * uNight * (1. - dens) * vec3(.34, .37, .46) * smoothstep(.05, .4, d.y);
      }
      col = mix(col, uGround, smoothstep(0., -.10, d.y));
      gl_FragColor = vec4(col * uGain, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const mk = extra => new THREE.ShaderMaterial({ uniforms: { ...uniforms, ...extra }, vertexShader, fragmentShader, side: THREE.BackSide, depthWrite: false, fog: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(12500, 48, 32), mk({}));
  mesh.renderOrder = -2; mesh.frustumCulled = false;
  // the copy used for lighting leaves out the HDR sun disc's exposure control and bounces light off the lawns
  const envGain = { value: 1 }, envGround = { value: new THREE.Color(0.10, 0.11, 0.06) };
  const envMesh = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), mk({ uGain: envGain, uGround: envGround }));
  return { mesh, envMesh, uniforms, envGain, envGround };
}
