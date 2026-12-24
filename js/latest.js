/* Written by .github/workflows/latest-shader.yml from posts on X (newest first). Not edited by hand. */
window.SHADER_LATEST = [
{
"id": "2128844271579263355",
"post": "https://x.com/YoheiNishitsuji/status/2128844271579263355",
"title": "untitled",
"date": "2026-12-04",
"code": "for(float z,d,i,f,h;i++<1e2;z+=d){vec3 p=z*normalize(vec3(FC.xy-.5*r,r.y*.3));p.z+=t;h=.8;for(f=1.0472;f<9e1;f+=f)h+=abs(dot(sin(p.xz*f*.4+t*f+cos(p.zx*f*.4)),vec2(.45)))/f;d=.01+abs(p.y+4.-h*2.5)*.2;o.rgb+=(vec3(.05,.1,.15)+h*vec3(.08,.09,.11))/d*2e-3;}o=tanh(o*o);"
},
{
"id": "2135229993773134188",
"post": "https://x.com/YoheiNishitsuji/status/2135229993773134188",
"title": "untitled",
"date": "2026-12-22",
"code": "vec3 p;for(float i,z,e,y;i++<99.;o+=exp((sin(atan(p.z,p.x)*16.)-1.1)*(p.y-y+.3)+cos(y+vec4(3,2,1,0)))/e/4e3){p=z*normalize(FC.rgb*2.-r.x);p.z+=5.;p.yx*=rotate2D(.6);y=p.y;p.y=max(y,0.);p+=sin(p.yzx*6.+y*9.+t)*(y-p.y)*.2;z+=e=.005+abs(length(p)-1.-sin(t-y)/9.)*.2;}"
},
{
"id": "2133917704276865373",
"post": "https://x.com/YoheiNishitsuji/status/2133917704276865373",
"title": "untitled",
"date": "2026-12-18",
"code": "float i,e,R,s;vec3 q,p,d=vec3((FC.xy-.5*r)/r.y*.7,.6);for(q.z--;i++<99.;){o.rgb+=hsv(R/i,-e,e/1.6e1);p=q+=d*max(e,.01)*R*.3;p=vec3(log2(R=length(p))-t*.5,e=asin(-p.z/R*.99)-1.,atan(p.x,p.y)*2.5-t*.5);for(s=2.;s<1e3/(i*.3);s+=s)e+=abs(dot(sin(p.xx*s),cos(p.zx*s)))/s;}"
}
];
