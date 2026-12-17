# Builds the desk computer from the vinish.dev "PC Parts" pack (CC BY 4.0).
#
#   blender -b --factory-startup --python tools/pc/build_pc.py -- <parts dir> <out.glb>
#   npx gltfpack -i <out.glb> -o public/props/pc.glb -cc -kn -ke -si 0.4 -se 0.002 -vp 12 -sp
#
# (simplifying to 2 mm leaves 25k triangles, ~190 KB: the tower is never seen up close)
#
# <parts dir> holds pc-case.glb, aio-liquid-cooler.glb, ram-kit.glb, nvme-ssd.glb and sata-ssd.glb
# from https://vinish.dev/free-3d-models/pc-parts. What changes:
# - the cooler is split: the radiator goes under the top mesh with its fans blowing up, the pump
#   stands on the CPU and the two hoses are rebuilt between them;
# - the pack has no motherboard or graphics card: both are built here, plain boxes in the pack's own
#   materials (heatsinks, slots, chipset, 24-pin, a lit edge on the card), plus two sleeved cables;
# - RAM goes in the slots, the NVMe drive under its heatsink, the SATA drive on the PSU shroud;
# - every opaque material becomes one texel of a palette (see the end): the tower is a few hundred
#   pixels tall on screen, so normal maps, clearcoat and the micro textures go, and it draws in a
#   handful of calls instead of 43.
# Blender axes: z up, the case front looks to -y, the glass side is -x, the board tray is at x 0.082.
import bpy, bmesh, sys
from mathutils import Matrix, Vector

src, out = sys.argv[sys.argv.index('--') + 1:]
CREDIT = ('"PC Case", "AIO Liquid Cooler", "RAM Kit", "NVMe SSD" and "SATA SSD" by vinish.dev '
          '(https://vinish.dev/free-3d-models/), CC BY 4.0. Assembled into one computer, '
          'with a motherboard, graphics card and cables added.')

bpy.ops.wm.read_factory_settings(use_empty=True)
for name in ('pc-case', 'aio-liquid-cooler', 'ram-kit', 'nvme-ssd', 'sata-ssd'):
    bpy.ops.import_scene.gltf(filepath=f'{src}/{name}.glb')
O = bpy.data.objects

for m in bpy.data.materials:
    for link in list(m.node_tree.links if m.node_tree else ()):
        if link.to_socket.name == 'Normal':
            m.node_tree.links.remove(link)

def mat(name, color, metal=0.0, rough=0.5, emission=None):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if emission:
        b.inputs['Emission Color'].default_value = (*emission, 1)
        b.inputs['Emission Strength'].default_value = 1
    return m

PCB = mat('PCB', (0.012, 0.014, 0.017), 0.1, 0.55)
M = bpy.data.materials

def axes(x, y, z, at, anchor=(0, 0, 0)):
    """World matrix sending the part's local x/y/z axes to the given ones, `anchor` to `at`."""
    r = Matrix((x, y, z)).transposed().to_4x4()
    assert abs(r.to_3x3().determinant() - 1) < 1e-6
    return Matrix.Translation(at) @ r @ Matrix.Translation(Vector(anchor) * -1)

def place(ob, matrix):
    ob.matrix_world = matrix @ ob.matrix_world

def unparent(ob):
    w = ob.matrix_world.copy()
    ob.parent = None
    ob.matrix_world = w

# ---------------------------------------------------------------- cooler
aio = O['Liquid_Cooler']
for i in (1, 2):
    O[f'Fan_{i}'].name = f'Rad_Fan_{i}'
FANS = ['Front_Fan_1', 'Front_Fan_2', 'Front_Fan_3', 'Rear_Fan', 'Rad_Fan_1', 'Rad_Fan_2']
for name in FANS:
    unparent(O[name])
PUMP = Vector((0.05, -0.165))
pump = aio.copy()
pump.data = aio.data.copy()
pump.name = 'Pump'
bpy.context.collection.objects.link(pump)
for ob, keep_pump in ((aio, False), (pump, True)):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    mats = ob.data.materials
    drop = []
    for f in bm.faces:
        name = mats[f.material_index].name
        c = ob.matrix_world @ f.calc_center_median()
        near = (c.xy - PUMP).length < 0.07
        # the hoses are remade; the bracket's thumbscrews are 3,900 faces too small to see
        if name.startswith('Sleeve') or near != keep_pump or (near and name.startswith('Screw')):
            drop.append(f)
    bmesh.ops.delete(bm, geom=drop, context='FACES')
    bm.to_mesh(ob.data)
    bm.free()

X_S = 0.0744  # board surface; parts rise from it towards the glass (-x)
# Radiator under the top mesh, offset to the glass so it clears the board's heatsinks.
# Cooler space: the radiator runs along x, its fittings at x 0.152, y +-0.018, z 0.016.
R = Vector((-0.035, -0.043, 0.465))
for ob in (aio, O['Rad_Fan_1'], O['Rad_Fan_2']):
    place(ob, axes((0, 1, 0), (1, 0, 0), (0, 0, -1), R))
# Pump on the socket (behind the tray's CPU cutout); its fittings point up, at local
# x 0.094, y -0.177 / -0.153, z 0.022.
P = Vector((0.069, 0.281, 0.29))
place(pump, axes((0, 0, 1), (0, 1, 0), (-1, 0, 0), P))

def tube(name, points, radius, material, tangents):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 2
    cu.resolution_u = 10
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(points) - 1)
    for p, co in zip(sp.bezier_points, points):
        p.co = co
        p.handle_left_type = p.handle_right_type = 'AUTO'
    # fix the ends' directions so the tube leaves each fitting straight
    for p, (d, k) in zip((sp.bezier_points[0], sp.bezier_points[-1]), tangents):
        p.handle_left_type = p.handle_right_type = 'FREE'
        p.handle_right = p.co + Vector(d) * k
        p.handle_left = p.co - Vector(d) * k
    ob = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(ob)
    cu.materials.append(material)
    return ob

SLEEVE = M['Sleeve']
# the inner hose takes the near fitting, the outer one loops around it
for i, (dx, py, bulge) in enumerate(((0.018, -0.177, 0.026), (-0.018, -0.153, 0.05))):
    start = R + Vector((dx, 0.152, -0.016))
    end = P + Vector((-0.022, py, 0.094))
    mid = Vector((0.5 * (start.x + end.x), start.y + bulge, 0.44 - 0.006 * i))
    tube(f'Hose_{i}', (start, mid, end), 0.0048, SLEEVE, (((0, 1, 0), 0.03), ((0, 0, -1), 0.03)))

# ---------------------------------------------------------------- memory and drives
for i, y in ((1, 0.058), (2, 0.042)):
    stick = O[f'Ram_Stick_{i}']
    unparent(stick)
    place(stick, axes((0, -1, 0), (0, 0, 1), (-1, 0, 0), (X_S - 0.002, y, 0.355), (-0.012 if i == 1 else 0.012, 0, 0.006)))
bpy.data.objects.remove(O['Ram_Stand'])

ON_BOARD = ((0, 1, 0), (0, 0, -1), (-1, 0, 0))  # lying flat on the board, long side front to back
place(O['Nvme_Ssd'], axes(*ON_BOARD, (X_S - 0.0025, 0.07, 0.214)))
place(O['Heatsink'], axes(*ON_BOARD, (X_S - 0.0047, 0.07, 0.214), (0.0005, -0.034, 0)))
place(O['SATA_SSD'], axes((0, 1, 0), (-1, 0, 0), (0, 0, 1), (-0.05, -0.06, 0.108), (0.002, 0, 0)))

# ---------------------------------------------------------------- motherboard and graphics card
board = bpy.data.meshes.new('Board')
slots = [PCB, M['Alu_Black'], M['Dark_Plastic'], M['Port_Metal'], M['Dark'], M['Alu'], M['LED_White'], M['LED_Cyan']]
for m in slots:
    board.materials.append(m)
bm = bmesh.new()

def box(lo, hi, m):
    verts = bmesh.ops.create_cube(bm, size=1)['verts']
    for v in verts:
        v.co = Vector(lo[i] + (hi[i] - lo[i]) * (v.co[i] + 0.5) for i in range(3))
    for f in {f for v in verts for f in v.link_faces}:
        f.material_index = slots.index(m)

def part(y0, y1, z0, z1, h, m, base=X_S):
    """A block on the board: y and z ranges, rising h towards the glass."""
    box((base - h, y0, z0), (base, y1, z1), m)

box((X_S - 0.0016, -0.032, 0.15), (X_S, 0.212, 0.455), PCB)
# power stage: fins above the socket, a cover over the rear I/O with a light line
part(0.07, 0.19, 0.415, 0.447, 0.011, M['Alu_Black'])
for k in range(10):
    y = 0.074 + k * 0.0118
    part(y, y + 0.0058, 0.415, 0.447, 0.029, M['Alu'])
part(0.188, 0.212, 0.29, 0.455, 0.034, M['Alu_Black'])
part(0.195, 0.199, 0.302, 0.443, 0.0005, M['LED_White'], X_S - 0.034)
part(0.168, 0.187, 0.3, 0.412, 0.022, M['Alu_Black'])
# memory slots with latches
for y in (0.066, 0.058, 0.05, 0.042):
    part(y - 0.0028, y + 0.0028, 0.283, 0.427, 0.0075, M['Dark_Plastic'])
    for z0, z1 in ((0.427, 0.434), (0.276, 0.283)):
        part(y - 0.0032, y + 0.0032, z0, z1, 0.011, M['Dark_Plastic'])
# expansion slots: the card's x16, a short x1 and a reinforced x16 below
for z, y0 in ((0.272, 0.105), (0.205, 0.165), (0.17, 0.105)):
    part(y0, 0.194, z - 0.0045, z + 0.0045, 0.0112, M['Port_Metal'] if y0 == 0.105 else M['Dark_Plastic'])
    part(y0 + 0.002, 0.192, z - 0.0015, z + 0.0015, 0.0002, M['Dark'], X_S - 0.0112)
# chipset, 24-pin and SATA ports on the front edge
part(-0.02, 0.04, 0.155, 0.19, 0.01, M['Alu_Black'])
part(-0.017, 0.037, 0.171, 0.174, 0.0004, M['Alu'], X_S - 0.01)
part(-0.031, -0.019, 0.33, 0.39, 0.016, M['Dark_Plastic'])
for z in (0.2, 0.215, 0.23):
    part(-0.031, -0.022, z, z + 0.01, 0.008, M['Dark_Plastic'])
# graphics card: shroud, backplate, a lit edge towards the glass, bracket and power plug
box((-0.046, -0.068, 0.228), (0.066, 0.205, 0.268), M['Dark_Plastic'])
box((-0.046, -0.068, 0.268), (0.068, 0.205, 0.276), M['Alu_Black'])
box((-0.0466, -0.055, 0.244), (-0.046, 0.17, 0.249), M['LED_Cyan'])
box((-0.05, 0.205, 0.222), (0.07, 0.212, 0.282), M['Port_Metal'])
box((-0.058, 0.0, 0.24), (-0.046, 0.025, 0.262), M['Dark_Plastic'])
bm.to_mesh(board)
bm.free()
bpy.context.collection.objects.link(bpy.data.objects.new('Board', board))

# sleeved cables into the tray's cable holes
tube('Cable_24pin', ((X_S - 0.016, -0.025, 0.36), (0.045, -0.06, 0.362), (0.085, -0.115, 0.36)), 0.007, SLEEVE,
     (((-1, 0, 0), 0.02), ((1, 0, 0), 0.02)))
tube('Cable_GPU', ((-0.058, 0.0125, 0.251), (-0.074, -0.05, 0.272), (-0.02, -0.096, 0.284), (0.085, -0.115, 0.277)),
     0.0045, SLEEVE, (((-1, 0, 0), 0.015), ((1, 0, 0), 0.02)))

# ---------------------------------------------------------------- one mesh, the fans apart
bpy.context.view_layer.update()
for ob in O:
    if ob.type == 'MESH':
        w = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
        print(f'{ob.name:14}', *(f'{min(p[i] for p in w):.3f}..{max(p[i] for p in w):.3f}' for i in range(3)))
# Each fan keeps its own node, origin on the hub, axes along the world's: the page spins the
# front and rear fans about glTF z and the radiator fans about glTF y.
# Fans sharing a mesh share a rotation, so it can go into the mesh once. Their origins are on the hub.
turned = {}
for name in FANS:
    ob = O[name]
    loc, rot, scale = ob.matrix_world.decompose()
    if ob.data.name in turned:
        assert rot.rotation_difference(turned[ob.data.name]).angle < 1e-4
    else:
        ob.data.transform(Matrix.LocRotScale(None, rot, scale))
        turned[ob.data.name] = rot
    ob.matrix_world = Matrix.Translation(loc)
bpy.ops.object.select_all(action='DESELECT')
for ob in list(O):
    if ob.type == 'CURVE':
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
bpy.ops.object.convert(target='MESH')
bpy.ops.object.select_all(action='DESELECT')
for ob in O:
    if ob.type == 'MESH' and ob.name not in FANS:
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
bpy.context.view_layer.objects.active = O['Pc_Case']
bpy.ops.object.join()
O['Pc_Case'].name = 'PC'
O['PC']['credit'] = CREDIT

# ---------------------------------------------------------------- one palette material
# Opaque materials become texels of three 32x1 textures (colour, roughness/metal, glow) sampled
# with nearest filtering. The perforated mesh (alpha mask) and the glass keep their own.
KEEP = {'Mesh', 'Glass'}
W = 32

def srgb(c):
    return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055

def linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def image_behind(socket):
    for link in socket.links:
        if link.from_node.type == 'TEX_IMAGE':
            return link.from_node.image
        for s in link.from_node.inputs:
            if (img := image_behind(s)):
                return img

entries = {}
def texel(m):
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs
    color = b['Base Color'].default_value[:3]
    if (img := image_behind(b['Base Color'])):  # a micro texture with no factor: keep its average
        px = img.pixels[:]
        color = [linear(sum(px[k::4]) * 4 / len(px)) for k in range(3)]
    glow = [c * b['Emission Strength'].default_value for c in b['Emission Color'].default_value[:3]]
    # the page has no environment map, where a full metal reads black: keep half of each colour diffuse
    metal = min(b['Metallic'].default_value, 0.5)
    key = tuple(round(v, 4) for v in (*color, *glow, b['Roughness'].default_value, metal))
    return entries.setdefault(key, len(entries))

pal = bpy.data.materials.new('Palette')
for ob in [O['PC']] + [O[n] for n in FANS]:
    me = ob.data
    if 'Palette' in me.materials:
        continue  # a fan mesh shared with one already done
    index = [None if m.name in KEEP else texel(m) for m in me.materials]
    me.materials.append(pal)
    uv = (me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name='UVMap')).data
    for poly in me.polygons:
        if (t := index[poly.material_index]) is not None:
            poly.material_index = len(index)
            for li in poly.loop_indices:
                uv[li].uv = ((t + 0.5) / W, 0.5)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.material_slot_remove_unused()
assert len(entries) <= W, len(entries)

def strip(name, colorspace, pick):
    img = bpy.data.images.new(name, W, 1)
    img.colorspace_settings.name = colorspace
    px = [0.0, 0.0, 0.0, 1.0] * W
    for key, t in entries.items():
        px[4 * t:4 * t + 3] = pick(key)
    img.pixels = px
    img.file_format = 'PNG'
    img.pack()
    return img

nt = pal.node_tree
bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
def sample(img):
    node = nt.nodes.new('ShaderNodeTexImage')
    node.image = img
    node.interpolation = 'Closest'
    return node.outputs['Color']
nt.links.new(sample(strip('palette-color', 'sRGB', lambda k: [srgb(c) for c in k[:3]])), bsdf.inputs['Base Color'])
nt.links.new(sample(strip('palette-glow', 'sRGB', lambda k: [srgb(c) for c in k[3:6]])), bsdf.inputs['Emission Color'])
bsdf.inputs['Emission Strength'].default_value = 2  # LEDs past the page's bloom threshold
split = nt.nodes.new('ShaderNodeSeparateColor')
nt.links.new(sample(strip('palette-surface', 'Non-Color', lambda k: (0, k[6], k[7]))), split.inputs['Color'])
nt.links.new(split.outputs['Green'], bsdf.inputs['Roughness'])
nt.links.new(split.outputs['Blue'], bsdf.inputs['Metallic'])
bpy.ops.outliner.orphans_purge(do_recursive=True)

tris = sum(len(p.vertices) - 2 for ob in O if ob.type == 'MESH' for p in ob.data.polygons)
print(f'PC built: {len(O)} objects, {tris} triangles, {len(entries)} palette entries')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_copyright=CREDIT,
                          export_extras=True, export_image_format='AUTO', export_cameras=False, export_lights=False)
