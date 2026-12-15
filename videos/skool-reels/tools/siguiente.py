"""Rotación de temas.  python3 tools/siguiente.py          -> muestra el próximo video (JSON)
                      python3 tools/siguiente.py --avanzar -> registra el video hecho en estado.json y avanza
Orden: módulo n%7 ; ronda r=n//7 ; tema = temas[r % len] ; ángulo = angulos[(r+n) % 10]
Así cada 2 h sale un módulo distinto, y cada ronda trae el siguiente subtema con otro ángulo de venta."""
import json, sys, datetime
T = json.load(open("temario.json")); E = json.load(open("estado.json"))
M = T["modulos"]; A = T["angulos"]; n = E["siguiente"]
m = M[n % len(M)]; r = n // len(M); tema = m["temas"][r % len(m["temas"])]; ang = A[(r + n) % len(A)]
info = {"n": n, "id": f"{n:04d}", "modulo": m["nombre"], "modulo_id": m["id"], "ronda": r + 1, "tema": tema, "angulo": ang["id"], "guia_angulo": ang["guia"],
        "vuelta_tema": r // len(m["temas"]) + 1}
if "--avanzar" in sys.argv:
    E["historial"].append({**{k: info[k] for k in ("id", "modulo", "tema", "angulo")}, "fecha": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")})
    E["siguiente"] = n + 1; json.dump(E, open("estado.json", "w"), ensure_ascii=False, indent=1); print("avanzado a", n + 1)
else:
    print(json.dumps(info, ensure_ascii=False, indent=1))
