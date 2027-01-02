// A valley is built from independent noise traces, with drifting fog in each gap.
float ridge(float x,float n,float rough){
  vec2 q=vec2(x,37.21*n);
  float v=.57*noise(q)+.28*noise(q*2.13)+.15*noise(q*4.91);
  return v+rough*(.078*noise(q*12.3)+.041*noise(q*29.7)+.019*noise(q*68.1));
}
vec3 field(vec2 p,vec2 wind,float key){
  vec2 aspect=size/min(size.x,size.y);
  vec2 uv=p/aspect+.5;
  float sky=ctrl[5]*.01,sunX=ctrl[3]*.01;
  vec2 centre=vec2(sunX,.305+.035*cos(key));
  float radius=.018+ctrl[2]*.00116;
  float d=length((uv-centre)*aspect);
  float fog=ctrl[1]*.01,peak=ctrl[0]*.01;
  vec2 drift=wind*ctrl[6]*.004;
  float cloud=noise(vec2(p.x*2.,p.y*22.)+drift+key);
  float tint=.24+sky*.30+.72*uv.y+.08*cloud;
  vec3 col=ramp(sat(tint));
  col=mix(col,ramp(1.),.52*exp(-d*4.8));
  col+=vec3(.18,.13,.045)*light(d-radius,14.);
  col=mix(col,vec3(1.,.971,.83),1.-smoothstep(radius,radius+.002,d));
  float edge=1.5/size.y+softness*.034;
  for(int i=0;i<8;i++){
    if(i>=int(ctrl[4]))break;
    float z=float(i)/(ctrl[4]-1.);
    float x=p.x*(2.6-z*.76)+float(i)*13.1+key+drift.x*(.1+.1*z);
    float terrain=ridge(x,float(i)+1.,ctrl[7]*.01);
    float valley=exp(-abs(uv.x-sunX)*5.3);
    float y=.435+.498*z+(.5-terrain)*(.076+.324*peak)
      +.096*valley-.095*abs(sin(p.x*3.8+float(i)*2.1));
    float below=uv.y-y;
    float mist=noise(vec2(p.x*4.8,uv.y*29.)+drift*1.7+float(i)*6.);
    float lightFog=fog*smoothstep(-.165,.02,below+mist*.052)*(.23+.51*mist);
    col=mix(col,ramp(.89-.38*z),lightFog);
    vec3 rock=ramp(.617-.616*z+.065*(terrain-.5))*(1.-.21*z);
    rock+=ramp(.91)*exp(-d*6.)*(1.-z)*.23;
    col=mix(col,rock,smoothstep(-edge,edge,below));
  }
  return col+.038*(randomAt(ivec2(gl_FragCoord.xy))-.5);
}
