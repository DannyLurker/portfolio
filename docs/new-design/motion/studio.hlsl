// Pixel shading for the web pass. Preserve the green compositing surface.
if (v.material>=0x1000000) return float4(v.rgb/255,1);
float3 N=v.normalWS;
float3 V=normalize(origin.xyz-v.pointWS);
float3 R=reflect(-V,N);
float edge=pow(1-saturate(dot(V,N)),3);
float3 cold=float3(.12,.44,1);
float key=saturate(dot(N,normalize(float3(-.55,1,.32))));
float strip=pow(saturate(dot(R,normalize(float3(-.68,.62,.47)))),22);
float rim=pow(saturate(dot(R,normalize(float3(.7,.55,-.42)))),10);
float highlight=pow(saturate(1-abs(R.y-.57)),28);
float grain=frac(52.982*frac(dot(v.position.xy,float2(.06711,.00583))))-.5;
float3 mat=v.rgb/255;
float3 c=mat*(.34+.65*key)+cold*(.025+edge*.44+rim*.48);
c+=float3(.91,.94,1)*(strip*.42+highlight*.24);
if(v.group==2){
    float angle=atan2(v.pointWS.y,v.pointWS.x);
    float radius=length(v.pointWS.xy);
    float metal=.5+.5*cos(angle*3+radius*80);
    c*=.52+.65*metal;
    c+=cold*pow(metal,9)*.17;
    if(v.material==0x173b61){
        float rr=radius/.033;
        float fresnel=pow(saturate(rr),4);
        float glint=pow(saturate(dot(R,normalize(float3(.45,.23,.9)))),50);
        c=float3(.008,.019,.04)+cold*(fresnel*.25+.8*glint+.64*strip);
        c+=float3(.14,.3,.9)*pow(saturate(1-abs(rr-.73)),70);
    }
}
return float4(saturate(c+grain*.021),1);
