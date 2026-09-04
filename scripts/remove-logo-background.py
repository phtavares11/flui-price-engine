from pathlib import Path
from PIL import Image

source = Path('/home/ubuntu/upload/Photoroom_20260904_103549.png')
target = Path('/home/ubuntu/webdev-static-assets/flui-logo-transparent-final.png')

image = Image.open(source).convert('RGBA')
pixels = []
for red, green, blue, _alpha in image.getdata():
    luminance = max(red, green, blue)
    pixels.append((255, 255, 255, luminance))

output = Image.new('RGBA', image.size)
output.putdata(pixels)
output.save(target, 'PNG', optimize=True)
print(f'saved={target}')
print(f'size={output.size}')
print(f'alpha_extrema={output.getchannel("A").getextrema()}')
