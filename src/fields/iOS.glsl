// Translucent nested arcs with a local tangent highlight.
vec3 field(vec2 p,vec2 wind,float key){
  vec2 q=turn(angle)*p;
  vec3 col=ramp(.56-.38*q.y+.22*q.x);
  for(int i=0;i<4;i++){
    float f=float(i);
    float a=key*.26+f*1.87+.24*sin(phase+f);
    vec2 center=vec2(cos(a),sin(a))*(.84-.37*bend);
    vec2 d=turn(f*.9)*(q-center);
    d.y*=.86+.14*wind.y+.19*sin(f+key);
    float edge=length(d)-(.31+.35*zoom+.07*cos(phase+f));
    float blur=.008+.055*softness+.008*f;
    float mask=1.-smoothstep(-blur,blur,edge);
    float glint=light(edge,19.);
    vec3 inner=ramp(.12+.21*f+.18*d.x-.17*d.y-.23*edge+.07*wind.x);
    col=mix(col,inner,mask*(.76+.19*detail));
    col=mix(col,ramp(.99),detail*glint*.32);
    col+=vec3(.05,.06,.07)*detail*light(edge,80.);
  }
  return col;
}
