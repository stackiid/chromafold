// Light escapes a shaped aperture, then spreads into a tapered floor reflection.
float gate(vec2 p,float mode){
 if(mode<.5)return max(length(vec2(p.x,min(0.,p.y+.25)))-.69,p.y-.91);
 if(mode<1.5)return (abs(p.x)*1.12+abs(p.y)-.95)*.68;
 if(mode<2.5)return length(p)-.79;
 return max(abs(p.x)-.52,abs(p.y)-.91);
}
vec3 field(vec2 p,vec2 wind,float key){
 float scale=.155+.00267*ctrl[1];
 vec2 q=turn(radians(ctrl[7]))*p/scale;
 float edge=.004+.108*ctrl[3]*.01+softness*.14;
 float tip=ctrl[2]*.01,power=ctrl[4]*.01;
 float haze=noise(vec2(q.x*2.2+wind.x*.11,q.y*.86+key));
 vec3 col=ramp(.005+.01*ctrl[5]*(.21+.11*haze+.12*sat(1.-length(p))));
 float floorY=ctrl[0]<1.5?.91:ctrl[0]<2.5?.79:.91;
 float height=q.y-floorY;
 vec2 v=q;
 if(height>0.){
   v.y=floorY-height*.61;
   v.x/=1.+tip*height*1.75;
   v.x+=(noise(vec2(q.x*7.,q.y*162.))-.5)*.047*height;
 }
 v.x*=1.-.42*tip*v.y;
 float d=gate(v,ctrl[0]);
 float band=sin(v.x*8.+v.y*2.+key+wind.x*.64)*.067;
 float t=.37+.37*v.y+.11*v.x+band+.076*haze+.041*wind.y;
 vec3 rays=ramp(sat(.24+t));
 float glow=power*(.85+.18*wind.x);
 vec3 halo=ramp(.55+.29*v.y+.14*v.x);
 col+=halo*light(d,1.98)*(.87+.48*haze)*glow;
 vec3 inside=rays*(.75+.67*glow)+light(d,7.)*halo*.36;
 col=mix(col,inside,1.-smoothstep(-edge,edge,d));
 col+=ramp(1.)*light(d,1./(.005+.24*edge))*glow;
 col+=ramp(.93)*light(v.y-floorY,10.)*light(v.x,1.2)*.49*power;
 if(height>0.)col=mix(ramp(.056),col,.61*exp(-1.54*height));
 col+=ctrl[6]*.0024*(randomAt(ivec2(gl_FragCoord.xy))-.5);
 return col;
}
