// Each cubic is sampled once per edit on the CPU. Shade the nearest tube section.
uniform vec4 segments[112];
uniform int steps;
uniform uvec4 letters[16];
vec3 field(vec2 p,vec2 wind,float key){
  vec3 color=ramp(.015)*(.72+.36*sat(1.-length(p)));
  float taper=ctrl[1]*.01,shine=ctrl[3]*.01;
  vec2 lamp=vec2(cos(radians(ctrl[4])),sin(radians(ctrl[4])));
  for(int i=0;i<4;i++){
    if(i>=layerCount)break;
    vec4 data=stackData[3*i];
    float best=1e4,pos=0.;
    vec2 relative=vec2(0.);
    int nearest=0;
    for(int j=0;j<28;j++){
      if(j>=steps)break;
      vec4 edge=segments[i*28+j];
      vec2 ab=edge.zw-edge.xy;
      float s=sat(dot(p-edge.xy,ab)/max(dot(ab,ab),.0000001));
      vec2 delta=p-(edge.xy+s*ab);
      float d=dot(delta,delta);
      if(d<best){
        best=d;
        nearest=j;
        relative=delta;
        pos=(float(j)+s)/float(steps);
      }
    }
    float distanceToPath=sqrt(best);
    float profile=.1+.9*pow(sat(sin(pos*3.14159265)),.68);
    float radius=(.005+.00149*ctrl[0])*data.x*mix(1.,profile,taper);
    float sdf=distanceToPath-radius;
    vec2 norm=relative/radius;
    float z=sqrt(sat(1.-dot(norm,norm)));
    // Smooth the highlight through joins with a tangent interpolated between segments.
    int idx=i*28+nearest;
    vec4 edge=segments[idx];
    vec2 delta=edge.zw-edge.xy;
    vec2 prev=nearest>0?edge.xy-segments[idx-1].xy:delta;
    vec2 next=nearest+1<steps?segments[idx+1].zw-edge.zw:delta;
    float along=pos*float(steps)-float(nearest);
    vec2 tangent=delta+mix(prev,next,along);
    tangent/=max(length(tangent),1e-6);
    vec2 across=vec2(-tangent.y,tangent.x);
    float v=dot(norm,across);
    if(pos>0.&&pos<1.) norm=across*v;
    float lightness=sat(dot(norm,lamp)*.59+z*.78);
    float spec=pow(sat(dot(norm,lamp)*.38+z*.925),27.);
    vec3 dye=ramp(sat(data.y+.17*sin(pos*6.283+data.y*3.)+.14*pos-.06));
    vec3 tube=dye*mix(1.,.33+.9*lightness,shine)+shine*(.39*spec+.09*pow(1.-z,4.));
    if(data.z>0.&&abs(v)<.49&&sdf<0.){
      float cursor=(pos-.5)*max(12.,data.z*1.38)+data.z*.5;
      if(cursor>=0.&&cursor<data.z){
        ivec2 cell=ivec2(floor(vec2(fract(cursor)*6.,(v+.49)*6./.98)));
        if(cell.x<5&&cell.y<6){
          uint bits=letters[int(cursor)][i];
          uint bit=uint(29-cell.y*5-cell.x);
          if(((bits>>bit)&1u)==1u)tube=mix(tube,dot(dye,vec3(.21,.72,.07))>.57?vec3(.04):vec3(1.),.91);
        }
      }
    }
    float aa=1.25/min(size.x,size.y)+softness*.011;
    color*=1.-shine*.65*light(sdf,38.);
    color=mix(color,tube,1.-smoothstep(-aa,aa,sdf));
  }
  return color;
}
