// A warped height field and the tangent of the cloth drive the satin sheen.
vec3 field(vec2 p,vec2 wind,float key){
  vec2 q=turn(radians(ctrl[4]))*p;
  float f=ctrl[0], depth=ctrl[1]*.01, pull=ctrl[2]*.01;
  float crease=.13*sin(q.y*3.9+wind.x+.5*key)+.063*sin(q.x*3.7-q.y*6.5+wind.y);
  float gather=1.+pull*.48*sin(q.y*4.+q.x*1.6+wind.x*.72);
  float u=(q.x+crease*(.48+pull)+.038*wind.x)*gather;
  float a=u*f*TAU+key+.37*sin(q.y*6.+wind.y);
  float loft=sin(a*.46+q.y*2.8+wind.y*.54);
  float height=sin(a)+.46*loft+.24*sin(a*1.86+2.6*q.y+wind.x);
  vec2 slope=vec2(dFdx(height),-dFdy(height))*min(size.x,size.y)/(f*TAU);
  vec3 normal=normalize(vec3(-slope*(.13+2.7*depth),1.));
  float b=radians(ctrl[3]-ctrl[4]);
  vec3 l=normalize(vec3(cos(b),sin(b),.77));
  float diffuse=.5+.5*dot(normal,l);
  float highlight=pow(sat(dot(normal,normalize(l+vec3(0.,0.,1.)))),11.);
  float silk=pow(sat(1.-abs(dot(normal,l)-.57)),6.);
  float dye=.17+.23*loft+.12*sin(u*7.+wind.y)+.25*diffuse+.155*height;
  vec3 color=ramp(sat(dye))*(.62+.51*diffuse);
  color+=ramp(1.)*(.47*highlight+.18*silk)*(.26+.83*depth);
  float thread=.56*sin(u*1250.)+.44*cos(q.y*1470.);
  float fabric=(draft?0.:thread*.025)+.11*(randomAt(ivec2(gl_FragCoord.xy))-.5);
  return color+ctrl[5]*.01*fabric*vec3(1.,.81,.85);
}
