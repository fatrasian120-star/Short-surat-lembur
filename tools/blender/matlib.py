# Blender (bpy) node-based procedural PBR materials, baked to image maps (color / roughness / normal) for Three.js
import bpy, sys, os, math
OUT = sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'tex'
SIZE = int(os.environ.get('SIZE', 1024)); SAMPLES = int(os.environ.get('SAMPLES', 12))
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
sc.render.bake.use_pass_direct = False; sc.render.bake.use_pass_indirect = False; sc.render.bake.margin = 8
sc.view_settings.view_transform = 'Standard'

class B:
    def __init__(s, nt): s.nt = nt
    def n(s, typ, **kw):
        node = s.nt.nodes.new(typ)
        for k, v in kw.items():
            if k.startswith('i_'): node.inputs[k[2:].replace('_', ' ')].default_value = v
            else: setattr(node, k, v)
        return node
    def link(s, a, b): s.nt.links.new(a, b)
    def noise(s, vec, scale, detail=5, rough=0.55, dist=0.0, **kw):
        nd = s.n('ShaderNodeTexNoise', i_Scale=scale, i_Detail=detail, i_Roughness=rough, **kw); s.link(vec, nd.inputs['Vector']); nd.inputs['Distortion'].default_value = dist; return nd.outputs['Fac']
    def vor(s, vec, scale, out='Distance', feat='F1', rand=1.0):
        v = s.n('ShaderNodeTexVoronoi', feature=feat, i_Scale=scale, i_Randomness=rand); s.link(vec, v.inputs['Vector']); return v.outputs[out]
    def ramp(s, fac, stops):
        r = s.n('ShaderNodeValToRGB'); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(0.5)
        for el, (p, c) in zip(e, stops): el.position = p; el.color = c
        s.link(fac, r.inputs['Fac']); return r.outputs['Color']
    def mapr(s, fac, a, b, c=0, d=1):
        m = s.n('ShaderNodeMapRange', i_From_Min=a, i_From_Max=b, i_To_Min=c, i_To_Max=d, clamp=True); s.link(fac, m.inputs['Value']); return m.outputs['Result']
    def mix(s, fac, a, b):
        m = s.n('ShaderNodeMix', data_type='RGBA'); s.link(fac, m.inputs['Factor']); s.link(a, m.inputs['A']) if not isinstance(a, tuple) else m.inputs['A'].__setattr__('default_value', a)
        s.link(b, m.inputs['B']) if not isinstance(b, tuple) else m.inputs['B'].__setattr__('default_value', b); return m.outputs['Result']
    def math(s, op, a, b=None):
        m = s.n('ShaderNodeMath', operation=op, use_clamp=False)
        for i, x in enumerate((a, b)):
            if x is None: continue
            if isinstance(x, (int, float)): m.inputs[i].default_value = x
            else: s.link(x, m.inputs[i])
        return m.outputs[0]
    def mapping(s, uv, sc_):
        mp = s.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = sc_; s.link(uv, mp.inputs['Vector']); return mp.outputs[0]

def wood_planks(b, uv):
    p = b.mapping(uv, (4, 1, 1)); g = b.mapping(uv, (4, 14, 1))
    br = b.n('ShaderNodeTexBrick', i_Scale=1, i_Mortar_Size=0.012, i_Mortar_Smooth=0.1, i_Bias=0.0, i_Brick_Width=1.0, i_Row_Height=0.25, offset=0.0, offset_frequency=2, i_Color1=(1, 1, 1, 1), i_Color2=(1, 1, 1, 1), i_Mortar=(0, 0, 0, 1))
    b.link(uv, br.inputs['Vector']); br.inputs['Scale'].default_value = 1
    plank_id = b.vor(g, 1.0, 'Color')  # per-plank tone variation via cell colour
    grain_v = b.mapping(uv, (3, 40, 1)); distort = b.noise(b.mapping(uv, (2, 6, 1)), 3, 6, 0.6)
    gw = b.n('ShaderNodeTexWave', wave_type='BANDS', bands_direction='X', i_Scale=1, i_Distortion=6, i_Detail=5, i_Detail_Scale=2, i_Detail_Roughness=0.6); b.link(b.mapping(uv, (1, 7, 1)), gw.inputs['Vector'])
    fine = b.noise(b.mapping(uv, (1, 60, 1)), 6, 4, 0.5)
    tone = b.noise(b.mapping(uv, (1, 9, 1)), 2.0, 2)
    base = b.ramp(b.math('ADD', b.math('MULTIPLY', gw.outputs[0], 0.6), b.math('MULTIPLY', fine, 0.4)), [(0.2, (0.20, 0.10, 0.045, 1)), (0.8, (0.43, 0.25, 0.12, 1))])
    base = b.mix(b.mapr(tone, 0.3, 0.7, 0, 0.5), base, (0.26, 0.14, 0.07, 1))
    seam = br.outputs['Fac']
    col = b.mix(seam, base, (0.03, 0.015, 0.008, 1))
    rough = b.mapr(fine, 0, 1, 0.45, 0.85)
    h = b.math('ADD', b.math('MULTIPLY', gw.outputs[0], 0.25), b.math('MULTIPLY', b.math('SUBTRACT', 1.0, seam), 0.8)); h = b.math('ADD', h, b.math('MULTIPLY', fine, 0.2))
    return col, rough, h, 0.5

def ceramic_tile(b, uv):
    br = b.n('ShaderNodeTexBrick', i_Scale=4, i_Mortar_Size=0.03, i_Mortar_Smooth=0.15, i_Brick_Width=1.0, i_Row_Height=1.0, offset=0.0, i_Color1=(0.86, 0.80, 0.66, 1), i_Color2=(0.78, 0.71, 0.57, 1), i_Mortar=(0.34, 0.31, 0.27, 1)); b.link(uv, br.inputs['Vector'])
    dirt = b.noise(b.mapping(uv, (6, 6, 1)), 5, 6); speck = b.vor(b.mapping(uv, (60, 60, 1)), 1.0)
    col = b.mix(b.mapr(dirt, 0.4, 0.8, 0, 0.35), br.outputs['Color'], (0.45, 0.38, 0.27, 1))
    col = b.mix(b.mapr(speck, 0.0, 0.1, 0.12, 0), col, (0.3, 0.26, 0.2, 1))
    rough = b.mapr(b.math('ADD', b.math('MULTIPLY', br.outputs['Fac'], 0.0), dirt), 0, 1, 0.22, 0.75)
    h = b.math('ADD', b.math('MULTIPLY', b.math('SUBTRACT', 1.0, br.outputs['Fac']), 0.0), b.math('MULTIPLY', b.mapr(br.outputs['Fac'], 0, 1, 0.0, 1), 0.0)); h = b.math('MULTIPLY', b.math('SUBTRACT', 1.0, br.outputs['Fac']), 0.6)
    h = b.math('ADD', h, b.math('MULTIPLY', dirt, 0.05)); h = b.math('ADD', h, b.math('MULTIPLY', speck, 0.03))
    return col, rough, h, 0.6

def plaster(b, uv):
    n1 = b.noise(b.mapping(uv, (3, 3, 1)), 2, 6, 0.6); n2 = b.noise(b.mapping(uv, (14, 14, 1)), 14, 6, 0.6); stain = b.noise(b.mapping(uv, (1.2, 4, 1)), 1.4, 4)
    crack = b.vor(b.mapping(uv, (5, 5, 1)), 1.0, 'Distance', 'DISTANCE_TO_EDGE', 1.0)
    crackm = b.math('MULTIPLY', b.mapr(crack, 0.0, 0.012, 1, 0), b.mapr(b.noise(b.mapping(uv, (3, 3, 1)), 3, 3), 0.55, 0.7, 0, 1))
    col = b.mix(b.mapr(n1, 0.3, 0.7, 0, 1), (0.74, 0.88, 0.76, 1), (0.82, 0.93, 0.83, 1))
    col = b.mix(b.mapr(stain, 0.45, 0.8, 0, 0.5), col, (0.46, 0.56, 0.44, 1))
    col = b.mix(b.math('MULTIPLY', crackm, 0.9), col, (0.28, 0.33, 0.28, 1))
    rough = b.mapr(n2, 0, 1, 0.78, 1.0)
    h = b.math('ADD', b.math('MULTIPLY', n2, 0.3), b.math('MULTIPLY', n1, 0.2)); h = b.math('SUBTRACT', h, b.math('MULTIPLY', crackm, 0.25))
    return col, rough, h, 0.5

def dirt(b, uv):
    big = b.noise(b.mapping(uv, (3, 3, 1)), 2, 6); mid = b.noise(b.mapping(uv, (12, 12, 1)), 10, 6, 0.65); peb = b.vor(b.mapping(uv, (16, 16, 1)), 1.0)
    pm = b.mapr(peb, 0.0, 0.35, 1, 0)
    col = b.ramp(b.math('ADD', b.math('MULTIPLY', big, 0.5), b.math('MULTIPLY', mid, 0.5)), [(0.15, (0.20, 0.09, 0.05, 1)), (0.85, (0.66, 0.38, 0.22, 1))])
    col = b.mix(b.math('MULTIPLY', pm, 0.6), col, (0.78, 0.66, 0.52, 1))
    rough = b.mapr(mid, 0, 1, 0.85, 1.0)
    h = b.math('ADD', b.math('MULTIPLY', pm, 0.7), b.math('MULTIPLY', mid, 0.35))
    return col, rough, h, 0.8

def grass(b, uv):
    a = b.noise(b.mapping(uv, (4, 4, 1)), 3, 6); fine = b.noise(b.mapping(uv, (60, 60, 1)), 40, 3, 0.7); blades = b.vor(b.mapping(uv, (90, 90, 1)), 1.0)
    col = b.ramp(b.math('ADD', b.math('MULTIPLY', a, 0.6), b.math('MULTIPLY', fine, 0.4)), [(0.2, (0.06, 0.18, 0.03, 1)), (0.55, (0.17, 0.38, 0.07, 1)), (0.9, (0.36, 0.55, 0.14, 1))])
    col = b.mix(b.mapr(a, 0.62, 0.85, 0, 0.45), col, (0.52, 0.45, 0.2, 1))
    return col, b.mapr(fine, 0, 1, 0.8, 1.0), b.math('ADD', b.mapr(blades, 0, 0.3, 0.6, 0), b.math('MULTIPLY', fine, 0.4)), 0.45

def roof_tile(b, uv):
    br = b.n('ShaderNodeTexBrick', i_Scale=1, i_Mortar_Size=0.03, i_Mortar_Smooth=0.4, i_Brick_Width=0.5, i_Row_Height=0.3, offset=0.5, offset_frequency=2, i_Color1=(0.65, 0.22, 0.12, 1), i_Color2=(0.52, 0.16, 0.09, 1), i_Mortar=(0.12, 0.05, 0.03, 1)); b.link(b.mapping(uv, (6, 6, 1)), br.inputs['Vector'])
    moss = b.noise(b.mapping(uv, (5, 5, 1)), 3, 6, 0.6); grime = b.noise(b.mapping(uv, (20, 20, 1)), 18, 5)
    col = b.mix(b.mapr(moss, 0.55, 0.75, 0, 0.55), br.outputs['Color'], (0.22, 0.33, 0.12, 1))
    col = b.mix(b.mapr(grime, 0.4, 0.8, 0, 0.35), col, (0.2, 0.1, 0.07, 1))
    h = b.math('ADD', b.math('MULTIPLY', br.outputs['Fac'], 0.8), b.math('MULTIPLY', grime, 0.1))
    return col, b.mapr(grime, 0, 1, 0.55, 0.95), h, 0.9

def bamboo(b, uv):
    gw = b.n('ShaderNodeTexWave', wave_type='BANDS', bands_direction='X', i_Scale=1, i_Distortion=3, i_Detail=4, i_Detail_Scale=3); b.link(b.mapping(uv, (30, 1, 1)), gw.inputs['Vector'])
    node = b.n('ShaderNodeTexWave', wave_type='BANDS', bands_direction='Y', i_Scale=1, i_Distortion=0.6, i_Detail=2); b.link(b.mapping(uv, (1, 3, 1)), node.inputs['Vector'])
    nodeline = b.mapr(node.outputs[0], 0.0, 0.08, 1, 0) if False else b.math('POWER', b.math('MAXIMUM', node.outputs[0], 0.0), 14.0)
    fib = b.noise(b.mapping(uv, (40, 2, 1)), 8, 5)
    col = b.ramp(b.math('ADD', b.math('MULTIPLY', gw.outputs[0], 0.35), b.math('MULTIPLY', fib, 0.65)), [(0.15, (0.55, 0.42, 0.10, 1)), (0.85, (0.82, 0.71, 0.28, 1))])
    col = b.mix(nodeline, col, (0.28, 0.2, 0.04, 1))
    return col, b.mapr(fib, 0, 1, 0.35, 0.6), b.math('ADD', b.math('MULTIPLY', nodeline, 0.8), b.math('MULTIPLY', fib, 0.15)), 0.5

def tin_roof(b, uv):
    w = b.n('ShaderNodeTexWave', wave_type='BANDS', bands_direction='X', wave_profile='SIN', i_Scale=1, i_Distortion=0.0, i_Detail=0); b.link(b.mapping(uv, (14, 1, 1)), w.inputs['Vector'])
    rust = b.noise(b.mapping(uv, (4, 4, 1)), 3, 6, 0.65); streak = b.noise(b.mapping(uv, (40, 1.5, 1)), 5, 4)
    rm = b.mapr(b.math('ADD', b.math('MULTIPLY', rust, 0.7), b.math('MULTIPLY', streak, 0.4)), 0.55, 0.95, 0, 1)
    col = b.mix(rm, (0.58, 0.61, 0.63, 1), (0.36, 0.17, 0.07, 1)); col = b.mix(b.math('MULTIPLY', w.outputs[0], 0.5), col, (0.72, 0.74, 0.75, 1))
    return col, b.mapr(rm, 0, 1, 0.35, 0.85), b.math('ADD', b.math('MULTIPLY', w.outputs[0], 1.0), b.math('MULTIPLY', rust, 0.15)), 1.4

LIB = dict(wood_planks=wood_planks, ceramic_tile=ceramic_tile, plaster=plaster, dirt=dirt, grass=grass, roof_tile=roof_tile, bamboo=bamboo, tin_roof=tin_roof)

def bake(name, fn):
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    bpy.ops.mesh.primitive_plane_add(size=2); o = bpy.context.object
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.unwrap(); bpy.ops.object.mode_set(mode='OBJECT')
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); b = B(nt)
    out = b.n('ShaderNodeOutputMaterial'); bsdf = b.n('ShaderNodeBsdfPrincipled'); b.link(bsdf.outputs[0], out.inputs[0])
    uv = b.n('ShaderNodeTexCoord').outputs['UV']
    col, rough, h, strength = fn(b, uv)
    b.link(col, bsdf.inputs['Base Color']); b.link(rough, bsdf.inputs['Roughness'])
    bump = b.n('ShaderNodeBump', i_Strength=strength, i_Distance=0.02); b.link(h, bump.inputs['Height']); b.link(bump.outputs[0], bsdf.inputs['Normal'])
    o.data.materials.append(m)
    for typ, suffix, cs in (('DIFFUSE', 'color', 'sRGB'), ('ROUGHNESS', 'rough', 'Non-Color'), ('NORMAL', 'normal', 'Non-Color')):
        img = bpy.data.images.new(f'{name}_{suffix}', SIZE, SIZE, float_buffer=False); img.colorspace_settings.name = cs
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n
        bpy.ops.object.bake(type=typ)
        img.filepath_raw = f'{OUT}/{name}_{suffix}.png'; img.file_format = 'PNG'; img.save()
        nt.nodes.remove(n)
    print('baked', name, flush=True)

only = os.environ.get('ONLY')
for k, f in LIB.items():
    if only and k not in only.split(','): continue
    bake(k, f)
