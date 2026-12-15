"""Escena realista tipo "Atom" (una sola toma). Base común + una historia por video (spec.historia).
Uso:  blender -b -P blender/escena.py -- marcadores | render INI FIN [ESC] | still F [ESC]"""
import os, json
_D = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_D, "base.py")).read())
exec(open(os.path.join(_D, "historias", SPEC.get("historia", "skills") + ".py")).read())
for ob in bpy.data.objects:
    if ob.animation_data and ob.animation_data.action:
        for fc in ob.animation_data.action.fcurves:
            for kp in fc.keyframe_points: kp.interpolation = "BEZIER"; kp.easing = "AUTO"
exec(open(os.path.join(_D, "salida.py")).read())
