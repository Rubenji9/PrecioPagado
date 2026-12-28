# Huella del código fuente de la web. construir.sh la guarda en publico/version.json y GitHub la vuelve a calcular:
# si no coinciden, alguien cambió el código sin volver a construir publico/ y la subida se para.
import hashlib, os, sys

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SUELTOS = ['construir.sh', 'index.html', 'panel.html', 'tailwind.config.js', 'tsconfig.app.json', 'package.json', 'pnpm-lock.yaml', 'scripts/paginas.mts', 'scripts/oscuro.py']
CARPETAS = ['src', 'public']

def ficheros():
    # Solo lo que va (o irá) al repositorio: así sale lo mismo aquí que en GitHub
    import subprocess
    git = subprocess.run(['git', 'ls-files', '--cached', '--others', '--exclude-standard', '--', *SUELTOS, *CARPETAS], cwd=RAIZ, capture_output=True, text=True, check=True).stdout.split('\n')
    return sorted(f for f in git if f and os.path.isfile(os.path.join(RAIZ, f)))

def huella():
    h = hashlib.sha256()
    for f in ficheros():
        h.update(f.encode() + b'\0')
        # Sin diferencias por saltos de línea de Windows
        h.update(open(os.path.join(RAIZ, f), 'rb').read().replace(b'\r\n', b'\n') + b'\0')
    return h.hexdigest()[:16]

if __name__ == '__main__':
    print(huella())
