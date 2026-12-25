"""Illustrated office characters and seamless isometric floor tiles."""
from html import escape

PALETTES = {
    'linh': ('#382e40','#e7ad87','#287d78','#d9eee0','#dc9e52',1,'clipboard'),
    'minh': ('#26374a','#d99c75','#436c9b','#e1edf3','#e1b46f',0,'tie'),
    'an': ('#49342e','#dca27c','#795c93','#f1e0be','#d1a35b',2,'glasses'),
    'mai': ('#633d31','#efb78f','#ad6657','#f5e1c5','#d6ad6d',3,'clipboard'),
    'ha': ('#352d46','#e5a47e','#407b88','#e4ece1','#d8a85e',3,'glasses'),
    'nam': ('#313340','#bd866a','#394f70','#e9e5d7','#c9974e',2,'tie'),
    'vy': ('#493129','#e9b28e','#796f9e','#f2e5cf','#dbad66',1,'clipboard'),
    'duc': ('#293540','#c58d68','#537969','#dfe7db','#dfac59',0,'tie'),
    'bao': ('#403634','#d49d7e','#596895','#e4e9ef','#c89b57',2,'glasses'),
    'lan': ('#573c32','#e7ae89','#986953','#f5e6cb','#d8a05d',3,'glasses'),
    'son': ('#303541','#b97f60','#48647b','#dce6e8','#d6ad69',0,'tie'),
    'nhi': ('#3c3041','#ebb28c','#50897e','#e4ebd7','#d5a25e',1,'clipboard'),
}


def character_svg(name):
    hair, skin, coat, shirt, gold, style, item = PALETTES[name]
    back = [
        '',
        f'<path d="M21 35 Q15 18 34 13 Q52 10 60 28 L58 62 Q48 71 23 61Z" fill="{hair}"/>',
        f'<path d="M21 35 Q17 14 40 12 Q62 12 62 35 L57 51 L22 49Z" fill="{hair}"/>',
        f'<path d="M20 36 Q16 15 37 12 Q60 11 62 31 L63 60 Q53 68 23 60Z" fill="{hair}"/>'
    ][style]
    fringe = [
        f'<path d="M20 34 Q17 17 33 13 Q53 8 61 25 L61 34 Q54 22 46 21 Q36 30 22 29Z" fill="{hair}"/>',
        f'<path d="M20 34 Q15 17 31 13 Q51 7 61 25 Q48 19 38 27 Q29 32 20 31Z" fill="{hair}"/><path d="M22 25 Q32 15 46 17" fill="none" stroke="#fff" opacity=".18"/>',
        f'<path d="M20 34 Q18 17 35 13 Q52 10 61 26 L57 29 Q45 22 40 22 Q30 24 21 32Z" fill="{hair}"/><path d="M23 20 Q35 13 48 17" fill="none" stroke="#fff" opacity=".2"/>',
        f'<path d="M20 34 Q15 17 34 13 Q52 9 62 25 Q53 24 46 19 Q34 31 21 29Z" fill="{hair}"/><path d="M55 25 Q62 29 59 43" fill="none" stroke="{hair}" stroke-width="4"/>'
    ][style]
    accessory = {
        'tie':f'<path d="M39 52 l4 0 2 4 -3 13 -5 -13Z" fill="{gold}" stroke="#35404b" stroke-width=".7"/>',
        'glasses':'<g fill="none" stroke="#303b49" stroke-width="1.7"><rect x="25" y="32" width="13" height="9" rx="3"/><rect x="43" y="32" width="13" height="9" rx="3"/><path d="M38 35 h5"/></g>',
        'clipboard':f'<g transform="rotate(13 58 68)"><rect x="52" y="56" width="15" height="21" rx="2" fill="{gold}" stroke="#604b3b"/><rect x="54" y="59" width="11" height="15" rx="1" fill="#f4e8d1"/><path d="M56 63 h7 m-7 3 h6 m-6 3 h5" stroke="#a39683" stroke-width=".8"/><rect x="57" y="55" width="5" height="4" rx="1" fill="#606f71"/></g>'
    }[item]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="80" height="108" viewBox="0 0 80 108">
    <defs>
      <linearGradient id="coat" x2=".8" y2="1"><stop stop-color="{coat}"/><stop offset="1" stop-color="#283a4a"/></linearGradient>
      <linearGradient id="face" x2=".8" y2="1"><stop stop-color="{skin}"/><stop offset="1" stop-color="#bc795f"/></linearGradient>
      <radialGradient id="shadow"><stop stop-color="#172c35" stop-opacity=".34"/><stop offset="1" stop-color="#172c35" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="40" cy="99" rx="27" ry="8" fill="url(#shadow)"/>
    <g stroke="#34414b" stroke-width="1.05" stroke-linejoin="round" stroke-linecap="round">
      {back}
      <path d="M28 74 L27 94 Q29 98 35 96 L40 79 L43 95 Q47 98 52 94 L51 72Z" fill="#35485b"/>
      <path d="M28 92 q-6 3 -6 6 q2 3 13 1 l2 -5Z M43 94 l-1 5 q12 2 16 -1 q0 -3 -7 -6Z" fill="#263747"/>
      <path d="M30 55 Q23 56 20 67 L17 78 Q20 83 24 79 L29 68 L27 77 Q40 82 54 76 L51 66 L56 77 Q61 80 63 75 L57 60 Q54 56 49 55Z" fill="url(#coat)"/>
      <path d="M19 77 q-3 6 1 8 q4 1 5 -6 M57 75 q4 8 7 5 q3 -4 -2 -8" fill="{skin}"/>
      <path d="M33 54 L39 70 L48 54 L43 52 H37Z" fill="{shirt}"/>
      <path d="M31 56 l-3 7 7 3 -3 4 8 7 M49 56 l5 6 -7 4 3 4 -10 7" fill="none" stroke="#e6e5d4" stroke-opacity=".42"/>
      <path d="M36 46 l-1 9 q5 6 11 -1 l-1 -9" fill="{skin}"/>
      <ellipse cx="40" cy="35" rx="20" ry="22" fill="url(#face)"/>
      <path d="M21 36 q-6 -2 -4 5 q2 5 6 4 M59 36 q6 -2 4 5 q-2 5 -5 4" fill="{skin}"/>
      {fringe}
      <path d="M27 34 q4 -3 8 -1 M45 33 q4 -2 8 1" fill="none" stroke="{hair}" stroke-width="1.4"/>
      <ellipse cx="31" cy="38" rx="2.2" ry="3.2" fill="#293645"/><ellipse cx="49" cy="38" rx="2.2" ry="3.2" fill="#293645"/>
      <circle cx="31.6" cy="37" r=".8" fill="#fff" stroke="none"/><circle cx="49.6" cy="37" r=".8" fill="#fff" stroke="none"/>
      <path d="M36 46 q5 5 10 -1" fill="none" stroke="#8d4d48" stroke-width="1.6"/>
      <path d="M25 43 l5 1 M51 44 l4 -1" stroke="#d57d70" stroke-width="2.2" opacity=".7"/>
      <path d="M30 59 l8 13" stroke="{gold}" stroke-width="1.5"/>
      <rect x="34" y="69" width="7" height="8" rx="1.4" fill="#e8d6a8"/>
      <path d="M36 72 h3 m-3 2 h3" stroke="#8e7955" stroke-width=".7"/>
      {accessory}
    </g></svg>'''


def character_back_svg(name):
    hair, skin, coat, shirt, gold, style, _ = PALETTES[name]
    hair_length = 62 if style in (1,3) else 46
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="80" height="108" viewBox="0 0 80 108">
    <defs><linearGradient id="j" x2=".8" y2="1"><stop stop-color="{coat}"/><stop offset="1" stop-color="#283a4a"/></linearGradient></defs>
    <ellipse cx="40" cy="99" rx="24" ry="6" fill="#172c35" opacity=".22"/>
    <g stroke="#34414b" stroke-width="1" stroke-linejoin="round">
    <path d="M28 73 L27 94 Q30 98 35 96 L40 80 L44 96 Q49 98 53 94 L51 73Z" fill="#35485b"/>
    <path d="M27 93 q-6 2 -6 6 h15 l1 -5 M44 94 l-1 5 h16 q-1 -5 -8 -6" fill="#263747"/>
    <path d="M30 54 Q22 57 19 70 L17 79 q3 5 7 1 l5 -12 -2 10 q14 5 27 0 l-3 -12 6 13 q5 4 7 -1 l-7 -18 q-4 -6 -10 -6Z" fill="url(#j)"/>
    <path d="M39 58 v19 M29 63 q11 4 23 0" fill="none" stroke="#d5e2d2" stroke-opacity=".35"/>
    <path d="M35 47 v9 q5 5 11 0 v-9" fill="{skin}"/>
    <path d="M20 35 Q16 15 36 12 Q58 10 62 30 L59 {hair_length} Q40 {hair_length+8} 21 {hair_length}Z" fill="{hair}"/>
    <path d="M24 25 Q35 15 51 20 M23 31 Q30 23 36 21" fill="none" stroke="#fff" stroke-opacity=".19" stroke-width="1.5"/>
    <path d="M19 77 q-3 6 1 8 q4 1 5 -6 M57 77 q4 7 7 3 q2 -3 -2 -6" fill="{skin}"/>
    </g></svg>'''


def floor_svg(room):
    base, line = room['floor'], room['line']
    material = {
        'reception':'marble','accounting':'carpet','invoices':'wood','sales':'carpet',
        'meeting':'carpet','director':'wood','hr':'wood','archive':'tile',
        'warehouse':'tile','tax':'carpet','shop':'wood','pantry':'tile'
    }.get(room['id'],'tile')
    texture = {
        'wood':'<path d="M9 4.5 L45 22.5 M18 9 L54 27 M27 13.5 L63 31.5 M27 13.5 l-9 4.5 M45 13.5 l-9 4.5" stroke="LINE" stroke-width=".8"/><path d="M23 10 L39 18 M42 20 l13 6" stroke="#fff" opacity=".22"/>',
        'carpet':'<path d="M10 15 l20 10 M17 10 l20 10 M27 8 l20 10 M35 7 l20 10 M29 27 l20 -10" stroke="LINE" stroke-width=".7" opacity=".7"/>',
        'marble':'<path d="M4 18 L23 14 32 17 45 11 57 13 68 17 M19 26 l16 -7 13 2 14 -5" fill="none" stroke="LINE" stroke-width="1.1" opacity=".65"/>',
        'tile':'<path d="M18 9 L54 27 M54 9 L18 27" stroke="LINE" stroke-width=".8"/>'
    }[material].replace('LINE',line)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="72" height="36" viewBox="0 0 72 36">
    <defs><linearGradient id="f" x2=".7" y2="1"><stop stop-color="{base}"/><stop offset="1" stop-color="{base}" stop-opacity=".94"/></linearGradient>
    <clipPath id="d"><path d="M36 0 L72 18 36 36 0 18Z"/></clipPath></defs>
    <path d="M36 0 L72 18 36 36 0 18Z" fill="url(#f)"/>
    <g clip-path="url(#d)">{texture}</g>
    <path d="M36 .5 L71 18 36 35.5 1 18Z" fill="none" stroke="{line}" stroke-width="1"/>
    <path d="M1 18 L36 .5 71 18" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".8"/></svg>'''


def furniture_svg(kind, box, svg):
    """Isometric furniture with open legs, surface details and contact shadows."""
    if kind in SPECIAL_SPECS:
        return special_furniture(kind, box, svg)
    if kind == 'plant':
        art = '''<defs><linearGradient id="pot" x2="1" y2="1"><stop stop-color="#d69b72"/><stop offset="1" stop-color="#845944"/></linearGradient>
        <linearGradient id="leaf" x2="1" y2="1"><stop stop-color="#8db87d"/><stop offset="1" stop-color="#38765c"/></linearGradient></defs>
        <ellipse cx="28" cy="79" rx="22" ry="6" fill="#263d3a" opacity=".22"/>
        <path d="M12 58 L17 76 Q28 83 39 76 L44 58Z" fill="url(#pot)" stroke="#795b49"/>
        <ellipse cx="28" cy="58" rx="16" ry="6" fill="#dca47c"/><ellipse cx="28" cy="58" rx="12" ry="4" fill="#594738"/>
        <path d="M28 58 V23 M28 53 L14 34 M28 45 L43 27" fill="none" stroke="#52754e" stroke-width="2.5"/>
        <g fill="url(#leaf)" stroke="#477558" stroke-width=".6">
        <path d="M28 40 Q10 29 20 7 Q35 15 28 40Z"/><path d="M29 44 Q30 19 48 16 Q48 36 29 44Z"/>
        <path d="M25 50 Q6 47 5 27 Q23 27 25 50Z"/><path d="M29 54 Q34 37 50 38 Q47 53 29 54Z"/></g>
        <path d="M21 15 l7 23 M43 22 L30 42 M10 33 l14 15 M45 41 l-15 11" fill="none" stroke="#b9d19a" stroke-width=".8"/>
        <path d="M19 64 l3 10" stroke="#edbe91" opacity=".65" stroke-width="2"/>'''
        return svg(56,92,art)

    table = kind == 'table'
    cx, cy = (80,76) if table else (66,91)
    width, height = (160,105) if table else (132,112)
    def b(x,y,z,w,d,h,top,left,right):
        return box(cx+(x-y)*30,cy+(x+y)*15,z,w,d,h,top,left,right)
    wood = ('#d7ae78','#a87b50','#81593b')
    dark = ('#82969a','#536a72','#3e535b')
    art = f'<ellipse cx="{cx}" cy="{cy+1}" rx="{61 if table else 47}" ry="12" fill="#273a42" opacity=".2"/>'
    if kind in ('desk','coffee','table'):
        w,d,z = (3,1.5,29) if table else (2,1,34)
        for x,y in [(-w/2+.17,-d/2+.12),(w/2-.17,-d/2+.12),(-w/2+.17,d/2-.12),(w/2-.17,d/2-.12)]:
            art += b(x,y,0,.13,.13,z-5,*dark)
        art += b(0,0,z-6,w*.92,d*.88,3,'#9e805d','#795d45','#634a38')
        art += b(0,0,z-3,w,d,4,*wood)
        if kind == 'desk':
            art += b(-.65,.14,5,.48,.67,22,'#be9c72','#96714d','#805c3f')
            art += b(-.65,.14,16,.49,.68,1,'#d4b184','#a77e54','#8b6548')
            art += b(.08,-.2,35,.32,.32,3,*dark)
            art += b(.08,-.2,38,.1,.1,10,*dark)
            art += '<path d="M43 21 L84 41 84 63 43 43Z" fill="#2e444e" stroke="#20343e" stroke-width="1.2"/><path d="M46 25 L81 42 81 57 46 40Z" fill="#83b9b6"/>'
            art += '<path d="M49 30 l18 9 m-18 -5 l25 12 m-25 -8 l13 6" stroke="#d4e5ca" stroke-width="1.1"/><path d="M69 42 l8 4 v7 l-8 -4Z" fill="#568b94"/>'
            art += b(.18,.27,35,.65,.22,2,'#d6dfd7','#839693','#6e8281')
            art += b(.78,.15,35,.19,.22,2,'#c1d0c9','#718680','#5a716e')
        elif kind == 'coffee':
            art += b(0,0,35,.8,.65,30,'#809396','#52696d','#394f58')
            art += b(0,.25,35,.48,.28,3,'#b8c2b9','#798c88','#657777')
            art += '<path d="M56 36 l20 10 v10 l-20 -10Z" fill="#a5c2b6"/><circle cx="75" cy="48" r="2" fill="#e2bc77"/>'
        else:
            art += b(-.65,0,30,.35,.48,1,'#f3e6cc','#c9b99b','#ae9d80')
            art += b(.55,.1,30,.3,.45,1,'#e9dec6','#c9b99b','#ae9d80')
    elif kind == 'sofa':
        art += b(0,0,0,1.9,.85,7,'#729684','#506d60','#405c50')
        art += b(0,0,7,2,1,12,'#89aa94','#638575','#4e7161')
        art += b(0,-.36,17,2,.23,18,'#9db9a3','#729181','#5d7d6d')
        for x in (-.48,.48): art += b(x,.04,19,.88,.72,3,'#a8c0a9','#809e8a','#6c8b78')
        for x in (-.94,.94): art += b(x,0,16,.16,.9,9,'#9eb5a0','#708e79','#577464')
    elif kind in ('cabinet','shelf','printer','board','crate'):
        if kind in ('cabinet','shelf'):
            art += b(0,0,0,1.8,.8,46,*wood)
            for z in (11,23,35):
                art += b(0,0,z,1.82,.81,1,'#dfbd8b','#ad855b','#916943')
                art += b(0,.41,z+4,.28,.04,2,'#d9cfb4','#9d997f','#817b67')
            art += b(0,0,46,1.86,.86,3,*wood)
        elif kind == 'printer':
            art += b(0,0,0,1.8,.9,23,*dark)
            art += b(0,0,23,1.7,.85,11,'#dbe2d9','#a3b0a8','#83958e')
            art += b(0,0,34,1.45,.65,3,'#e8e6d5','#b8b7a5','#969885')
            art += b(.3,.34,24,.42,.2,2,'#6ea69a','#537d76','#41665f')
        elif kind == 'board':
            art += b(0,0,0,1.5,.25,3,*dark)
            art += b(0,0,3,.13,.13,31,*dark)
            art += b(0,0,29,1.85,.14,32,'#dae3db','#b1c3ba','#8fa59a')
        else:
            art += b(0,0,0,1.7,.85,23,*wood)
            art += b(0,0,23,1.7,.85,8,'#dfbb89','#b18b60','#967149')
            art += b(0,0,31,.22,.85,1,'#ead2a6','#d2b180','#b99765')
    return svg(width,height,art)


# width, height and ground anchor for each illustrated object
SPECIAL_SPECS = {
    'counter':(194,126,97,104), 'kiosk':(72,104,36,89), 'scanner':(132,112,66,91),
    'conference':(228,126,114,99), 'chair':(72,88,36,73), 'executive':(166,119,83,99),
    'roundtable':(104,94,52,78), 'game_table':(104,94,52,78), 'pallet':(138,105,69,86), 'display':(132,112,66,91),
    'fridge':(76,115,38,97),
}


def special_furniture(kind, box, svg):
    width,height,cx,cy = SPECIAL_SPECS[kind]
    def b(x,y,z,w,d,h,t,l,r):
        return box(cx+(x-y)*30,cy+(x+y)*15,z,w,d,h,t,l,r)
    wood=('#d6ae76','#a67c50','#805a3b')
    metal=('#81999b','#536d73','#3f5961')
    art=f'<ellipse cx="{cx}" cy="{cy+1}" rx="{min(cx-5,55)}" ry="12" fill="#20383a" opacity=".2"/>'
    if kind=='counter':
        art+=b(0,0,0,4,.85,35,'#c7a273','#94734f','#76573b')
        art+=b(0,0,4,4.02,.86,3,'#a58a63','#785e42','#674c37')
        art+=b(0,0,33,4.15,1,5,'#e3c18d','#b58d5d','#916945')
        art+=b(0,-.05,38,1.3,.42,2,'#719c96','#456d69','#345853')
        art+=b(1.25,0,38,.28,.3,6,'#e1cda2','#b09c71','#8e7955')
        art+=f'<path d="M{cx-33} {cy-17} l13 6 12 -1 -13 -6Z" fill="#d9bf86" opacity=".75"/>'
    elif kind in ('kiosk','fridge'):
        if kind=='kiosk':
            art+=b(0,0,0,.9,.8,4,*metal)
            art+=b(0,0,4,.3,.3,36,*metal)
            art+=b(0,0,39,.9,.25,24,'#73918e','#526c71','#3e555d')
            art+=f'<path d="M{cx-11} {cy-58} l21 10 v13 l-21 -10Z" fill="#99c7b6"/>'
        else:
            art+=b(0,0,0,1.05,.88,64,'#e0e6dc','#a9b9b4','#839995')
            art+=b(0,0,43,1.07,.89,1,'#c0cdc5','#81968e','#71877f')
            art+=b(.38,.42,21,.08,.1,15,*metal)
            art+=b(.38,.42,47,.08,.1,12,*metal)
    elif kind in ('conference','executive'):
        w,d,z=(5,2,31) if kind=='conference' else (3,1.4,37)
        for x in (-w/2+.2,w/2-.2):
            for y in (-d/2+.15,d/2-.15): art+=b(x,y,0,.16,.16,z-4,*metal)
        art+=b(0,0,z-4,w,d,5,*wood)
        art+=b(0,0,z+1,w*.5,d*.28,1,'#a89774','#87775b','#706147')
        if kind=='executive':
            art+=b(.6,-.25,z+2,.35,.35,5,*metal)
            art+=f'<path d="M{cx-6} {cy-z-24} l27 13 v16 l-27 -13Z" fill="#354e58"/><path d="M{cx-4} {cy-z-21} l23 11 v10 l-23 -11Z" fill="#84b6b1"/>'
        else:
            for x in (-1.5,0,1.5): art+=b(x,.55,z+2,.35,.45,1,'#f1e5cd','#c5b493','#ac9b7b')
    elif kind=='chair':
        art+=b(0,0,0,.7,.7,3,*metal)
        art+=b(0,0,3,.15,.15,15,*metal)
        art+=b(0,0,17,.9,.9,4,'#7c9d8c','#5e7c6b','#4c6858')
        art+=b(0,-.34,21,.9,.18,20,'#9bb3a0','#708f7d','#587664')
    elif kind in ('roundtable','game_table'):
        art+=f'<ellipse cx="{cx}" cy="{cy-2}" rx="21" ry="7" fill="#657b78"/>'
        art+=b(0,0,0,.3,.3,26,*metal)
        art+=f'<ellipse cx="{cx}" cy="{cy-27}" rx="39" ry="17" fill="#936b45"/><ellipse cx="{cx}" cy="{cy-31}" rx="39" ry="17" fill="#d8b181" stroke="#ac865b"/>'
        art+=f'<ellipse cx="{cx}" cy="{cy-32}" rx="28" ry="11" fill="none" stroke="#e8c99e"/>'
        if kind=='game_table':
            # A small isometric board on the tabletop.
            for i in range(4):
                for j in range(4):
                    x=cx+(i-j)*4
                    y=cy-42+(i+j)*2
                    color='#70583f' if (i+j)%2 else '#ead5ab'
                    art+=f'<path d="M{x} {y} l4 2 -4 2 -4 -2Z" fill="{color}"/>'
            for x,y,color in ((cx-7,cy-38,'#f2e1ba'),(cx+5,cy-33,'#503f35'),(cx+11,cy-36,'#503f35')):
                art+=f'<ellipse cx="{x}" cy="{y}" rx="2.5" ry="1.3" fill="{color}"/><path d="M{x-1.7} {y} l.7 -4 h2 l.7 4Z" fill="{color}"/><circle cx="{x}" cy="{y-4}" r="1.5" fill="{color}"/>'
            # A pair of cards and a die identify the shared games table.
            art+=f'<path d="M{cx+20} {cy-35} l10 5 -7 4 -10 -5Z" fill="#f1e3ca" stroke="#9b7655" stroke-width=".8"/>'
            art+=f'<path d="M{cx+22} {cy-37} l10 5 -7 4 -10 -5Z" fill="#6d9b91" stroke="#d5e5ce" stroke-width=".8"/>'
            art+=f'<path d="M{cx+23} {cy-35} l4 2 -3 2 -4 -2Z" fill="#d9bc83"/>'
            x,y=cx-27,cy-36
            art+=f'<path d="M{x} {y} l5 -2 5 2 -5 3Z" fill="#f5e7cb"/><path d="M{x} {y} l5 3 v5 l-5 -3Z" fill="#c8ae83"/><path d="M{x+5} {y+3} l5 -3 v5 l-5 3Z" fill="#9b805f"/>'
            art+=f'<circle cx="{x+5}" cy="{y}" r="1" fill="#42635b"/>'
    elif kind=='scanner':
        art+=b(0,0,0,2,1,22,*metal)
        art+=b(0,0,22,1.9,.95,8,'#dce5db','#a4b6ac','#81998f')
        art+=b(0,0,30,1.65,.75,2,'#9eb9b7','#6e8b89','#55716f')
        art+=b(.7,.25,30,.25,.25,2,'#86c1a7','#579780','#447463')
    elif kind=='pallet':
        art+=b(0,0,0,2.5,1.5,5,*wood)
        for x,y in [(-.6,-.2),(.55,-.2),(0,.48)]:
            art+=b(x,y,5,1,.65,23,'#d3aa76','#a67d50','#89613e')
            art+=b(x,y,28,.16,.65,1,'#e4c69a','#b8956c','#9c784f')
    elif kind=='display':
        art+=b(0,0,0,1.9,.85,38,*wood)
        for z in (10,23,37): art+=b(0,0,z,2,.95,2,'#e3bf89','#af8859','#916941')
        for x in (-.55,0,.55): art+=b(x,.1,25,.4,.5,8,'#b3c4b1','#819a88','#688573')
    return svg(width,height,art)


def north_furniture_svg(kind, box, svg):
    width,height,cx,cy = SPECIAL_SPECS.get(kind,(132,112,66,91))
    def b(x,y,z,w,d,h,t,l,r):
        return box(cx+(-x+y)*30,cy+(-x-y)*15,z,w,d,h,t,l,r)
    wood=('#d6ae76','#a67c50','#805a3b')
    metal=('#81999b','#536d73','#3f5961')
    art=f'<ellipse cx="{cx}" cy="{cy+1}" rx="{min(cx-5,55)}" ry="12" fill="#20383a" opacity=".2"/>'
    if kind in ('desk','executive','coffee'):
        w,d,z = (3,1.4,37) if kind=='executive' else (2,1,34)
        for x in (-w/2+.16,w/2-.16):
            for y in (-d/2+.12,d/2-.12): art+=b(x,y,0,.15,.15,z-4,*metal)
        art+=b(0,0,z-4,w,d,5,*wood)
        if kind=='coffee':
            art+=b(0,0,z+1,.8,.65,30,*metal)
            art+=b(0,0,z+29,.85,.7,2,'#a4b5b1','#788d8a','#607b76')
        else:
            art+=b(.1,-.2,z+1,.32,.32,3,*metal)
            art+=b(.1,-.2,z+4,.1,.1,10,*metal)
            art+=b(.1,-.2,z+14,1.2,.15,22,'#71878c','#435d66','#304953')
            art+=b(-.35,.3,z+1,.65,.22,2,'#cbd6cb','#879a94','#70847d')
    elif kind=='counter':
        art+=b(0,0,0,4,.85,35,'#c7a273','#94734f','#76573b')
        art+=b(0,0,33,4.15,1,5,'#e3c18d','#b58d5d','#916945')
        art+=b(0,0,38,1.3,.42,2,'#719c96','#456d69','#345853')
    elif kind in ('cabinet','display'):
        art+=b(0,0,0,1.9,.85,42,*wood)
        for z in (12,25,40): art+=b(0,0,z,1.93,.88,2,*wood)
    elif kind=='printer':
        art+=b(0,0,0,1.8,.9,23,*metal)
        art+=b(0,0,23,1.7,.85,11,'#dbe2d9','#a3b0a8','#83958e')
        art+=b(0,0,34,1.45,.65,3,'#e8e6d5','#b8b7a5','#969885')
    elif kind=='board':
        art+=b(0,0,0,1.5,.25,3,*metal)
        art+=b(0,0,3,.13,.13,31,*metal)
        art+=b(0,0,29,1.85,.14,32,'#b4c6bb','#899e93','#728c7e')
    elif kind=='fridge':
        art+=b(0,0,0,1.05,.88,64,'#e0e6dc','#a9b9b4','#839995')
        art+=b(0,0,43,1.07,.89,1,'#c0cdc5','#81968e','#71877f')
    elif kind=='sofa':
        art+=b(0,0,0,1.9,.85,7,'#729684','#506d60','#405c50')
        art+=b(0,0,7,2,1,12,'#89aa94','#638575','#4e7161')
        art+=b(0,-.36,17,2,.23,18,'#9db9a3','#729181','#5d7d6d')
        for x in (-.48,.48): art+=b(x,.04,19,.88,.72,3,'#a8c0a9','#809e8a','#6c8b78')
    else:
        return furniture_svg(kind,box,svg)
    return svg(width,height,art)
