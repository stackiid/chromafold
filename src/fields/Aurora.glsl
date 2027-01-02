// Folded curtains lit from the lower edge with a slow, luminous tail.
vec3 field(vec2 p,vec2 wind,float key){
  vec2 q=turn(angle)*p;
  vec3 col=ramp(.025+.105*sat(.55-p.y));
  float scale=.5+1.43*zoom;
  for(int i=0;i<3;i++){
    float f=float(i);
    float x=q.x*scale+f*.86+key+.25*detail*sin(phase+f);
    float a=sin(x*3.1+wind.x*.64);
    float edge=q.y+.13-f*.15+.19*a+.076*bend*sin(x*12.5+2.*a+wind.y);
    float beams=.62+.47*noise(vec2(x*92.+a*2.,2.+wind.y));
    float band=exp(-abs(edge)*(edge<0.?6.5:34.)/(1.+softness))*beams;
    float strength=(.64+.31*sin(x*5.3+.8*wind.y))*band;
    vec3 hue=ramp(.43+.22*f+.12*a);
    vec3 emitted=hue*strength+ramp(.99)*light(edge,54.)*strength*.47;
    col=1.-(1.-col)*(1.-emitted);
  }
  vec2 stars=p*156.;
  float intensity=randomAt(ivec2(floor(stars)));
  float point=1.-smoothstep(.035,.145,length(fract(stars)-.5));
  return col+point*smoothstep(.965,1.,intensity)*.54*(1.-softness);
}
