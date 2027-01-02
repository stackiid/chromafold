// Nested pigment washes. Seeded offsets and paper fibres remain fixed in the document.
vec3 field(vec2 p,vec2 wind,float key){
  float wet=ctrl[0]*.01, ink=ctrl[1]*.01, dry=ctrl[2]*.01, paper=ctrl[3]*.01;
  float fibres=randomAt(ivec2(gl_FragCoord.xy))-.5;
  float tooth=noise(p*vec2(224.,397.))-.5;
  float granulation=tooth*.37+.52*fibres;
  vec3 color=vec3(1.,.973,.922);
  vec2 v=p*3.+key;
  float n=clouds(v)-.5;
  float m=noise(v*3.8)-.5;
  float ragged=noise(p*74.)-.5;
  vec2 offset=vec2(n+.19*m,noise(v.yx-3.8)-.5+.14*n);
  vec2 q=p+offset*(.06+.20*wet);
  for(int i=0;i<9;i++){
    if(i>=int(ctrl[4]))break;
    float z=float(i);
    vec2 centre=.34*vec2(cos(z*2.41+key),sin(z*2.41+key))*(.61+.72*randomAt(ivec2(i,52)));
    vec2 b=turn(key+z*1.72)*(q-centre);
    b.y*=1.21+.32*sin(z+key);
    float r=.17+ctrl[5]*.0033+.06*randomAt(ivec2(i,21));
    float fieldNoise=noise(v*1.57+z*31.)-.5;
    float d=length(b)-r+.17*fieldNoise+.035*m+.023*ragged+.012*tooth;
    float edge=.007+wet*.145+.037*softness;
    float pool=1.-smoothstep(-edge,edge,d);
    float tide=light(d+.012,92.-wet*55.);
    float speck=light(d-.028,162.);
    float value=fract(.09+z*.32+key*.073);
    vec3 paint=ramp(sat(value+n*.24+fieldNoise*.27));
    float opacity=pool*(.52+.26*fieldNoise+.32*n+.21*granulation);
    opacity+=dry*(.48*tide+.16*speck);
    opacity*=.14+1.05*ink;
    color=mix(color,paint*(.73+.27*color),sat(opacity));
    color*=1.-dry*.21*tide;
  }
  float fibre=paper*(.21*granulation+.052*ragged+.023*m);
  return color+vec3(fibre)+.023*paper*tooth;
}
