/* low-power 2026-12-21: weak Android phones, or any touch device whose frames stay slow, take the light path:
   the shaders give way to their stills and the costly blurs and endless animations stop. iPhones and computers are unchanged. */
(() => {
  const root = document.documentElement, nav = navigator, mem = nav.deviceMemory || 8, cores = nav.hardwareConcurrency || 8;
  const coarse = matchMedia('(pointer: coarse)').matches, android = /Android/i.test(nav.userAgent);
  let low = android && (mem <= 4 || cores <= 4);
  try { if (localStorage.getItem('lowpower') === '1') low = true; } catch (_) {}
  // the podcast player's frame loads a whole app; a weak phone keeps the plain link beside it instead
  const dropFrames = () => document.querySelectorAll('iframe.spot').forEach(f => f.remove());
  window.LOWPOWER = low; if (low) { root.classList.add('low-power'); dropFrames(); }
  if (low || !coarse) return;
  // a touch device whose frames keep coming slowly while it scrolls switches over, and remembers it
  let last = 0, n = 0, slow = 0, windows = 0;
  const f = t => {
    if (last && !document.hidden) { const dt = t - last; if (dt < 500) { n++; if (dt > 45) slow++; } }
    last = t;
    if (n >= 90) {
      if (slow / n > 0.5) {
        window.LOWPOWER = true; root.classList.add('low-power'); dropFrames();
        try { localStorage.setItem('lowpower', '1'); } catch (_) {}
        document.dispatchEvent(new Event('lowpower')); return;
      }
      n = slow = 0; if (++windows > 60) return;
    }
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
})();
/* Live twigl "geekest (300 es)" pieces, run exactly as posted.
   The code shown on the page and its character count come from the same
   string that is compiled, so the number is always the real length.

   Performance: a canvas only renders while it is on screen, at most MAX at a
   time (the most visible ones win), at reduced resolution, and never in a
   hidden tab. prefers-reduced-motion: nothing starts and the still image stays. */
{
  const WORKS = {
    // the simulated reality -clouds- / "emptiness, your infinity"
    clouds: {
      post: 'https://x.com/YoheiNishitsuji/status/1880399305196073072',
      code: 'float i,e,g,R,s;vec3 q,p,d=vec3(FC.xy/r-.6,1);for(q.zy--;i++<99.;){e+=i/8e5;o.rgb+=hsv(.6,R+g*.3,e*i/40.);s=4.;p=q+=d*e*R*.2;g+=p.y/s;p=vec3((R=length(p))-.5+sin(t)*.02,exp2(mod(-p.z,s)/R)-.2,p);for(e=--p.y;s<1e3;s+=s)e+=.03-abs(dot(sin(p.yzx*s),cos(p.xzz*s))/s*.6);}'
    },
    // macroscopic microscope
    microscope: {
      post: 'https://x.com/YoheiNishitsuji/status/1880561598982668452',
      code: 'float i,e,R,s;vec3 q,p,d=vec3(-FC.yx/r.y*.8*(abs(cos(t*.3)*.3+.1+.8)),1);for(q--;i++<119.;i>89.?d/=-d:d){e+=i/5e3;o+=e*e/25.;s=1.;p=q+=d*e*R*.16;p=vec3(log2(R=length(p))-2.-t*.3,-p.z/R,atan(p.x,p.y));for(e=--p.y;s<1e5;s+=s)e+=cos(dot(cos(p.zyy*s),cos(p.xyx*s)))/s;}'
    },
    // the simulated reality -sky-
    sky: {
      post: 'https://x.com/YoheiNishitsuji/status/1999814369925046474',
      code: 'for(float i,g,e,s;++i<99.;o.rgb+=.01-hsv(.1,g*.016-e*.3,s/2e2)){vec3 p=vec3((FC.xy-.5*r)/r.y*5.+vec2(0,9),g)*rotate3D(-1.1-cos(t*.15)*.1,vec3(1,11.+sin(t)*.15,-1.5));s=2.;for(int i;i++<19;p=vec3(.08,4,-1)-abs(abs(p)*e-vec3(3,4,3)))s*=e=7.1/dot(p,p*.51);g+=p.y/s;s=log2(s)/exp(e);}'
    },
    // the simulated reality -ocean-
    ocean: {
      post: 'https://x.com/YoheiNishitsuji/status/1965760241754312833',
      code: 'for(float e,i,a,g,h;i++<99.;){vec3 p=vec3((FC.xy-r)/r*g+3.,g);p.zx*=rotate2D(a);e=p.y;h=e;for(a=.8;a>.01;a*=.8)p.xz*=rotate2D(4.),e-=exp(sin(p.z/a+t)-3.)*a,h+=abs(dot(sin(p.zx/a*.3)*a,r/r));g+=e=min(e,h*.4-1.);o.rgb+=.01-.04/exp(max(s,e)*8e3)/h*hsv(g/i*.5,.16*h,1.);}'
    },
    // the Buddha
    buddha: {
      post: 'https://x.com/YoheiNishitsuji/status/1684876902962761729',
      code: 'float i,e,R,s;vec3 q,p,d=vec3(FC.xy/r.x*.7+vec2(-.35,1.22),1.5);for(q.zy--;i++<76.;){e+=i/5e6;o.rgb+=hsv(.6,p.x+t,e/75.);s=3.;p=q+=d*e*R*.1;p=vec3(log2(R=length(p))-t,exp2(R-p.z/R),t-atan(p.xy,.02-p.yx)*2.);for(e=--p.y;s<1e2;s+=s)e+=dot(cos(p*s),sin(p.xyx*s))/s*.8;}'
    },
    // ocean ball
    oceanball: {
      post: 'https://x.com/YoheiNishitsuji/status/1847182074865754443',
      code: 'float i,e,R,s;vec3 q,p,d=vec3(FC.xy/r+vec2(-.5,.3),1);for(q.zy--;i++<119.;){o.rgb+=hsv(-p.y,R*p.y,min(R*e*s-q.z,R)/9.);s=1.;p=q+=d*e*R*.22;p=vec3(log2(R=length(p))-t,exp(-p.z/R)+R,atan(p.y,p.x)*s);for(e=--p.y;s<9e2;s+=s)e+=dot(sin(p.yzx*s),.4+cos(p.yxy*s+t))/s*.2;}'
    },
    // electric microscope
    electric: {
      post: 'https://x.com/YoheiNishitsuji/status/1923362809569837131',
      code: 'for(float i,g,e,s;++i<99.;){vec3 p=vec3((FC.xy-.5*r)/r.y*4.+vec2(0,1),g-6.)*rotate3D(3.,vec3(0,9,-3));p.xz*=rotate2D(t*.3);s=6.;for(int i;i++<12;p=vec3(0,4.03,-1)-abs(abs(p)*e-vec3(3,4,3)))s*=e=7.5/dot(p,p*.47);g+=p.y*p.y/s*.3;s=log2(s)-g*.8;o.rgb+=hsv(.5,.1,s/7e2);}'
    },
    // untitled, Dec 18, 2026 (#つぶやきGLSL)
    spiral: {
      post: 'https://x.com/YoheiNishitsuji/status/2133917704276865373',
      code: 'float i,e,R,s;vec3 q,p,d=vec3((FC.xy-.5*r)/r.y*.7,.6);for(q.z--;i++<99.;){o.rgb+=hsv(R/i,-e,e/1.6e1);p=q+=d*max(e,.01)*R*.3;p=vec3(log2(R=length(p))-t*.5,e=asin(-p.z/R*.99)-1.,atan(p.x,p.y)*2.5-t*.5);for(s=2.;s<1e3/(i*.3);s+=s)e+=abs(dot(sin(p.xx*s),cos(p.zx*s)))/s;}'
    },
    // highlight 01: Sierpinski Tetrahedrons, 2026-09-12
    hl01: {
      post: 'https://x.com/YoheiNishitsuji/status/2098603831944945735',
      code: 'float i,g,e,R;vec3 p;for(;++i<99.;){p=vec3((FC.xy*2.-r)/r.y*2.,g-2.)*rotate3D(t*.5+1.,vec3(0,1,0));R=.9;for(int j;j++<12;)p.xy-=min(p.x+p.y,0.),p.xz-=min(p.x+p.z,0.),p.yz-=min(p.y+p.z,0.),p=p*2.-1.,R*=2.;g+=e=.5*length(p)/R-5e-4;if(e<.0005)break;}o+=exp(-i*.04)*2.;'
    },
    // highlight 02: untitled, 2026-09-04
    hl02: {
      post: 'https://x.com/YoheiNishitsuji/status/2095866975440589126',
      code: 'for(float i,e,g;i++<1e2;){vec3 p=vec3((FC.xy-r*.5)/r.y*g,g-4.3);p.zy*=rotate2D(t*.2);for(int j;j++<7;)p*=rotate3D(1.57,vec3(1,1.5*smoothstep(-1.,1.,sin(t*.4))-.5,0)),p=abs(p+p)-2.;g+=e=(length(vec2(length(p.xz)-2.,(p.y-p.x)*.7))-.6)/8e2;o+=exp(-e*2e3)/4e1;}'
    },
    // highlight 03: untitled, 2026-08-28
    hl03: {
      post: 'https://x.com/YoheiNishitsuji/status/2093448531839492237',
      code: 'for(float i=0.,z=0.,d=0.,s=0.;i+++z<1e2;){vec3 q=z*normalize(vec3(FC.xy*2.-r,r.y));q.z+=t*4.;q.xy*=rotate2D(q.z*.1);for(s=1.;s<32.;s/=.5)q+=(abs(cos(q.yzx*s))-.68)/s;z+=d=.005+abs((length(q.yx)-6.)*q.x)/8.;o.rgb+=hsv(.3+sin(q.x)*.2,.5,.2)*exp(-z*.1)/d;}o=tanh(o/2e2);'
    },
    // highlight 04: untitled, 2026-04-17
    hl04: {
      post: 'https://x.com/YoheiNishitsuji/status/2045125128141389965',
      code: 'for(float i,g,e,s;++i<18.;){vec3 p=vec3((FC.xy*2.-r)/r.y*(9.+cos(t*.5)*3.),g+.2)*rotate3D(t*.5,vec3(-4,sin(t)+7.,0));s=1.;for(int i;i++<9;p=vec3(1.5,4,3)-abs(abs(p)*e-vec3(1,1.2,3)))s*=e=max(.95,9./dot(p,p));g+=mod(length(p.yy),p.y)/s*.5;o.rgb+=hsv(.59,.4-g,s/4e3);}'
    },
    // highlight 05: untitled, 2026-03-20
    hl05: {
      post: 'https://x.com/YoheiNishitsuji/status/2034978261709562178',
      code: 'for(float i,g,e,s;++i<65.;){vec3 p=vec3((FC.xy-.5*r)/r.x*.5+vec2(0,1.3),g-1.);p.zx*=rotate2D(t*.5+1.);s=1.8;for(int i;i++<18;p=vec3(0,4,.7)-abs(abs(p)*e-vec3(2.3,3.98+e*.12,4)))s*=e=5.4/dot(p,p*.5);g+=p.y/s;s=log2(s)+g*g;o.rgb+=.016-hsv(.25/p.y,p.z*.1,s/1e3);}'
    },
    // highlight 06: untitled, 2026-02-28
    hl06: {
      post: 'https://x.com/YoheiNishitsuji/status/2027634722348929256',
      code: 'float i,e,R,s;vec3 q,p,d=vec3((FC.xy-.5*r)/r,.7);for(q.z--;i++<99.;){o.rgb+=hsv(.6,e*.4+p.y,e/3e1);p=q+=d*max(e,.01)*R*.14;p.xy*=rotate2D(.8);p=vec3(log2(R=length(p))-t,e=-p.z/R-.8,atan(p.x*.08,p.y)-t*.2);for(s=1.;s<1e3;s+=s)e+=abs(dot(sin(p.yzx*s),cos(p.yyz*s)))/s;}'
    },
    // highlight 07: untitled, 2026-01-23
    hl07: {
      post: 'https://x.com/YoheiNishitsuji/status/2014684548005515690',
      code: 'float i,e,R,s;vec3 q,p,d=vec3(FC.xy/r*.6+vec2(-.3,.7),1);for(q.zy--;i++<99.;){o.rgb+=.02-hsv(R-.55,.6,min(e,d.y)/14.);s=5.,p=q+=d*e*R*.1;p=vec3(log2(R=length(p))-t*.5,exp(R-p.z/R*.1),atan(p.y,p.x)*3.-t*.5);for(e=--p.y;s<8e2;s+=s)e+=dot(sin(p.xz*s),sin(p.xx*s+.5))/s;}'
    },
    // highlight 08: untitled, 2025-11-07
    hl08: {
      post: 'https://x.com/YoheiNishitsuji/status/1986780675169808394',
      code: 'float i,e,R,s;vec3 q,p,d=vec3(FC.xy/r-.5,.2);for(q.yz--;i++<99.;){o.rgb+=hsv(.6+e,.4,min(e*s*e/.01,.3-e)/9.);s=1.;p=q+=d*e*R*.3;p=vec3(log2(R=length(p))-t*.3,exp(-p.z/R+.5),atan(p.x,p.y)-t*.3)-1.5;for(e=--p.y;s<1e3;s+=s)e+=-abs(dot(cos(p.zxy*s),.2-sin(p*s)))/s*.24;}'
    },
    // highlight 09: untitled, 2025-07-06
    hl09: {
      post: 'https://x.com/YoheiNishitsuji/status/1941724199598625065',
      code: 'float i,e,g,R,s;vec3 q,p,d=vec3((FC.xy*2.-r)/r+vec2(0,1),1);for(q.zy--;i++<99.;){e+=i/9e9;o.rgb+=hsv(e,sin(g),min(e*i,.02));s=3.;p=q+=d*e*R*.35+1e-5;g+=p.y/s;p=vec3(log2(R=length(p))+t*.2,exp(mod(-p.z,s)/R-.4),p);for(e=--p.y;s<6e3;s+=s)e+=-abs(dot(sin(p.xz*s),cos(p.zy*s))/s*.4);}'
    },
    // highlight 10: untitled, 2025-03-08
    hl10: {
      post: 'https://x.com/YoheiNishitsuji/status/1898392319386366065',
      code: 'float i,e,R,s;vec3 q,p,d=vec3(FC.xy/r-vec2(.6,.5),.7);for(q.zx--;i++<99.;){o.rgb+=hsv(.1,.2,min(e*s,.7-e)/35.);s=1.;p=q+=d*e*R*.1;p=vec3(log2(R=length(p))-t,exp(1.-p.z/R),atan(p.y,p.x)+cos(t)*.2);for(e=--p.y;s<3e2;s+=s)e+=sin(dot(sin(p.zxy*s)-.5,1.-cos(p.yxz*s)))/s;}'
    },
    // highlight 11: mother sponge, 2024-12-27
    hl11: {
      post: 'https://x.com/YoheiNishitsuji/status/1872553003372228802',
      code: 'float i,e,R,s;vec3 q,p,d=vec3(FC.xy/r*.4+vec2(-.2,.8),1);for(q.zy--;i++<90.;){o.rgb+=hsv(.5-p.y,e,min(e*s-q.z,R)/7.);s=3.;p=q+=d*e*R*.2;p=vec3(log2(R=length(p)),exp(-p.z/R)+R,atan(p.y,p.x)*s-t);for(e=--p.y;s<5e2;s+=s)e+=dot(sin(p.xz*s),.9+sin(p.yx*s+t)*1.3)/s*.3;}'
    },
    // highlight 12: untitled, 2024-12-27
    hl12: {
      post: 'https://x.com/YoheiNishitsuji/status/1872553006698582378',
      code: 'float i,e,R,s;vec3 q,p,d=vec3(FC.xy/r-vec2(.5,-.6),.4);for(q.yz--;i++<119.;){o.rgb+=hsv(.6-e,.3,min(e*s,.4-e)/25.);s=2.;p=q+=d*e*R*.3;p=vec3(log(R=length(p))-t*.5,exp(-p.z/R+.5),atan(p.x,p.y));for(e=--p.y;s<2e3;s+=s)e+=-abs(dot(cos(p.zxy*s),.2-sin(p*s)))/s*.4;}'
    },
    // highlight 13: untitled, 2024-10-13
    hl13: {
      post: 'https://x.com/YoheiNishitsuji/status/1845399887107719359',
      code: 'float i,e,R,s;vec3 q,p,d=vec3(FC.xy/r-vec2(.5-cos(t)*.04,-.5),.4);for(q.yz--;i++<99.;){o+=min(e*s,.8-e)/50.;s=1.;p=q+=d*e*R*.4-e;p=vec3(log(R=length(p))-t,exp(-p.z/R+.6),atan(p.x,p.y));for(e=--p.y;s<9e2;s+=s)e+=.06-abs(dot(cos(p.zxy*s),.22-cos(p*s)))/s*.3;}'
    },
    // highlight 14: untitled, 2024-05-31
    hl14: {
      post: 'https://x.com/YoheiNishitsuji/status/1796435007873151189',
      code: 'for(float i,g,e,s;++i<60.;o.rgb+=hsv(.1,e*.4,s/2e3)){vec3 p=vec3((FC.xy-.5*r)/r.y*1.5*(cos(t*.5)*.5+1.5),g-.6);p.zy*=rotate2D(t*.5);s=1.;for(int i;i++<15;p=vec3(3,5,1)-abs(abs(p)*e-vec3(4,2,2)))s*=e=max(1.005,8./dot(p,p));g+=mod(length(p.zx),p.y)/s;s=log(s)/g;}'
    }
  };
  // the newest posts (up to three, newest first), from js/latest.js (written by the latest-shader workflow
  // from posts on X); each is the work x<post id>, and window.SHADER_LATEST_KEYS lists them in order
  const LATEST = [].concat(window.SHADER_LATEST || []).filter(e => e && typeof e.code === 'string' && /^\d+$/.test(e.id)
    && e.post === 'https://x.com/YoheiNishitsuji/status/' + e.id);
  LATEST.forEach(e => { WORKS['x' + e.id] = { post: e.post, code: e.code }; });
  window.SHADER_LATEST_KEYS = LATEST.map(e => 'x' + e.id);
  window.SHADER_WORKS = WORKS;
  // the frame each piece was posted in (width / height, from the videos on X); others are 16:9
  window.SHADER_AR = { hl01: 1, hl02: 1, hl03: 1, hl04: 1, hl05: 1, hl06: 1, hl07: 566 / 365, hl08: 1, hl09: 1,
    hl10: 4 / 3, hl11: 2, hl12: 1, hl13: 1, hl14: 1 };

  // twigl geekest (300 es) environment, as twigl builds it: FC, r, m, t, f, s, b,
  // and twigl's helper chunk (noise, hsv, rotate2D, rotate3D, PI), copied from
  // twigl's src/shader_snippet/noise.glsl (MIT, doxas; noise by Ashima Arts, MIT).
  // s (sound) and m (mouse) stay 0, as in twigl with sound off and no mouse.
  const ENV = `//
// Description : Array and textureless GLSL 2D simplex noise function.
//      Author : Ian McEwan, Ashima Arts.
//  Maintainer : stegu
//     Lastmod : 20110822 (ijm)
//     License : Copyright (C) 2011 Ashima Arts. All rights reserved.
//               Distributed under the MIT License. See LICENSE file.
//               https://github.com/ashima/webgl-noise
//               https://github.com/stegu/webgl-noise
//

// (sqrt(5) - 1)/4 = F4, used once below
#define F4 0.309016994374947451
float mod289(float x){return x - floor(x * (1.0 / 289.0)) * 289.0;}
vec2  mod289(vec2 x) {return x - floor(x * (1.0 / 289.0)) * 289.0;}
vec3  mod289(vec3 x) {return x - floor(x * (1.0 / 289.0)) * 289.0;}
vec4  mod289(vec4 x) {return x - floor(x * (1.0 / 289.0)) * 289.0;}
float permute(float x){return mod289(((x*34.0)+1.0)*x);}
vec3  permute(vec3 x) {return mod289(((x*34.0)+1.0)*x);}
vec4  permute(vec4 x) {return mod289(((x*34.0)+1.0)*x);}
float taylorInvSqrt(float r){return 1.79284291400159 - 0.85373472095314 * r;}
vec4  taylorInvSqrt(vec4 r) {return 1.79284291400159 - 0.85373472095314 * r;}
float snoise2D(vec2 v){
  const vec4 C = vec4(0.211324865405187,  // (3.0-sqrt(3.0))/6.0
                      0.366025403784439,  // 0.5*(sqrt(3.0)-1.0)
                     -0.577350269189626,  // -1.0 + 2.0 * C.x
                      0.024390243902439); // 1.0 / 41.0
  // First corner
  vec2 i  = floor(v + dot(v, C.yy) );
  vec2 x0 = v -   i + dot(i, C.xx);

  // Other corners
  vec2 i1;
  //i1.x = step( x0.y, x0.x ); // x0.x > x0.y ? 1.0 : 0.0
  //i1.y = 1.0 - i1.x;
  i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  // x0 = x0 - 0.0 + 0.0 * C.xx ;
  // x1 = x0 - i1 + 1.0 * C.xx ;
  // x2 = x0 - 1.0 + 2.0 * C.xx ;
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;

  // Permutations
  i = mod289(i); // Avoid truncation effects in permutation
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0 )) + i.x + vec3(0.0, i1.x, 1.0 ));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m * m;
  m = m * m;

  // Gradients: 41 points uniformly over a line, mapped onto a diamond.
  // The ring size 17*17 = 289 is close to a multiple of 41 (41*7 = 287)

  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;

  // Normalise gradients implicitly by scaling m
  // Approximation of: m *= inversesqrt( a0*a0 + h*h );
  m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );

  // Compute final noise value at P
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
float snoise3D(vec3 v){
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  // First corner
  vec3 i  = floor(v + dot(v, C.yyy) );
  vec3 x0 =   v - i + dot(i, C.xxx) ;

  // Other corners
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min( g.xyz, l.zxy );
  vec3 i2 = max( g.xyz, l.zxy );

  //   x0 = x0 - 0.0 + 0.0 * C.xxx;
  //   x1 = x0 - i1  + 1.0 * C.xxx;
  //   x2 = x0 - i2  + 2.0 * C.xxx;
  //   x3 = x0 - 1.0 + 3.0 * C.xxx;
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy; // 2.0*C.x = 1/3 = C.y
  vec3 x3 = x0 - D.yyy;      // -1.0+3.0*C.x = -0.5 = -D.y

  // Permutations
  i = mod289(i);
  vec4 p = permute( permute( permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0 ))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));

  // Gradients: 7x7 points over a square, mapped onto an octahedron.
  // The ring size 17*17 = 289 is close to a multiple of 49 (49*6 = 294)
  float n_ = 0.142857142857; // 1.0/7.0
  vec3  ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);  //  mod(p,7*7)

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_ );    // mod(j,N)

  vec4 x = x_ *ns.x + ns.yyyy;
  vec4 y = y_ *ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4( x.xy, y.xy );
  vec4 b1 = vec4( x.zw, y.zw );

  //vec4 s0 = vec4(lessThan(b0,0.0))*2.0 - 1.0;
  //vec4 s1 = vec4(lessThan(b1,0.0))*2.0 - 1.0;
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;

  vec3 p0 = vec3(a0.xy,h.x);
  vec3 p1 = vec3(a0.zw,h.y);
  vec3 p2 = vec3(a1.xy,h.z);
  vec3 p3 = vec3(a1.zw,h.w);

  //Normalise gradients
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  // Mix final noise value
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3) ) );
}
vec4 grad4(float j, vec4 ip){
  const vec4 ones = vec4(1.0, 1.0, 1.0, -1.0);
  vec4 p,s;

  p.xyz = floor( fract (vec3(j) * ip.xyz) * 7.0) * ip.z - 1.0;
  p.w = 1.5 - dot(abs(p.xyz), ones.xyz);
  s = vec4(lessThan(p, vec4(0.0)));
  p.xyz = p.xyz + (s.xyz*2.0 - 1.0) * s.www;

  return p;
}
float snoise4D(vec4 v){
  const vec4  C = vec4( 0.138196601125011,  // (5 - sqrt(5))/20  G4
                        0.276393202250021,  // 2 * G4
                        0.414589803375032,  // 3 * G4
                       -0.447213595499958); // -1 + 4 * G4

  // First corner
  vec4 i  = floor(v + dot(v, vec4(F4)) );
  vec4 x0 = v -   i + dot(i, C.xxxx);

  // Other corners

  // Rank sorting originally contributed by Bill Licea-Kane, AMD (formerly ATI)
  vec4 i0;
  vec3 isX = step( x0.yzw, x0.xxx );
  vec3 isYZ = step( x0.zww, x0.yyz );
  //  i0.x = dot( isX, vec3( 1.0 ) );
  i0.x = isX.x + isX.y + isX.z;
  i0.yzw = 1.0 - isX;
  //  i0.y += dot( isYZ.xy, vec2( 1.0 ) );
  i0.y += isYZ.x + isYZ.y;
  i0.zw += 1.0 - isYZ.xy;
  i0.z += isYZ.z;
  i0.w += 1.0 - isYZ.z;

  // i0 now contains the unique values 0,1,2,3 in each channel
  vec4 i3 = clamp( i0, 0.0, 1.0 );
  vec4 i2 = clamp( i0-1.0, 0.0, 1.0 );
  vec4 i1 = clamp( i0-2.0, 0.0, 1.0 );

  //  x0 = x0 - 0.0 + 0.0 * C.xxxx
  //  x1 = x0 - i1  + 1.0 * C.xxxx
  //  x2 = x0 - i2  + 2.0 * C.xxxx
  //  x3 = x0 - i3  + 3.0 * C.xxxx
  //  x4 = x0 - 1.0 + 4.0 * C.xxxx
  vec4 x1 = x0 - i1 + C.xxxx;
  vec4 x2 = x0 - i2 + C.yyyy;
  vec4 x3 = x0 - i3 + C.zzzz;
  vec4 x4 = x0 + C.wwww;

  // Permutations
  i = mod289(i);
  float j0 = permute( permute( permute( permute(i.w) + i.z) + i.y) + i.x);
  vec4 j1 = permute( permute( permute( permute (
             i.w + vec4(i1.w, i2.w, i3.w, 1.0 ))
           + i.z + vec4(i1.z, i2.z, i3.z, 1.0 ))
           + i.y + vec4(i1.y, i2.y, i3.y, 1.0 ))
           + i.x + vec4(i1.x, i2.x, i3.x, 1.0 ));

  // Gradients: 7x7x6 points over a cube, mapped onto a 4-cross polytope
  // 7*7*6 = 294, which is close to the ring size 17*17 = 289.
  vec4 ip = vec4(1.0/294.0, 1.0/49.0, 1.0/7.0, 0.0) ;

  vec4 p0 = grad4(j0,   ip);
  vec4 p1 = grad4(j1.x, ip);
  vec4 p2 = grad4(j1.y, ip);
  vec4 p3 = grad4(j1.z, ip);
  vec4 p4 = grad4(j1.w, ip);

  // Normalise gradients
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;
  p4 *= taylorInvSqrt(dot(p4,p4));

  // Mix contributions from the five corners
  vec3 m0 = max(0.6 - vec3(dot(x0,x0), dot(x1,x1), dot(x2,x2)), 0.0);
  vec2 m1 = max(0.6 - vec2(dot(x3,x3), dot(x4,x4)            ), 0.0);
  m0 = m0 * m0;
  m1 = m1 * m1;
  return 49.0 * ( dot(m0*m0, vec3( dot( p0, x0 ), dot( p1, x1 ), dot( p2, x2 )))
                + dot(m1*m1, vec2( dot( p3, x3 ), dot( p4, x4 ) ) ) ) ;
}
float fsnoise      (vec2 c){return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);}
float fsnoiseDigits(vec2 c){return fract(sin(dot(c, vec2(0.129898, 0.78233))) * 437.585453);}
vec3 hsv(float h, float s, float v){
    vec4 t = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(vec3(h) + t.xyz) * 6.0 - vec3(t.w));
    return v * mix(vec3(t.x), clamp(p - vec3(t.x), 0.0, 1.0), s);
}
mat2 rotate2D(float r){
    return mat2(cos(r), sin(r), -sin(r), cos(r));
}
mat3 rotate3D(float angle, vec3 axis){
    vec3 a = normalize(axis);
    float s = sin(angle);
    float c = cos(angle);
    float r = 1.0 - c;
    return mat3(
        a.x * a.x * r + c,
        a.y * a.x * r + a.z * s,
        a.z * a.x * r - a.y * s,
        a.x * a.y * r - a.z * s,
        a.y * a.y * r + c,
        a.z * a.y * r + a.x * s,
        a.x * a.z * r + a.y * s,
        a.y * a.z * r - a.x * s,
        a.z * a.z * r + c
    );
}
const float PI = 3.141592653589793;
const float PI2 = PI * 2.0;`;
  const wrap = code => `#version 300 es
#define FC gl_FragCoord
precision highp float;uniform vec2 r;uniform vec2 m;uniform float t;uniform float f;uniform float s;uniform sampler2D b;
${ENV}
out vec4 outColor;
void main(){
  vec4 o=vec4(0,0,0,1);
  ${code}
  outColor=vec4(o.rgb,1);
}`;
  window.SHADER_WRAP = wrap;
  const VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}';
  // phones and weak devices: one live canvas at a time, at a lower pixel ratio (phones 2026-12-21)
  const small = matchMedia('(pointer: coarse)').matches || matchMedia('(max-width: 760px)').matches;
  const MAX = 1;   // one small work live at a time on every device (desktop 2026-12-21)
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const all = [];

  function make(cv) {
    const w = WORKS[cv.dataset.shader];
    if (!w || still || window.LOWPOWER) return null;
    const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: true });
    if (!gl) return null;
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, wrap(w.code));
    if (!vs || !fs) return null;
    const pr = gl.createProgram();
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't');
    // Full resolution: CSS size x pixel ratio (capped at 2). Lowered only when measured
    // frames are slow, never below 0.75 of that. (data-scale is ignored: it was a
    // leftover that rendered at under half resolution.)
    let scale = 1, acc = 0, n = 0;
    const s = { cv, ratio: 0, paused: false, running: false, raf: 0, clock: 0, last: 0 };
    const size = () => {
      const k = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5) * scale;
      const W = Math.max(1, Math.round(cv.clientWidth * k)), H = Math.max(1, Math.round(cv.clientHeight * k));
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
    };
    const frame = now => {
      s.raf = 0;
      const dt = now - s.last;
      s.clock += Math.min(dt, 100) / 1000; s.last = now;
      if (dt < 400) { acc += dt; n++; if (n >= 30) { const avg = acc / n; acc = n = 0; if (avg > 45 && scale > (small ? 0.5 : 0.75)) scale = Math.max(small ? 0.5 : 0.75, scale * 0.9); else if (avg < 24 && scale < 1) scale = Math.min(1, scale / 0.9); } }
      size();
      gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, s.clock);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      cv.classList.add('on');
      if (s.running) s.raf = requestAnimationFrame(frame);
    };
    s.start = () => { if (s.running) return; s.running = true; s.last = performance.now(); s.raf = requestAnimationFrame(frame); };
    s.stop = () => { s.running = false; if (s.raf) cancelAnimationFrame(s.raf); s.raf = 0; };
    const btn = cv.parentElement.querySelector('[data-toggle]');
    if (btn) {
      btn.hidden = false;
      btn.addEventListener('click', () => {
        s.paused = !s.paused;
        btn.textContent = s.paused ? btn.dataset.play : btn.dataset.pause;
        btn.setAttribute('aria-pressed', String(s.paused));
        schedule();
      });
    }
    return s;
  }

  function schedule() {
    const want = all.filter(s => s.ratio > 0.15 && !s.paused && !document.hidden)
      .sort((a, b) => b.ratio - a.ratio).slice(0, MAX);
    all.forEach(s => want.includes(s) ? s.start() : s.stop());
  }

  // code + live character count for every [data-code] panel
  document.querySelectorAll('[data-code]').forEach(el => {
    const w = WORKS[el.dataset.code];
    if (!w) return;
    const pre = el.querySelector('pre'), n = el.querySelector('.count'), copy = el.querySelector('button.copy');
    if (pre) pre.textContent = w.code;
    if (n) n.textContent = [...w.code].length;
    if (copy) copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(w.code); copy.textContent = copy.dataset.done; }
      catch { copy.textContent = copy.dataset.fail; }
      setTimeout(() => { copy.textContent = copy.dataset.label; }, 1800);
    });
  });

  const seen = new IntersectionObserver(es => {
    es.forEach(e => { const s = all.find(x => x.cv === e.target); if (s) s.ratio = e.isIntersecting ? e.intersectionRatio : 0; });
    schedule();
  }, { threshold: [0, .15, .3, .5, .75, 1] });
  document.querySelectorAll('canvas[data-shader]').forEach(cv => {
    const s = make(cv);
    if (s) { all.push(s); seen.observe(cv); }
  });
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('lowpower', () => all.forEach(s => { s.paused = true; s.stop(); }));
}
