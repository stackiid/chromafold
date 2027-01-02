// Brush marks in the sky follow curved strokes. The reflection breaks across ripples.
vec3 field(vec2 p,vec2 wind,float key){
  p=turn(angle)*p;
  float horizon=.12+.075*bend*sin(4.2*p.x+key+wind.x*.42);
  float water=smoothstep(horizon-.004,horizon+.004,p.y);
  float radius=.07+.215*zoom;
  vec2 center=vec2(.14*cos(key)+.055*wind.x,horizon-radius*.65+.055*wind.y);
  float grainLine=noise(vec2(9.*p.x,255.*p.y+key));
  float bristle=(grainLine-.5)*.023*detail;
  float curve=p.y-.26*bend*sin(3.*p.x-1.6*p.y+key+wind.y*.32);
  float ink=clouds(vec2(1.4*p.x+key+.23*wind.x,curve*8.));
  float t=.69+.92*curve+.17*(ink-.5);
  t+=detail*(.047*sin(55.*(curve+.02*ink))+.055*grainLine);
  float sun=length(p-center)-radius;
  vec3 sky=ramp(t);
  float edge=.002+.03*softness;
  sky=mix(sky,ramp(1.),.49*light(sun,6.)+.51*(1.-smoothstep(-edge,edge,sun+bristle)));
  float depth=max(0.,p.y-horizon);
  float ripple=noise(vec2(12.*p.x+key+.6*wind.x,p.y*119.+2.*wind.y));
  float glint=light(p.x-center.x+bristle*5.,7.-zoom*3.);
  vec3 sea=ramp(.41-.52*depth+.6*(.22+.78*ripple)*glint+.15*(ripple-.55)*detail);
  return mix(sky,sea,water);
}
