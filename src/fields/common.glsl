#version 300 es
precision highp float;
precision highp int;
out vec4 pixel;
uniform vec2 size;
uniform uint seed;
uniform float phase;
uniform float zoom;
uniform float bend;
uniform float detail;
uniform float angle;
uniform float softness;
uniform float grain;
uniform int count;
uniform vec4 stops[8];

const float TAU=6.28318530718;
float sat(float x){return clamp(x,0.,1.);}
mat2 turn(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,-s,s,c);
}
// Integer mixing keeps high bits of the seed and small changes to it significant.
uint mixBits(uint x){
  x^=x>>16;
  x*=0x7feb352du;
  x^=x>>15;
  x*=0x846ca68bu;
  return x^(x>>16);
}
float randomAt(ivec2 p){
  return float(mixBits(uint(p.x)*0x9e3779b9u+uint(p.y)*0x85ebca6bu+seed))*(1./4294967296.);
}
float noise(vec2 p){
  ivec2 a=ivec2(floor(p));vec2 f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(randomAt(a),randomAt(a+ivec2(1,0)),f.x),
             mix(randomAt(a+ivec2(0,1)),randomAt(a+ivec2(1)),f.x),f.y);
}
float clouds(vec2 p){
  float n=0.,w=.53;
  for(int i=0;i<5;++i){
    n+=noise(p)*w;
    p=mat2(1.65,1.21,-1.21,1.65)*p+3.72;
    w*=.49;
  }
  return n;
}
vec3 ramp(float t){
  t=mix(t,.5,.3*softness);
  vec3 col=stops[0].rgb;
  for(int i=1;i<8;i++){
    if(i>=count)break;
    float u=sat((t-stops[i-1].w)/max(.0001,stops[i].w-stops[i-1].w));
    col=mix(col,stops[i].rgb,mix(u,u*u*(3.-2.*u),.43));
  }
  return col;
}
float light(float d,float k){return exp(-abs(d)*k);}
vec3 field(vec2 p,vec2 wind,float key);
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  uv.y=1.-uv.y;
  vec2 p=(uv-.5)*size/min(size.x,size.y);
  vec2 wind=vec2(cos(phase),sin(phase));
  vec3 color=field(p,wind,randomAt(ivec2(11,-7))*TAU);
  float grit=randomAt(ivec2(gl_FragCoord.xy))-.5;
  pixel=vec4(clamp(color+grit*(grain*.38+.003),0.,1.),1.);
}
