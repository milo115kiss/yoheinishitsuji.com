/* Written by .github/workflows/latest-shader.yml from posts on X, in the order they were sent (last sent first; the site shows them newest post first). Not edited by hand. */
window.SHADER_LATEST = [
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
},
{
"id": "2135229993773134188",
"post": "https://x.com/YoheiNishitsuji/status/2135229993773134188",
"title": "untitled",
"date": "2026-12-22",
"code": "vec3 p;for(float i,z,e,y;i++<99.;o+=exp((sin(atan(p.z,p.x)*16.)-1.1)*(p.y-y+.3)+cos(y+vec4(3,2,1,0)))/e/4e3){p=z*normalize(FC.rgb*2.-r.x);p.z+=5.;p.yx*=rotate2D(.6);y=p.y;p.y=max(y,0.);p+=sin(p.yzx*6.+y*9.+t)*(y-p.y)*.2;z+=e=.005+abs(length(p)-1.-sin(t-y)/9.)*.2;}"
}
];
