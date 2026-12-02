from pathlib import Path
from os import environ
from math import hypot

from PIL import Image, ImageDraw, ImageFilter, ImageFont


PUBLIC = Path(__file__).resolve().parents[1] / 'public'
FONTS = Path(environ.get('GLACIER_FONT_DIR', 'C:/Windows/Fonts'))
WIDTH, HEIGHT = 1200, 630


def ink(size):
    return ImageFont.truetype(FONTS / 'segoeuib.ttf', size)


def tracked(draw, position, text, size, fill, spacing):
    face = ink(size)
    left, top = position
    baseline = top - face.getbbox(text, anchor='ls')[1]
    for index, glyph in enumerate(text):
        offset = face.getlength(text[:index + 1]) - face.getlength(glyph)
        draw.text((left + offset + index * spacing, baseline), glyph, fill=fill, font=face, anchor='ls')


def backdrop():
    colors = [(0, (250, 254, 255)), (0.38, (224, 242, 249)), (0.74, (207, 224, 238)), (1, (236, 243, 248))]

    def color_at(distance):
        for (start, first), (end, second) in zip(colors, colors[1:]):
            if distance <= end:
                blend = (distance - start) / (end - start)
                return tuple(round(a + (b - a) * blend) for a, b in zip(first, second))
        return colors[-1][1]

    ramp = [color_at(index / 1024) for index in range(1025)]
    base = Image.new('RGB', (WIDTH, HEIGHT))
    base.putdata([ramp[min(1024, round(1024 * hypot((left - 895) / 990, (top - 292) / 610)))]
                  for top in range(HEIGHT) for left in range(WIDTH)])
    rings = Image.new('RGBA', base.size)
    pencil = ImageDraw.Draw(rings)
    for radius, opacity, thickness in ((219, 150, 2), (245, 112, 1), (285, 75, 1), (325, 46, 1)):
        pencil.ellipse((898 - radius, 290 - radius, 898 + radius, 290 + radius), outline=(255, 255, 255, opacity), width=thickness)
    return Image.alpha_composite(base.convert('RGBA'), rings)


def place_phone(card, name, height, angle, center):
    with Image.open(PUBLIC / 'images' / f'{name}.webp') as source:
        device = source.crop((0, 0, round(source.width * 0.725), source.height)).convert('RGBA')
    device = device.crop(device.getbbox())
    device = device.resize((round(device.width * height / device.height), height), Image.Resampling.LANCZOS)
    device = device.rotate(angle, expand=True, resample=Image.Resampling.BICUBIC)
    left, top = (round(value - length / 2) for value, length in zip(center, device.size))
    padding = 54
    alpha = Image.new('L', (device.width + padding * 2, device.height + padding * 2))
    alpha.paste(device.getchannel('A'), (padding, padding))
    shadow = Image.new('RGBA', alpha.size, (25, 63, 98))
    shadow.putalpha(alpha.filter(ImageFilter.GaussianBlur(22)).point(lambda value: round(value * 0.39)))
    card.alpha_composite(shadow, (left - padding, top - padding + 24))
    card.alpha_composite(device, (left, top))


def render():
    card = backdrop()
    place_phone(card, 'showcase-air-sky-blue', 402, -13, (1011, 311))
    place_phone(card, 'showcase-glacier', 466, 13, (826, 310))
    draw = ImageDraw.Draw(card)
    draw.rounded_rectangle((73, 73, 122, 122), radius=12, fill='#163651')
    draw.polygon([(98, 81), (84, 101), (96, 101), (93, 115), (111, 94), (99, 94)], fill='#fff')
    tracked(draw, (138, 85), 'CHILL GADGETS', 35, '#15334a', -1.0)
    tracked(draw, (73, 233), 'Premium gadgets.', 75, '#11283b', -3.6)
    tracked(draw, (73, 315), 'Trusted deals.', 75, '#225674', -3.6)
    tracked(draw, (77, 428), 'PHONES  /  LAPTOPS  /  ACCESSORIES', 18, '#274a61', 1.7)
    draw.line((76, 543, 129, 543), fill='#6b97b3', width=1)
    tracked(draw, (77, 552), 'CHILL GADGETS  /  NIGERIA', 13, '#365c75', 1.9)

    destination = PUBLIC / 'images' / 'social'
    destination.mkdir(exist_ok=True)
    rgb = card.convert('RGB')
    rgb.save(destination / 'glacier-og.jpg', quality=91, optimize=True, subsampling=0)
    rgb.crop((0, 15, WIDTH, HEIGHT - 15)).save(destination / 'glacier-x.jpg', quality=91, optimize=True, subsampling=0)


if __name__ == '__main__':
    render()
