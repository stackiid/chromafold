// Jittered cells keep each sparkle away from the boundary of its cell.
vec3 field(vec2 p,vec2 wind,float key){
 float density=ctrl[0]*.01,scale=ctrl[1]*.01,shine=ctrl[2]*.01;
 vec2 a=turn(.52)*p;
 float tube=a.y+.14*sin(4.8*a.x+key+wind.x*.17);
 float dust=clouds(a*2.7+wind*.083);
 float belt=exp(-abs(tube+(.5-dust)*.49)*4.8);
 float haze=(.17+.42*ctrl[5]*.01)*belt*(.35+1.1*dust);
 vec3 col=ramp(.01+haze+.075*dust);
 for(int i=0;i<3;i++){
  float z=float(i);
  vec2 u=p*(3.2+6.8*density)*(1.+z*z*1.67)+key*4.;
  ivec2 index=ivec2(floor(u))+ivec2(113*i,37*i);
  float n=randomAt(index),m=randomAt(index+ivec2(71,9));
  vec2 q=fract(u)-.5-.42*(vec2(n,m)-.5);
  q=turn(radians(ctrl[4])+.21*m)*q;
  float pulse=.5+.5*sin(phase*(1.+float(i))+6.28*n+2.7*m);
  float intensity=mix(1.,.18+.97*pulse,.01*ctrl[3])*(.48+.65*n);
  float extent=(.032+.28*scale)*(.33+.77*m)*(.72+.36*intensity);
  float d=length(q);
  float taper=sat(1.-d/extent);
  float rays=min(abs(q.x),abs(q.y));
  if(ctrl[6]>1.5)rays=min(rays,abs(abs(q.x)-abs(q.y))*1.4);
  float halo=light(d,4.5/extent)*shine;
  float star=ctrl[6]>.5&&ctrl[6]<1.5?
    1.-smoothstep(.25,.41,(abs(q.x)*2.+abs(q.y))/extent):
    light(rays,12./(extent*max(.05,taper)))*taper;
  float core=1.-smoothstep(.025,.17,d/extent);
  vec3 hue=mix(ramp(.39+.61*n),vec3(1.),.54);
  float limit=i==0?.32:.16;
  col+=hue*(halo+core*1.4+star*2.)*intensity*(1.-.23*z)*step(limit,n+.26*belt);
 }
 return col;
}
