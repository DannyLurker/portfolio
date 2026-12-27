"""Prepare a separate web render without changing the original motion guide."""
from pathlib import Path
from shutil import copytree, copyfile

here = Path(__file__).resolve().parent
work = here.parents[2] / ".motion"
base, studio = work / "cpp-motion-guide", work / "studio"
(studio / "films/lens").mkdir(parents=True, exist_ok=True)
copytree(base / "engine", studio / "engine", dirs_exist_ok=True)
copyfile(base / "guide.py", studio / "guide.py")
copyfile(base / "LICENSE", studio / "LICENSE")

def patch(text, before, after):
    if text.count(before) != 1:
        raise RuntimeError("Check motion guide revision near " + before)
    return text.replace(before, after)

# The live title occupies the left side. Frame the body closer to the
# photographic opening, then allow the assembly to fill the full screen.
film = (here / "film.cpp").read_text()
film = patch(film, "orbit({-.164,0,.073},mix(1.2,.82,u),-32,20,50);",
             "orbit(ry(-32*pi/180)*X*(-.096)+Z*.08,mix(.73,.61,u),-32,14,50);")
film = patch(film, "1.5+.5*e", ".69+.83*e")
film = patch(film, "},.8,-25", "},.48,-25")
film = patch(film, "0x015caeff", "0x013579dc")
film = patch(film, "s.high={15,24,40};s.low={6,10,18}", "s.high=s.low=(t.shot<2 || t.shot==7)?V{255,255,255}:V{4,7,12}")
(studio / "films/lens/film.cpp").write_text(film)

shader = studio / "engine/preview.hlsl"
code = shader.read_text()
code = patch(code, "float3 weights : WEIGHT;", """float3 weights : WEIGHT;
    float3 pointWS : TEXCOORD0;
    nointerpolation float3 normalWS : TEXCOORD1;
    nointerpolation uint material : TEXCOORD2;""")
code = patch(code, "o.group=v.group;", """o.group=v.group;
    o.pointWS=p;
    o.normalWS=0;
    o.material=v.paint;""")
code = patch(code, "o.rgb=o.rgb*(.52+.14*n.y+.47*max(0.,dot(n,light.xyz)))+float3(3,5,8);",
             "o.normalWS=n;")
code = patch(code, "return float4(floor(lerp(v.rgb,horizon.rgb,haze))/255,1);",
             (here / "studio.hlsl").read_text())
shader.write_text(code)
