// A static folded-paper composition. The bounds, shadows and pigment share one rotation.
vec3 field(vec2 p,vec2 wind,float key){
  vec2 q=turn(angle)*p;
  q*=.72+zoom*.94;
  q.y+=.065*sin(key);
  float base=.54+.3*sin(3.6*q.y+1.55*q.x+key*.17);
  vec3 col=ramp(base);
  for(int i=0;i<4;i++){
    float f=float(i);
    float edge=q.y+.39-.235*f+.13*cos(3.3*q.x+f*1.16+key);
    edge+=.106*detail*sin(6.*q.x+f*.72+key*.5);
    float blur=.003+.05*bend+.1*softness;
    float mask=smoothstep(-blur,blur,edge);
    vec3 paper=ramp(.15+.21*f+.155*sin(3.*q.x-key+f)+edge*(.55+bend*.36));
    col*=1.-.28*light(edge,15.);
    col=mix(col,paper,mask);
    col+=.044*light(edge,38.);
  }
  return col;
}
