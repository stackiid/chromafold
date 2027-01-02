// Rotated paper silhouettes with an independent backdrop, edge and soft cast shadow.
float cutout(vec2 q,float mode,float warp,float offset){
 float theta=atan(q.y,q.x+.00001);
 float r=length(q);
 float dist=.765+.185*cos(8.*theta+offset)+.045*cos(3.*theta);
 if(mode>.5)dist=.72+.23*(abs(fract(theta*5./TAU+.5)-.5)*4.-1.);
 if(mode>1.5)dist=.708+.172*sin(4.*theta);
 if(mode>2.5)dist=.785+.147*sin(2.*theta+.7)+.06*sin(6.*theta);
 return r-dist+warp*(.084*cos(3.*theta+offset)+.043*sin(theta*7.+sin(theta)*2.+offset))*smoothstep(.05,.64,r);
}
vec3 field(vec2 p,vec2 wind,float key){
 vec2 uv=p*min(size.x,size.y)/size+.5;
 float twist=.01*ctrl[3],blur=.01*ctrl[4];
 float sky=.01*ctrl[5];
 vec3 col=ramp(sat(sky+.205*(uv.x-uv.y)+.024*noise(p*3.4)));
 vec2 centre=vec2((ctrl[6]-.50*100.)*.005,0.);
 float scale=.135+.0048*ctrl[1];
 for(int i=0;i<8;i++){
  if(i>=int(ctrl[7]))break;
  float z=float(i)/max(1.,ctrl[7]-1.);
  float ang=radians(ctrl[2])+key*.23+z*(.25+twist*.8);
  vec2 q=turn(ang)*(p-centre-vec2(.013,-.04)*z)/(scale*(1.-.63*z));
  float d=cutout(q,ctrl[0],twist,key+z*2.);
  float edge=.002+2./min(size.x,size.y)+blur*blur*.68+softness*.071;
  float shading=dot(q,vec2(-.27,-.84));
  float ink=fract(.91-.776*z+.017*cos(key)+.096*shading);
  vec3 paper=ramp(ink);
  paper+=.13*shading+.15*light(d,45.)*(.45+.55*shading);
  col*=1.-.39*light(d,8.)*(.55+.42*shading);
  col=mix(col,paper,1.-smoothstep(-edge,edge,d));
 }
 return col+.055*(randomAt(ivec2(gl_FragCoord.xy))-.5);
}
