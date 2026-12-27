#include "film.hpp"

// Metres, optical axis +Z. Paint above 24 bits bypasses diffuse lighting.
constexpr C ink=0x121a28, shell=0x293749, steel=0x738da9, blue=0x015caeff;
V polar(double r,double a,double z){return {r*cos(a),r*sin(a),z};}

void ring(Scene& s,double z,double depth,double inner,double outer,C paint,double phase=-10) {
    for(int i=0;i<128;i++){
        double a=i*pi/64,b=(i+1)*pi/64;
        V p=polar(outer,a,z),q=polar(outer,b,z),u=polar(inner,a,z),v=polar(inner,b,z),d=Z*depth;
        C k=phase>=0 && cos(a-phase)>.96 ? blue:paint;
        s.quad(p,q,v,u,k);s.quad(p+d,q+d,v+d,u+d,k);
        s.quad(p,q,q+d,p+d,k);s.quad(u,v,v+d,u+d,ink);
    }
}

// Each blade lies between two adjacent tangents to the aperture.
void iris(Scene& s,double z,double aperture,double scale) {
    s.group=PROP;
    ring(s,z,.002*scale,.0275*scale,.042*scale,shell);
    ring(s,z+.002*scale,.0004*scale,.028*scale,.029*scale,steel);
    ring(s,z+.002*scale,.0004*scale,.038*scale,.0385*scale,blue);
    for(int i=0;i<9;i++){
        double a=i*2*pi/9+aperture*.48,b=a+2*pi/9;
        double r=mix(.0025,.020,aperture)*scale;
        V p=polar(r,a,z),q=polar(r,b,z);
        V far=polar(.033*scale,a+.66,z),next=polar(.033*scale,b+.66,z);
        C blade=i%2?0x41526a:0x35465d;
        s.quad(p,q,next,far,blade);
        s.tube(p,far,.00014*scale,.00014*scale,0x8db4de,5);
    }
    // Compositing surface for the real resort preview.
    s.tube({0,0,z-.007*scale},{0,0,z-.006*scale},.031*scale,.031*scale,0x0100ff00,96);
}

void body(Scene& s,double z) {
    Frame f{{0,0,z}};
    s.group=LEAD;
    s.box(f,{0,-.007,0},{.14,.078,.066},shell);
    s.box(f,{0,-.044,0},{.137,.008,.062},ink);
    s.box(f,{0,.034,0},{.138,.007,.064},steel);
    s.box(f,{0,.041,0},{.052,.022,.054},shell,{}, {.63,1,.85});
    s.box(f,{0,.053,0},{.024,.002,.022},steel);
    s.box(f,{-.055,-.006,.021},{.034,.079,.056},ink);
    for(int i=0;i<11;i++)s.box(f,{-.056,-.037+i*.005,.049},{.026,.0015,.001},shell);
    for(double x:{-.052,.052}){
        s.tube(f({x,.036,0}),f({x,.044,0}),.012,.012,ink,48);
        s.tube(f({x,.044,0}),f({x,.045,0}),.011,.011,steel,48);
    }
    s.tube(f({-.054,.034,.032}),f({-.054,.042,.032}),.008,.007,0xbfd5e8,36);
    s.box(f,{.052,.021,.033},{.012,.004,.001},blue);
    ring(s,z+.033,.007,.030,.038,steel);
    for(int i=0;i<6;i++){
        V p=polar(.034,i*pi/3,z+.04);
        s.tube(p,p+Z*.001,.0017,.0017,ink,12);
        s.box({},p+Z*.001,{.002,.0004,.0003},steel,rz(i));
    }
}

void assembly(Scene& s,double e,double phase,double pulse){
    body(s,-.4*e);
    s.group=SECOND;
    double board=.015-.25*e,sensor=.028-.096*e;
    s.box({},Z*board,{.09,.065,.003},0x195065);
    for(int i=-3;i<=3;i++)for(int j=-2;j<=2;j++){
        V p={i*.012,j*.012,board+.003};
        s.box({},p,{.009,.007,.002},(i+j)%3?ink:steel);
        s.box({},p+Y*.004,{.010,.00055,.0003},blue);
    }
    s.box({},Z*sensor,{.058,.047,.006},steel);
    s.box({},Z*(sensor+.004),{.046,.034,.003},ink);
    s.box({},Z*(sensor+.006),{.036,.024,.002},0x397cc4);
    s.group=PROP;
    double b=.04+e*.079;
    ring(s,b,.12,.032,.041,ink);
    for(int i=0;i<9;i++)
        ring(s,b+.014*i,.002,.032,.042,i==0||i==8?steel:shell,phase);
    for(int i=0;i<96;i++){
        double a=2*pi*i/96;
        s.box({},polar(.0414,a,b+.068),{.002,.0012,.045},cos(a-phase)>.96 && phase>=0?blue:shell,rz(a));
    }
    ring(s,b+.116,.003,.034,.0425,blue);
    for(int i=0;i<3;i++){
        double g=mix(.132+i*.012,.286+i*.057,e);
        ring(s,g,.006,.033,.040,steel,phase);
        ring(s,g+.006,.002,.031,.037,ink);
        if(i==2){
            s.ball({},Z*(g+.003),{.033,.033,.008},0x173b61,{},32);
            for(int k=1;k<4;k++) ring(s,g+.011,.00025,.006*k,.006*k+.0005,0x3e7298);
            s.ball({},V{-.012,.012,g+.011},{.006,.002,.0002},0x018fcfff,rz(.6),12);
        }
    }
    if(pulse>=0){
        double z=mix(.36,-.23,pulse);
        s.tube({0,0,.42},{0,0,z-.0001},.0009,.0009,blue,12);
        ring(s,z,.002,.043,.045,blue);
        s.ball({},Z*z,{.006,.006,.006},0x01efffff);
    }
}

void stage(Scene& s,Beat& t){
    s.high={15,24,40};s.low={6,10,18};s.sun={-.4,.8,.65};s.farFog=500;t.shadows=false;
    double u=smooth(0,1,t.u);
    auto orbit=[&](V target,double d,double angle,double height,double lens){
        s.camera(target+ry(angle*pi/180)*rx(-height*pi/180)*Z*d,target,lens);
    };
    if(t.shot==0){
        orbit({-.164,0,.073},mix(1.2,.82,u),-32,20,50);
        assembly(s,0,6*u,-1);
    }else if(t.shot==1){
        orbit(ry((-32-30*u)*pi/180)*X*(-.083)+Z*.08,.8,-32-30*u,0,70);
        assembly(s,0,6*(1-u),-1);
    }else if(t.shot==2){
        double e=smooth(0,47,t.local);
        orbit({0,0,.085*(1-e)},1.5+.5*e,-62,12,50);
        assembly(s,e,-1,-1);
    }else if(t.shot==3){
        orbit({0,0,mix(.36,-.23,u)},.6,-68,0,85);
        assembly(s,1,-1,u);
    }else if(t.shot==4){
        orbit({0,0,.4},.8,-25*(1-u),0,50);
        assembly(s,1,-1,-1);
        iris(s,.42,0,1);
    }else if(t.shot==5){
        s.camera(Z*mix(.35,.265,u),O,100);
        iris(s,0,u,1);
    }else if(t.shot==6){
        s.camera(Z*mix(.636,.102,u),O,24);
        iris(s,0,1,10);
    }else{
        double d=mix(1.55,5.5,smooth(0,47,t.local));
        s.camera(Z*d,O,35);
        for(int i=-1;i<=1;i++){
            s.group=LEAD;
            s.box({},X*(i*1.72)-Z*.024,{1.624,.924,.042},steel);
            s.box({},X*(i*1.72)-Z*.001,{1.6,.9,.002},0x0100ff00);
        }
    }
}
const Film film{24,{{"Introduction",36,stage},{"Perspective",36,stage},
    {"Deconstruction",60,stage},{"Architecture",48,stage},{"Alignment",36,stage},
    {"Aperture",36,stage},{"Through the lens",36,stage},{"Creation",72,stage}}};
