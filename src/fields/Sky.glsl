// Three banks at different heights. The circular wind path closes over one cycle.
vec3 field(vec2 p,vec2 wind,float key){
  vec2 drift=turn(-angle)*(wind*vec2(1.,.47))*(.07+1.12*detail);
  float haze=smoothstep(-.72,.68,p.y);
  vec3 sky=ramp(.035+.69*haze);
  for(int i=0;i<3;i++){
    float h=float(i);
    vec2 q=p*vec2(1.32,2.25)*(.69+1.4*(1.-zoom))*(1.+.33*h);
    q+=drift*(.46+.41*h)+vec2(key*3.1,17.3*h);
    q.y+=bend*.58*(noise(q*.9+wind*.22)-.5);
    float density=clouds(q);
    float shade=clouds(q+vec2(.0,-.12));
    float threshold=.52-h*.017+p.y*.06;
    float a=smoothstep(threshold-.09-softness*.13,threshold+.10,density);
    float rim=clamp((density-shade)*3.4,-.31,.25);
    vec3 puff=ramp(.83+rim+.085*wind.y+.095*(density-.45));
    sky=mix(sky,puff,a*(.48+.18*h));
  }
  return sky;
}
