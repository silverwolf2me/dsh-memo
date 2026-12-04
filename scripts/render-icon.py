from PIL import Image, ImageDraw
S = 180
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
k = S / 96.0
def sc(v):
    return int(round(v * k))
d.rounded_rectangle([sc(6), sc(6), sc(90), sc(90)], radius=sc(20), fill=(21, 23, 28, 255))
pts = [(sc(28), sc(20)), (sc(60), sc(20)), (sc(64), sc(24)), (sc(64), sc(76)),
       (sc(44), sc(64)), (sc(24), sc(76)), (sc(24), sc(24)), (sc(28), sc(20))]
top = (127, 208, 255, 255)
bot = (76, 194, 160, 255)
# gradient stroke: draw segments interpolating colour
n = len(pts) - 1
for i in range(n):
    t = i / max(n - 1, 1)
    c = tuple(int(top[j] + (bot[j] - top[j]) * t) for j in range(4))
    d.line([pts[i], pts[i + 1]], fill=c, width=sc(5))
d.line([(sc(36), sc(34)), (sc(52), sc(34))], fill=top, width=sc(4))
d.line([(sc(36), sc(44)), (sc(52), sc(44))], fill=top, width=sc(4))
img.save("C:/Users/mhrcn/Documents/dsh-memo-publish/assets/icon-180.png")
print("OK", img.size)
