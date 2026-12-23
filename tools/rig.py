"""Generate the headless SCM joints for construction, repair and aiming."""
from pathlib import Path
from struct import pack


def skeleton():
    # Origin, rotating upper chassis, shoulder and emitter. No render triangles.
    joints = [
        ('base', -1, (0, 0, 0)),
        ('pivot', 0, (0, 1.2, 0)),
        ('tool', 1, (-.55, .2, 0)),
        ('probe', 2, (0, 0, 1.1)),
    ]
    return encode(joints)


def encode(joints, rotations=None, vertical=()):
    names = bytearray()
    records = bytearray()
    positions = []
    rotations = rotations or {}
    for name, parent, local in joints:
        name_index = 64 + len(names)
        names.extend(name.encode('ascii')+b'\0')
        origin = positions[parent] if parent >= 0 else (0, 0, 0)
        xyz = tuple(a+b for a, b in zip(local, origin))
        positions.append(xyz)
        # A vertical rest basis makes the native shared-axis controller
        # pitch before it turns. The local pose still comes from rotations.
        basis = ((1,0,0,0, 0,0,1,0, 0,-1,0,0) if name in vertical
                 else (1,0,0,0, 0,1,0,0, 0,0,1,0))
        records.extend(pack('<23fIiII', *basis,
                            *(-v for v in xyz),1, *local, *rotations.get(name, (1,0,0,0)), name_index, parent, 0,0))
    names.extend(bytes(-len(names) % 16))
    table = 64 + len(names)
    end = table + len(records)
    header = pack('<4s11I', b'MODL', 5, table, 1, end, 0, 0, end, 0, end, 0, len(joints))
    return header+bytes(16)+names+records


def bastion():
    """UEF emplacement interfaces, in local aiming coordinates."""
    return encode([('Base', -1, (0, 0, 0)),
                   ('Swivel', 0, (-8.940694e-7, 1.98501492, -1.192093e-7)),
                   ('Gun', 1, (-2.286759e-7, 2.53400421, -.103544712)),
                   ('Port', 2, (8.293903e-7, .424743712, 3.25905371))],
                  {'Base': (.99999994, 8.42937e-8, 0, 0),
                   'Swivel': (1, -4.371139e-8, 2.384186e-7, -4.371139e-8)})


def sentry():
    """The lift and the firing axes share a pivot on the Aeon emplacement."""
    return encode([('base', -1, (0, 0, 0)),
                   ('mount', 0, (0, 1.7029649, -1.192093e-7)),
                   ('Gun', 1, (-3.985723e-8, 7.07127571, -1.53815937)),
                   ('Port', 2, (3.985723e-8, 2.24692655, 6.75345707))],
                  {'base': (.99999994, 8.42937e-8, 0, 0)})


def pump():
    """Preserve three target choices, all at the center of the hull.

    The Aeon pump has three target slots. Each resolves to the default
    half-height aim point. Collapsing the list changes the RNG stream.
    """
    joints = [('Foot', -1, (0, 0, 0))]
    joints.extend((port, 0, (0, .7, 0)) for port in ('Intake', 'Piston', 'Outlet'))
    return encode(joints)


def scout(faction):
    """Generate the three functional weapon sockets for the Kite.

    The gun controller uses faction-specific bearing heights and barrel
    lengths in .08-unit coordinates. Even sub-degree pitch differences
    affect the engine's single-precision projectile velocity.
    """
    joints = [('Hull', -1, (0, 0, 0))]
    axes = {'Hull': (.99999994, 8.4293696e-8, 0, 0)}
    if faction == 1:
        joints.extend([
            ('Turret', 0, (-1.76973991e-8, 3.03757334, -.874640942)),
            ('Turret_Barrel', 1, (1.76973991e-8, .502415597, .452157855)),
            ('Turret_Muzzle', 2, (0, -.0518977791, 2.1357348)),
        ])
    else:
        axes['Turret'] = (1, 2**-22, 0, 0)
        joints.extend([
            ('Turret', 0, (8.51239701e-9, 1.19744396, -.232652634)),
            ('Guide', 1, (3.42413813e-8, .0758408904, 2.13065052)),
            ('Turret_Muzzle', 2, (0, 1.1415927e-7, -1.58055258e-7)),
        ])
    return encode(joints, axes)


def lance(faction):
    """Place the recoil axis and the firing point in each chassis frame.

    The hover tank fires from the barrel bearing itself. Three additional
    hull points locate damage effects and never enter the aiming chain.
    """
    joints = [('Hull', -1, (0, 0, 0))]
    axes = {'Hull': (.99999994, 8.4293696e-8, 0, 0)}
    if faction == 1:
        joints.extend([
            ('Turret', 0, (-1.12535643e-8, 4.0974803, -3.00513506)),
            ('Turret_Barrel', 1, (-.109630249, -.326432556, 2.81804037)),
            ('Turret_Muzzle', 2, (.0104221832, .00140583108, 5.83807087)),
        ])
        axes['Turret'] = (1, 2**-22, 0, 0)
    else:
        joints.extend([
            ('Turret', 0, (0, 2.53915048, -1.23541474)),
            ('Turret_Barrel', 1, (-2.70525149e-8, .394214183, 1.61092377)),
            ('Turret_Muzzle', 2, (2.70525149e-8, -.000137997617, 1.6002233)),
        ])
        axes['Turret'] = (1, 7*2**-22, 0, 0)
        axes['Turret_Barrel'] = (1, -2**-20, 0, 0)
        axes['Turret_Muzzle'] = (1, -3*2**-22, 0, 0)
        joints.extend([
            ('SkirtL', 0, (-2, 1, 0)),
            ('SkirtR', 0, (2, 1, 0)),
            ('Engine', 0, (0, 1, -3)),
        ])
    return encode(joints, axes)


def fitter(faction):
    """The weapon solver targets the engineer's rotating bearing or panel hinges."""
    joints = [('Frame', -1, (0, 0, 0))]
    if faction == 1:
        joints.extend([
            # Calibrated with the tool folded during travel. One float step
            # on the depth axis can change the incoming projectile rotation.
            ('Turret', 0, (0, 2.91551089, -1.022514105)),
            ('Turret_Barrel', 1, (0, 1, 0)),
            ('Turret_Muzzle', 2, (0, 0, 5)),
            ('Exhaust_Left', 0, (-2, 1, -3)),
            ('Exhaust_Right', 0, (2, 1, -3)),
        ])
    else:
        hinges = [(0, .491769791, -3.72528963e-9), (1.42095757e-8, .491312981, -2.60770321e-8),
                  (0, .31231308, -1.49011612e-8), (0, .31231308, -1.49011612e-8)]
        joints.extend((f'Panel_{i:02d}', 0, pos) for i, pos in enumerate(hinges, 1))
        joints.extend([('BoomA', 0, (-1, 0, 0)), ('BoomB', 0, (1, 0, 0))])
    return encode(joints, {'Frame': (.99999994, 8.4293696e-8, 0, 0)})


def lift():
    """Uniform descent from the hangar rail toward the south ramp.

    The attached engineer inherits the lift's small pitch. Keep this
    single-precision bearing through release to preserve its velocity.
    """
    track = b'Rail\0\0\0\0'
    frames = 6
    data = pack('<4sIIf4I', b'ANIM', 5, frames, .5, 1, 32, 40, 44)
    data += track + pack('<i7f', -1, 0, 0, 0, 1, 0, 0, 0)
    for step in range(frames):
        height = 1.35 - .15264375 * step
        data += pack('<fI7f', step / 10, 0, 0, height, 0, 1, 8.42937027e-8, 0, 0)
    return data


def hangar():
    """Raise the attached engineer above the air factory deck."""
    return encode([('Base', -1, (0, 0, 0)), ('Rail', 0, (0, 1.35002556, 0)),
                   ('East', 0, (1.49950409,.1369381,1.3884983)),
                   ('West', 0, (-1.52698898,.13618183,1.47803593)),
                   ('Aft', 0, (-1.52461433,.17966366,-1.31000233)),
                   ('Core', 0, (0,.08920002,0))],
                  {'Rail': (1, 5.96046519e-8, 0, 0)})


def sky():
    """The Aeon hangar releases its engineer heading east."""
    return encode([('Base', -1, (0, 0, 0)), ('Rail', 0, (0, 1.05, 0))],
                  {'Rail': (.7071067, 1.7457797e-8, .7071067, 1.7457797e-8)})


def skipper():
    """Functional bearings for the two arms, in sixteenths of a map unit.

    A shot uses the right emitter position and the last aim solution
    from the opposite arm. Both pivots need the vertical rest basis.
    """
    joints = [
        ('Frame', -1, (0, 4.11715269, 0)),
        ('Torso', 0, (-2.45014711e-8, .573556423, .164671361)),
        ('Shoulder', 1, (1.56252539, 1.31359589, .278885096)),
        ('Pitch', 2, (.0580853149, -.0502100475, 1.64866793)),
        ('Nozzle', 3, (.0552958325, .0482708029, 3.15650582)),
    ]
    for sign, side in ((1, 'Right'), (-1, 'Left')):
        prefix = f'Leg_{side}_B0'
        joints.append((prefix+'1', 0, (sign, 0, 0)))
        joints.append((prefix+'2', len(joints)-1, (0, -2, 0)))
        joints.append((prefix+'3', len(joints)-1, (0, -1, 0)))
    joints.extend([
        ('Port', 1, (-1.56298792, 1.31359589, .278885096)),
        ('LeftPitch', 11, (-.0580863431, -.0502100773, 1.64866555)),
        ('LeftNozzle', 12, (-.0530512333, .0481575541, 3.15513849)),
    ])
    rotations = {
        'Frame': (.99999994, 8.42936956e-8, 0, 0),
        'Torso': (.99969548, .0246764403, 0, 0),
        'Shoulder': (.667571962, .738387704, .0498161688, .0815456733),
        'Pitch': (.895682037, -.442799628, -.0146077089, -.0383244343),
        'Nozzle': (1, -2.64608843e-7, -3.56940588e-10, -2.87384561e-9),
        'Port': (.642742157, .756446719, -.0918191448, -.0789948627),
        'LeftPitch': (.878834248, -.461708903, .117446229, .0261078123),
        'LeftNozzle': (1, -2.44858313e-7, -5.29808223e-17, -2.16373391e-10),
    }
    return encode(joints, rotations, ('Pitch', 'LeftPitch'))


def mortar():
    """Headless firing frame for the high-angle mobile battery."""
    return encode([
        ('Hull', -1, (0, 0, 0)),
        ('Shelf', 0, (0, 1.7029748, -.723050475)),
        ('Tube', 1, (.000438974763, 1.193717, -.233888626)),
        ('Exit', 2, (-.000438974763, -.079994835, 8.23019981)),
    ], {'Hull': (.99999994, 8.42936956e-8, 0, 0)})


def yard(faction):
    """The scout rail holds the smaller chassis 0.2 units lower.

    Headless normalizes these single-precision rotations on attachment.
    Keep the small tilt so the build platform faces exactly the same way.
    """
    center, tilt = {
        1: ((0, .89074173, .3347001), 1.7457797e-8),
        2: ((.00756263, .49511108, .3543445), 5.9604638e-8),
    }[faction]
    joints = [('Mill', -1, (0, 0, 0)), ('Rail', 0, center)]
    x, y, z = center
    joints.append(('Scout', 0, (x, y-.2, z)))
    joints.append(('Track', 0, (x, y-(.15 if faction == 1 else .1), z)))
    joints.append(('Cradle', 0, (x, y-(.1 if faction == 1 else .05), z)))
    if faction == 2:
        joints.append(('Battery', 0, (x, y-.225, z)))
    # Repair orders and patrols choose one of these target points.
    if faction == 1:
        joints.extend([
            ('EastDrive', 0, (-1.54159164,.2251997,-1.89754868)),
            ('WestDrive', 0, (1.54156494,.2251997,-1.89754868)),
            ('EastFoot', 0, (-1.9,.14953804,1.82197571)),
            ('WestFoot', 0, (1.9,.14953804,1.82197571)),
        ])
    orientation = (.7071067, tilt, .7071067, tilt)
    return encode(joints, {name: orientation for name, _, _ in joints if name in ('Rail', 'Scout', 'Track', 'Cradle', 'Battery')})


if __name__ == '__main__':
    destination = Path(__file__).resolve().parents[1] / 'lua'
    (destination / 'mortar.scm').write_bytes(mortar())
    (destination / 'sky.scm').write_bytes(sky())
    (destination / 'skipper.scm').write_bytes(skipper())
    (destination / 'lift.sca').write_bytes(lift())
    (destination / 'hangar.scm').write_bytes(hangar())
    (destination / 'bastion.scm').write_bytes(bastion())
    (destination / 'sentry.scm').write_bytes(sentry())
    (destination / 'pump.scm').write_bytes(pump())
    (destination / 'marshal.scm').write_bytes(skeleton())
    for faction in (1, 2):
        (destination / f'fitter{faction}.scm').write_bytes(fitter(faction))
        (destination / f'kite{faction}.scm').write_bytes(scout(faction))
        (destination / f'lance{faction}.scm').write_bytes(lance(faction))
        (destination / f'yard{faction}.scm').write_bytes(yard(faction))
