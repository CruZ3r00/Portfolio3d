# Builds the site's avatar from the rigged base model (hoodie-teen-rigged.blend).
#
#   blender --background --disable-autoexec <base.blend> --python tools/avatar/build_avatar.py -- \
#       public/avatar/filippo.glb public/avatar/hoodie-kid.webp
#
# What it changes on the base, which otherwise stays as it is:
# - the hoodie becomes all black (the light stripe too) in the base colour texture; the original
#   (green) texture is saved apart for the child;
# - the face moves a little towards Filippo's: a rounder lower face, dark brown hair, a short
#   beard and a light moustache painted on the skin;
# - the mesh is decimated (300k faces is too heavy for a phone), keeping more detail on the face,
#   and the textures go to 1024 px; only the walk clip is kept; the bind pose is the A-pose.
import bpy, math, os, sys
import numpy as np

args = sys.argv[sys.argv.index('--') + 1:]
OUT_GLB, OUT_KID = args[0], args[1]

FACES = 60000
BLACK = 0.11  # hoodie tone (sRGB) at the hoodie's mean brightness
HEAD = np.array((-0.004, 0.035, 1.535), np.float32)  # head centre, bind pose (Blender: z up, front is -y)

arm = bpy.data.objects['Armature']
ob = bpy.data.objects['char1']

# ---------------------------------------------------------------- pose and clips
arm.animation_data.action = None
for a in list(bpy.data.actions):
    if a.name != 'walk':
        bpy.data.actions.remove(a)
for pb in arm.pose.bones:
    pb.location = (0, 0, 0)
    pb.rotation_quaternion = (1, 0, 0, 0)
    pb.scale = (1, 1, 1)
walk = bpy.data.actions['walk']
walk.use_fake_user = True
arm.data.pose_position = 'REST'  # positions below are measured on the bind pose


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, k=2):
    out = np.zeros_like(a)
    for dy in range(-k, k + 1):
        for dx in range(-k, k + 1):
            out += np.roll(np.roll(a, dy, 0), dx, 1)
    return out / (2 * k + 1) ** 2


# ---------------------------------------------------------------- mesh data (world space, bind pose)
me = ob.data
mw = np.array(ob.matrix_world, np.float32)
co = np.zeros((len(me.vertices), 3), np.float32)
me.vertices.foreach_get('co', co.ravel())
wco = co @ mw[:3, :3].T + mw[:3, 3]
me.calc_loop_triangles()
nt = len(me.loop_triangles)
tri_loops = np.zeros(nt * 3, np.int32)
me.loop_triangles.foreach_get('loops', tri_loops)
tri_verts = np.zeros(nt * 3, np.int32)
me.loop_triangles.foreach_get('vertices', tri_verts)
uv = np.zeros((len(me.loops), 2), np.float32)
me.uv_layers.active.data.foreach_get('uv', uv.ravel())

img = bpy.data.images['hoodie-teen-rigged_basecolor']
W, H = img.size
px = np.array(img.pixels[:], dtype=np.float32).reshape(H, W, 4)
orig = px[..., :3].copy()

tuv = uv[tri_loops].reshape(nt, 3, 2) * (W, H)  # pixel space
tpos = wco[tri_verts].reshape(nt, 3, 3)
cen = tpos.mean(1)
cuv = tuv.mean(1)
ccol = orig[np.clip(cuv[:, 1].astype(int), 0, H - 1), np.clip(cuv[:, 0].astype(int), 0, W - 1)]


def raster(ids, out, value=False):
    """Fill the texels of triangles `ids`: out[texel] = 1, or (value) the 3D position at the texel"""
    for t in ids:
        (ax, ay), (bx, by), (cx, cy) = tuv[t]
        x0, x1 = int(max(0, math.floor(min(ax, bx, cx)))), int(min(W - 1, math.ceil(max(ax, bx, cx))))
        y0, y1 = int(max(0, math.floor(min(ay, by, cy)))), int(min(H - 1, math.ceil(max(ay, by, cy))))
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-9:
            continue
        l1 = ((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / d
        l2 = ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / d
        l3 = 1 - l1 - l2
        inside = (l1 > -0.02) & (l2 > -0.02) & (l3 > -0.02)
        rows, cols = (gy[inside] - 0.5).astype(int), (gx[inside] - 0.5).astype(int)
        if value:
            p = tpos[t]
            out[rows, cols] = l1[inside, None] * p[0] + l2[inside, None] * p[1] + l3[inside, None] * p[2]
        else:
            out[rows, cols] = 1


# ---------------------------------------------------------------- the child keeps the original texture
kid = bpy.data.images.new('hoodie-kid', W, H, alpha=False)
kid.pixels = px.ravel()
kid.scale(1024, 1024)
kid.filepath_raw = os.path.abspath(OUT_KID)
kid.file_format = 'WEBP'
kid.save()

# ---------------------------------------------------------------- an all-black hoodie
mx = orig.max(-1)
mn = orig.min(-1)
d = np.maximum(mx - mn, 1e-5)
r, g, b = orig[..., 0], orig[..., 1], orig[..., 2]
hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6
sat = d / np.maximum(mx, 1e-5)
green = np.clip(blur(((hue > 0.17) & (hue < 0.47) & (sat > 0.12) & (mx > 0.08)).astype(np.float32)) * 1.6 - 0.3, 0, 1)

# the light stripe: pale triangles on the torso and sleeves (not the T-shirt in the neckline, not the shoes)
cmx = ccol.max(1)
csat = (cmx - ccol.min(1)) / np.maximum(cmx, 1e-5)
x, y, z = cen[:, 0], cen[:, 1], cen[:, 2]
shirt = (np.abs(x) < 0.11) & (y < 0.04) & (z > 1.28)
bluish = ccol[:, 2] > ccol[:, 0] + 0.02  # faded denim is pale too
stripe_ids = np.nonzero((cmx > 0.45) & (csat < 0.2) & ~bluish & (z > 0.78) & (z < 1.47) & ~shirt)[0]
stripe = np.zeros((H, W), np.float32)
raster(stripe_ids, stripe)
stripe = np.clip(blur(stripe, 1) * 2, 0, 1)
print('stripe triangles', len(stripe_ids), 'texels', int((stripe > 0.5).sum()))

# every hoodie triangle, grown a few texels: the island borders keep light specks the colour masks miss
cmn = ccol.min(1)
cd = np.maximum(cmx - cmn, 1e-5)
chue = np.where(cmx == ccol[:, 0], ((ccol[:, 1] - ccol[:, 2]) / cd) % 6, np.where(cmx == ccol[:, 1], (ccol[:, 2] - ccol[:, 0]) / cd + 2, (ccol[:, 0] - ccol[:, 1]) / cd + 4)) / 6
cgreen = (chue > 0.17) & (chue < 0.47) & (csat > 0.12) & (z > 0.78) & ~shirt
hoodie = np.zeros((H, W), np.float32)
raster(np.nonzero(cgreen)[0], hoodie)
stripe = np.maximum(stripe, (blur(hoodie, 3) > 0.01) * (1 - green) * smooth(0.25, 0.45, mx))  # only the light ones

lum = orig @ np.array([0.2126, 0.7152, 0.0722], np.float32)
light = stripe * smooth(0.3, 0.12, sat) * smooth(0.4, 0.6, mx)  # texels of the stripe's own colour
mean_g = float(lum[green > 0.9].mean())
mean_l = float(lum[light > 0.9].mean()) if (light > 0.9).any() else mean_g
cloth = np.maximum(green, stripe)
dark = np.clip(lum / (mean_g + (mean_l - mean_g) * light) * BLACK, 0, 1)[..., None]
col = orig * (1 - cloth[..., None]) + dark * cloth[..., None]
print('hoodie luminance', round(mean_g, 3), 'stripe', round(mean_l, 3))

# ---------------------------------------------------------------- face: dark brown hair, short beard, light moustache
near_head = np.linalg.norm(cen - HEAD, axis=1) < 0.25
hair = np.zeros((H, W), np.float32)
raster(np.nonzero(near_head & (cmx < 0.16) & (z > 1.44))[0], hair)
hair *= smooth(0.3, 0.18, mx)  # only the dark texels of those triangles
col = col * (1 + hair[..., None] * (np.array((1.7, 1.45, 1.3), np.float32) - 1))

skin_t = (ccol[:, 0] > ccol[:, 2] + 0.12) & (cmx > 0.45)
pos = np.zeros((H, W, 3), np.float32)
raster(np.nonzero(skin_t & (z > 1.4) & (z < 1.56) & (y < 0.08) & (np.abs(x) < 0.1))[0], pos, value=True)
px_, py_, pz_ = pos[..., 0], pos[..., 1], pos[..., 2]
painted = (np.abs(pos).sum(-1) > 0).astype(np.float32)
ax_ = np.abs(px_ + 0.004)
top = np.minimum(1.479 + np.clip(ax_ - 0.03, 0, None) * 1.3, 1.535)  # the beard line rises to the sideburns
beard = smooth(top + 0.006, top - 0.01, pz_) * smooth(1.415, 1.433, pz_) * smooth(0.075, 0.045, py_)
beard *= 1 - smooth(0.034, 0.026, ax_) * smooth(0.011, 0.007, np.abs(pz_ - 1.486))  # not on the lips
moustache = smooth(0.031, 0.024, ax_) * smooth(1.493, 1.496, pz_) * smooth(1.504, 1.501, pz_)
grain = blur(np.random.default_rng(3).random((H, W)).astype(np.float32), 1)
amount = painted * np.maximum(beard * (0.34 + 0.28 * grain), moustache * (0.22 + 0.2 * grain))
for _ in range(3):  # grow into the island borders, or the texture filtering shows skin-coloured seams
    amount = np.maximum.reduce([amount, np.roll(amount, 1, 0), np.roll(amount, -1, 0), np.roll(amount, 1, 1), np.roll(amount, -1, 1)])
col = col + (np.array((0.13, 0.09, 0.07), np.float32) - col) * amount[..., None]
print('beard texels', int((amount > 0.2).sum()))

px[..., :3] = col
img.pixels = px.ravel()
img.update()

# ---------------------------------------------------------------- face: rounder jaw and cheeks
wz = smooth(1.432, 1.46, wco[:, 2]) * smooth(1.545, 1.5, wco[:, 2])
wy = smooth(0.09, 0.03, wco[:, 1])
k = 1 + 0.1 * wz * wy * (np.linalg.norm(wco - HEAD, axis=1) < 0.2)
wco[:, 0] = (wco[:, 0] + 0.004) * k - 0.004
inv = np.array(ob.matrix_world.inverted(), np.float32)
me.vertices.foreach_set('co', (wco @ inv[:3, :3].T + inv[:3, 3]).ravel())
me.update()

for name, size in (('hoodie-teen-rigged_basecolor', 1024), ('hoodie-teen-rigged_normal', 1024), ('hoodie-teen-rigged_metallic-roughness', 512)):
    im = bpy.data.images[name]
    im.scale(size, size)
    im.pack()


# ---------------------------------------------------------------- decimate
def apply_mod(obj, name):
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj]):
        bpy.ops.object.modifier_apply(modifier=name)


detail = ob.vertex_groups.new(name='detail')  # the face keeps more of its triangles
detail.add([int(i) for i in np.nonzero((wco[:, 2] > 1.4) & (wco[:, 1] < 0.06))[0]], 1.0, 'REPLACE')
dec = ob.modifiers.new('decimate', 'DECIMATE')
dec.ratio = FACES / len(me.polygons)
dec.vertex_group = 'detail'
dec.invert_vertex_group = True  # in the collapse cost a low weight is what protects
dec.vertex_group_factor = 4.0
dec.use_symmetry = True
dec.symmetry_axis = 'X'
with bpy.context.temp_override(object=ob, active_object=ob):
    bpy.ops.object.modifier_move_to_index(modifier='decimate', index=0)
apply_mod(ob, 'decimate')
ob.vertex_groups.remove(ob.vertex_groups['detail'])  # the old reference is stale after the apply
print('faces after decimate', len(ob.data.polygons), 'verts', len(ob.data.vertices))
arm.data.pose_position = 'POSE'

# ---------------------------------------------------------------- export
for o in bpy.context.scene.objects:
    o.select_set(o in (arm, ob))
arm.animation_data.action = walk
if hasattr(arm.animation_data, 'action_slot') and walk.slots:
    arm.animation_data.action_slot = walk.slots[0]
os.makedirs(os.path.dirname(os.path.abspath(OUT_GLB)), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=os.path.abspath(OUT_GLB),
    export_format='GLB',
    use_selection=True,
    export_yup=True,
    export_apply=False,
    export_image_format='WEBP',
    export_animations=True,
    export_animation_mode='ACTIONS',
    export_morph=False,
    export_skins=True,
    export_cameras=False,
    export_lights=False,
)
print('done', OUT_GLB, os.path.getsize(OUT_GLB))
