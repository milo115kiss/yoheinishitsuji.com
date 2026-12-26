/* Written by .github/workflows/latest-shader.yml from posts on X, in the order they were sent (last sent first; the site shows them newest post first). Not edited by hand. */
window.SHADER_LATEST = [
{
"id": "2136610608728649728",
"post": "https://x.com/YoheiNishitsuji/status/2136610608728649728",
"title": "untitled",
"date": "2026-12-25",
"code": "vec3 p,c=vec3(4,6,5),d=(FC.gbr*2.-r.y)/r.y;for(float i,e,s,g,v;i++<2e2;){p=g*d+vec3(3,2,-t*.5-.8);for(v=s=1.;v++<6.;p*=e)p-=round(p/c)*c,s*=e=9./dot(p,p);g+=e=abs(p.x)/s*.3+g/4e3;o+=exp(-e/g*2e3)/(1e2/s+s*g*1.)/(.03+abs(sin(log(s)*4.)));}o=tanh(o);"
},
{
"id": "2136454413459849676",
"post": "https://x.com/YoheiNishitsuji/status/2136454413459849676",
"title": "untitled",
"date": "2026-12-25",
"code": "vec2 u=(FC.xy-.5*r)/r.y,p;float i,h,a,k,f=1.;if(u.y<-.25)u.y=-.5-u.y,f=.4;for(;i++<6e2;)h=i/6e2,k=mod(i,3.),a=h*25.+t+k*2.,p=u-vec2(sin(a)*h*.25,.4-h*.65),o.rgb+=(sin(k+vec3(1,6,5))+.8)*(1.3+cos(a))*(1.+sin(i-t*3.))/dot(p,p)/3e5;u.y-=.43;o=(o+3e-4/dot(u,u))*f;"
},
{
"id": "2128844271579263355",
"post": "https://x.com/YoheiNishitsuji/status/2128844271579263355",
"title": "untitled",
"date": "2026-12-04",
"code": "for(float z,d,i,f,h;i++<1e2;z+=d){vec3 p=z*normalize(vec3(FC.xy-.5*r,r.y*.3));p.z+=t;h=.8;for(f=1.0472;f<9e1;f+=f)h+=abs(dot(sin(p.xz*f*.4+t*f+cos(p.zx*f*.4)),vec2(.45)))/f;d=.01+abs(p.y+4.-h*2.5)*.2;o.rgb+=(vec3(.05,.1,.15)+h*vec3(.08,.09,.11))/d*2e-3;}o=tanh(o*o);"
}
];
