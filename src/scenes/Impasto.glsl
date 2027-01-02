// Overlapping brush marks with broken ends, ridged pigment and visible canvas fibres.
vec3 field(vec2 p,vec2 wind,float key){
 vec2 q=turn(radians(ctrl[1]))*p;
 float rough=.01*ctrl[2],graininess=.01*ctrl[5];
 float tooth=randomAt(ivec2(gl_FragCoord.xy))-.5;
 float cloth=sin(p.x*885.)*sin(p.y*920.);
 vec3 col=mix(ramp(.0),ramp(.67),.25+.3*noise(p*3.));
 for(int i=0;i<18;i++){
   if(i>=int(ctrl[0]))break;
   float a=randomAt(ivec2(i,11)),b=randomAt(ivec2(i,89));
   float z=(float(i)+.5)/ctrl[0];
   vec2 centre=vec2((b-.5)*.84,(fract(z*3.+a*.24)-.5)*1.24);
   vec2 v=turn((a-.5)*1.29)*(q-centre);
   v.y+=sin(v.x*4.9+key+a*4.)*(.026+.047*b);
   float width=(.041+ctrl[6]*.0021)*(.58+.85*b);
   float h=v.y/width;
   if(abs(h)>1.42)continue;
   float bristle=noise(vec2(v.x*2.+a*67.,v.y*217.))-.5;
   float fringe=noise(vec2(v.x*4.,v.y*71.+float(i)*5.))-.5;
   float end=abs(v.x)-.25-.29*a+.133*h*h+rough*(.31*bristle+.21*fringe);
   float d=max((abs(h)-.91)*width+rough*.057*fringe,end);
   float aa=.004+softness*.061;
   float paint=(1.-smoothstep(-aa,aa,d))*(.33+.00655*ctrl[7]);
   float seedTone=fract(.31*float(i)+.157*a+.022);
   vec3 pigment=ramp(sat(seedTone+.088*h+.11*fringe));
   pigment=mix(vec3(dot(pigment,vec3(.25,.55,.2))),pigment,.38+.0094*ctrl[4]);
   float glint=light(d+.009,127.)*.23+max(bristle,0.)*.41;
   vec3 coat=pigment*(.91+.15*h+.48*rough*bristle)+.01*ctrl[3]*glint;
   col*=1.-.29*light(d,65.);
   col=mix(col,coat,paint*(1.-rough*.15*abs(bristle)));
 }
 return col+graininess*(.216*tooth+.029*cloth);
}
