// Staggered city blocks, roof silhouettes and lit windows reflected across the quay.
vec3 field(vec2 p,vec2 wind,float key){
  vec2 aspect=size/min(size.x,size.y);
  vec2 uv=p/aspect+.5;
  float horizon=ctrl[3]*.01,water=max(0.,uv.y-horizon);
  float ripple=noise(vec2(p.x*9.,p.y*279.))-.5;
  float fine=noise(vec2(p.x*52.,p.y*412.))-.5;
  vec2 q=uv;
  if(water>0.){
    q.y=horizon-water*.94+.013*fine;
    q.x+=(ripple*.08+fine*.035)*(.17+3.*water);
  }
  float t=q.y/horizon;
  vec3 sky=ramp(.09+.879*t+.025*noise(q*vec2(3.,24.)));
  vec2 sun=(q-vec2(.615+.085*cos(key),horizon*.48))*aspect;
  float r=.035+.00183*ctrl[4];
  float d=length(sun)-r;
  sky+=ramp(1.)*.33*exp(-abs(d)*6.);
  sky=mix(sky,vec3(1.,.91,.68),1.-smoothstep(0.,.002,d));
  vec3 col=sky;
  for(int i=0;i<4;i++){
    float depth=float(i)/3.;
    float n=ctrl[1]*(1.45-.75*depth);
    float x=q.x*n+float(i)*3.367+key;
    int id=int(floor(x));
    float centre=abs(fract(x)-.5);
    float a=randomAt(ivec2(id,i*13+1)),b=randomAt(ivec2(id,i*7+45));
    float h=(.11+.7*a*a)*(.27+ctrl[0]*.0078)*(.79-.41*depth);
    float roof=horizon-h-.05*(1.-depth);
    float w=.285+.209*b;
    float y=q.y-roof;
    bool spire=ctrl[6]>1.5||(ctrl[6]<.5&&a>.59);
    float extra=spire?(centre<w*.06?.079:centre<w*.53?.035:centre<w*.77?.016:0.):0.;
    float edge=max((centre-w)/n,-y-extra);
    float aa=.9/size.y+.019*softness;
    vec3 wall=ramp(.37*(1.-depth)+.037*b)*(.71+.19*b);
    if(fract(x)>.5+w*.39)wall*=.68;
    wall=mix(wall,sky,.009*ctrl[7]*(1.-depth)*.8);
    vec2 panes=vec2(fract(x)*8.,y*75.);
    ivec2 address=ivec2(id*9+int(panes.x),int(panes.y)+i*89);
    float on=randomAt(address);
    float lit=step(.985-.0043*ctrl[2],on)*step(.01,y)*step(centre,w*.84);
    vec2 frame=abs(fract(panes)-.5);
    float grid=(1.-smoothstep(.16,.27,frame.x))*(1.-smoothstep(.075,.19,frame.y));
    wall+=ramp(.79+.21*on)*grid*lit*(.55+.37*depth);
    col=mix(col,wall,1.-smoothstep(-aa,aa,edge));
  }
  if(water>0.){
    col=mix(ramp(.026+.105*water),col,ctrl[5]*.0095*exp(-2.7*water));
    col+=ramp(.6)*(.13*ripple+.07*fine);
  }
  return col+.027*(randomAt(ivec2(gl_FragCoord.xy))-.5);
}
