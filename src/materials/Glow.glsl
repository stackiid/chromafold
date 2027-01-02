// Back to front signed-distance shapes with separate emissive edges and bodies.
float geometry(vec2 q,int kind){
  if(kind==0)return length(q)-1.;
  if(kind==1){q.x-=clamp(q.x,-.81,.81);return length(q)-.42;}
  if(kind==2)return (abs(q.x)+abs(q.y)-1.14)*.7071;
  vec2 d=abs(q)-vec2(.61,.58);
  return length(max(d,0.))+min(max(d.x,d.y),0.)-.24;
}
vec3 field(vec2 p,vec2 wind,float key){
  vec2 ratio=size/min(size.x,size.y);
  float glow=ctrl[0]*.01,halo=ctrl[1]*.01,fill=ctrl[2]*.01,blur=ctrl[4]*.01;
  vec2 source=vec2(cos(radians(ctrl[3])),sin(radians(ctrl[3])));
  vec3 col=ramp(0.)*(.45+.48*sat(1.-length(p)));
  for(int i=0;i<4;i++){
    if(i>=layerCount)break;
    vec4 prop=stackData[3*i];
    vec2 centre=(stackData[3*i+1].xy-.5)*ratio;
    float radius=.048+.39*prop.x;
    vec2 local=(p-centre)/radius;
    vec2 q=turn(prop.w)*local;
    float d=geometry(q,int(prop.z));
    float edge=.004+blur*.135+softness*.075;
    float mask=1.-smoothstep(-edge,edge,d);
    float line=light(d,1./(.012+edge*.45));
    float outer=light(d,3.8/(.22+halo));
    float lighting=sat(.56+.46*dot(local,source));
    vec3 dye=ramp(sat(prop.y+.16*dot(local,source)));
    vec3 bright=mix(dye,vec3(1.),.13+.32*lighting);
    col+=dye*outer*halo*(.96+.5*glow);
    vec3 body=dye*(.23+.74*lighting)+bright*glow*outer*.33;
    col=mix(col,body,mask*(.25+.75*fill));
    col+=bright*line*glow*(.82+lighting)+dye*glow*light(d,11.)*.43;
  }
  return col;
}
