import subprocess,sys,time
from PIL import Image
f=sys.argv[1]; ts=[float(x) for x in sys.argv[2:]]
ims=[]
for t in ts:
    subprocess.run(["ffmpeg","-y","-v","error","-ss",str(t),"-i",f,"-frames:v","1","-vf","scale=480:-1","_tmp/ct.png"])
    ims.append(Image.open("_tmp/ct.png").copy())
w,h=ims[0].size; s=Image.new("RGB",(w*len(ims),h))
for i,im in enumerate(ims): s.paste(im,(i*w,0))
o="_tmp/c2_%d.jpg"%int(time.time()*1000); s.save(o,quality=90); print(o)
