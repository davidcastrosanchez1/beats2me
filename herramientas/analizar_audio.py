#!/usr/bin/env python3
"""Análisis técnico de una canción para el auditor de Beats2me.

Uso:
    python3 herramientas/analizar_audio.py ruta/cancion.mp3 [--json]

Mide con ffmpeg: duración, loudness integrado (LUFS), rango de loudness (LRA)
y true peak. Con librosa (pip install librosa): tempo (BPM), tonalidad
estimada, momento en que la energía sube por primera vez (proxy de "llegada
del gancho") y perfil de energía por secciones de 8 segundos.

Los valores son orientativos: la tonalidad y el BPM automáticos pueden fallar
en canciones con modulaciones, tempo libre o mucha percusión.
"""
import json
import re
import subprocess
import sys

KEYS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
# Perfiles de Krumhansl-Schmuckler
MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]


def ffmpeg_loudness(path):
    proc = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", path,
         "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True)
    out = proc.stderr
    summary = out[out.rfind("Summary:"):] if "Summary:" in out else out

    def grab(label):
        m = re.search(label + r":\s+(-?[\d.]+|-inf)", summary)
        return float(m.group(1)) if m and m.group(1) != "-inf" else None

    dur = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", path], capture_output=True, text=True)
    return {
        "duracion_s": round(float(dur.stdout.strip() or 0), 1),
        "lufs_integrado": grab("I"),
        "lra_lu": grab("LRA"),
        "true_peak_dbtp": grab("Peak"),
    }


def librosa_features(path):
    try:
        import librosa
        import numpy as np
    except ImportError:
        return {"aviso": "librosa no instalado: pip install librosa"}

    y, sr = librosa.load(path, sr=22050, mono=True)
    tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
    tempo = float(np.atleast_1d(tempo)[0])

    chroma = librosa.feature.chroma_cqt(y=y, sr=sr).mean(axis=1)
    best = (-2.0, "")
    for i in range(12):
        for prof, mode in ((MAJOR, "mayor"), (MINOR, "menor")):
            r = float(np.corrcoef(chroma, np.roll(prof, i))[0, 1])
            if r > best[0]:
                best = (r, f"{KEYS[i]} {mode}")

    rms = librosa.feature.rms(y=y)[0]
    times = librosa.times_like(rms, sr=sr)
    win = 8.0
    blocks = []
    t = 0.0
    while t < times[-1]:
        sel = rms[(times >= t) & (times < t + win)]
        if len(sel):
            blocks.append(float(sel.mean()))
        t += win
    peak = max(blocks) if blocks else 1.0
    energia = [round(b / peak, 2) for b in blocks]
    # Primer bloque que alcanza el 85% de la energía máxima ≈ primer estribillo/drop
    primer_pico = next((i * win for i, b in enumerate(energia) if b >= 0.85), None)

    return {
        "bpm_estimado": round(tempo, 1),
        "tonalidad_estimada": best[1],
        "confianza_tonalidad": round(best[0], 2),
        "primer_pico_energia_s": primer_pico,
        "energia_por_bloques_8s": energia,
    }


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        print(__doc__)
        sys.exit(1)
    for path in args:
        data = {"archivo": path, **ffmpeg_loudness(path), **librosa_features(path)}
        if "--json" in sys.argv:
            print(json.dumps(data, ensure_ascii=False, indent=2))
            continue
        print(f"\n== {path}")
        for k, v in data.items():
            if k != "archivo":
                print(f"  {k}: {v}")


if __name__ == "__main__":
    main()
