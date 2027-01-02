// A warped stream function defines continuous ribbons. Shade both sides of each seam.
vec3 field(vec2 p,vec2 wind,float key){
 vec2 q=turn(radians(ctrl[4]))*p;
 float shift=(ctrl[5]<.5?1.:-1.)*phase;
 float bend=.01*ctrl[1],seam=.01*ctrl[2],flow=.01*ctrl[3];
 float a=4.3*q.x+shift+key;
 float b=5.7*q.y-2.*q.x+cos(shift)*.75;
 float stream=q.y+.32*bend*sin(a+.94*sin(b))+.18*bend*sin(b+1.7*sin(a));
 stream+=.05*flow*cos(8.*q.x-6.*q.y+shift)+.12*flow*sin(shift);
 float u=stream*ctrl[0];
 float band=floor(u);
 float r=fract(u);
 float tint=.48+.31*sin(band*1.81+key+shift+.7*q.x)+.17*cos(3.*q.x+band+.5*cos(b));
 float value=.5+(tint-.5)*(.7+.0083*ctrl[6])+.21*(r-.5);
 vec3 base=ramp(sat(value));
 float crest=pow(max(0.,sin(3.14159265*r)),.66);
 float gloss=light(r-.84,13.)*.26+light(r-.975,63.)*.48;
 vec3 col=base*(.66+.48*crest)+gloss*mix(base,vec3(1.),.38);
 col*=1.-seam*.85*light(r,12.);
 col=mix(col,ramp(.02),seam*(1.-smoothstep(0.,.03+.057*seam,min(r,1.-r))));
 return col+.029*(randomAt(ivec2(gl_FragCoord.xy))-.5);
}
