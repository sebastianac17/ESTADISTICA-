# ---------------- salida ----------------
modo = args[0]
if modo == "marcadores":
    obs = OBS
    out = {"fps": FPS, "n": NF, "pts": {k: [] for k in obs}}
    for f in range(1, NF + 1):
        sc.frame_set(f)
        for k, o in obs.items():
            p = world_to_camera_view(sc, cam, o.matrix_world.translation); out["pts"][k].append([round(p.x, 4), round(1 - p.y, 4), round(p.z, 3)])
    json.dump(out, open(f"{ROOT}/public/marcadores.json", "w")); print("marcadores ok", NF)
elif modo == "still":
    f = int(args[1]); sc.frame_set(f); sc.render.resolution_percentage = int(args[2]) if len(args) > 2 else 50
    sc.render.filepath = f"{ROOT}/out/still_{f}.png"; bpy.ops.render.render(write_still=True)
elif modo == "render":
    a, z = int(args[1]), int(args[2]); sc.render.resolution_percentage = int(args[3]) if len(args) > 3 else 100
    sc.frame_start, sc.frame_end = a, min(z, NF); sc.frame_step = int(os.environ.get("PASO", "1")); sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 94
    sc.render.filepath = f"{ROOT}/out/frames/"; bpy.ops.render.render(animation=True)

