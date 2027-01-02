// Bend a sheet around a moving vortex, then light both faces of its folds.
vec3 field(vec2 p,vec2 wind,float key){
  p=turn(angle)*p*(.65+zoom*1.26);
  vec2 center=.21*vec2(cos(key+phase),sin(phase-key*.3));
  vec2 q=p-center;
  float r=dot(q,q);
  q=turn((detail*4.4+.13)*exp(-r*2.25)+.21*wind.y)*q+center;
  float dx=sin(3.2*q.y+key+wind.x)+.55*cos(2.3*q.x-1.7*wind.y);
  float dy=cos(3.1*q.x+key*.7+wind.y)+.36*sin(4.9*q.y-1.25*wind.x);
  q+=.31*bend*vec2(dx,dy);
  float tide=2.86*q.y+1.7*q.x+1.25*sin(2.7*q.x+key+wind.x)+.82*wind.y+key;
  float fold=sin(tide)+.24*sin(tide*2.8-1.8*wind.x);
  float edge=light(fold+.06,13.-softness*10.);
  float glow=light(fold-.08,3.3);
  float t=.39+.34*fold+.26*glow+.13*sin(4.*q.x+wind.y);
  vec3 col=ramp(t);
  col=mix(col,ramp(.99),.48*edge);
  col+=vec3(.13,.105,.12)*edge+.065*glow;
  return col*(.98-.12*sat(r));
}
