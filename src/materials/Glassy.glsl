// Local coordinates model one curved glass surface over a moving field of colour.
vec3 underGlass(vec2 p,vec2 wind,float key){
  vec2 q=p+wind*.14;
  float ribbon=sin(5.6*q.x+1.45*sin(3.2*q.y+wind.y)+key);
  float wash=cos(4.8*q.y+1.7*q.x+wind.x);
  float z=.42+.29*ribbon+.26*wash+.12*sin(q.x*8.-q.y*7.+key);
  return ramp(z);
}
vec3 field(vec2 p,vec2 wind,float key){
  float grid=ctrl[0]*min(size.x,size.y)/size.x;
  float frost=ctrl[1]*.01,refraction=ctrl[2]*.01,lens=ctrl[3]*.01,rim=ctrl[4]*.01;
  float a=radians(ctrl[6]);
  vec2 tile=turn(a)*p*grid;
  vec2 q=(fract(tile+.5)-.5)*2.;
  vec2 v=abs(q);
  float r=ctrl[5]<.5?pow(pow(v.x,4.)+pow(v.y,4.),.25):ctrl[5]<1.5?length(q):max(v.x,v.y);
  float edge=1.-r;
  vec2 normal=normalize(q+vec2(.0001));
  vec2 scatter=vec2(randomAt(ivec2(gl_FragCoord.xy)),randomAt(ivec2(gl_FragCoord.yx)+19))-.5;
  vec2 offset=q*(.14-lens*.34)+normal*pow(sat(r),4.)*refraction*.76;
  vec2 ray=p-turn(-a)*offset/grid+scatter*frost*.088;
  vec3 background=underGlass(p,wind,key)*.61;
  vec3 col=underGlass(ray,wind,key);
  if(!draft){
    vec2 d=vec2(.031,.013)*(frost+softness);
    col=.58*col+.21*underGlass(ray+d,wind,key)+.21*underGlass(ray-d,wind,key);
  }
  col=mix(col,vec3(.91,.98,1.),.24*frost);
  float shine=dot(normal,vec2(-.68,-.73));
  col*=1.-.32*rim*light(edge-.073,15.)*(.8-.6*shine);
  col+=rim*(.4+.51*shine)*light(edge-.044,62.)+.17*lens*pow(sat(1.-length(q+vec2(.36,.5))),5.);
  col+=(scatter.x+scatter.y)*frost*.135;
  return mix(background,col,smoothstep(.006,.034,edge));
}
