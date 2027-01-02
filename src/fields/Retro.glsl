// A comb of pigment bands bends through a drifting analog lens.
vec3 field(vec2 p,vec2 wind,float key){
  vec2 q=turn(angle)*p;
  vec2 center=vec2(.13*wind.x,.13*wind.y);
  vec2 d=q-center;
  float wave=.2*sin(q.x*4.4+key+.65*wind.x)+.13*cos(q.x*2.5-key+wind.y);
  float bendY=q.y+wave*bend*1.43+.14*bend*sin(length(d)*6.+wind.y);
  float a=(bendY+.5)*(1.25+zoom*4.8)+.16*wind.x;
  float t=.5+.5*cos(TAU*a);
  float levels=5.;
  float stepT=t*levels;
  float w=.035+.44*detail+.25*softness;
  float paint=(floor(stepT)+smoothstep(.5-w,.5+w,fract(stepT)))/levels;
  return ramp(mix(paint,t,.1+.68*detail))*(.99-.095*sat(dot(p,p)));
}
