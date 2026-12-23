# Facturas INVENTADAS para probar la lectura (OCR + IA) de los sectores nuevos.
# Negocios, NIF y clientes ficticios. Genera pruebas/facturas/*.pdf
import pathlib
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
sal = pathlib.Path(__file__).resolve().parent.parent / 'pruebas/facturas'; sal.mkdir(parents=True, exist_ok=True)
F = [
  ('movil_pantalla', 'REPARAMÓVIL EJEMPLO S.L.', 'B00000001 · C/ Inventada 1, Valencia', 'F-2026-0412', '18/12/2026',
   [('Sustitución pantalla iPhone 14 (pantalla compatible)', 1, 149.59), ('Mano de obra', 1, 24.79)], 'Garantía de la reparación: 3 meses'),
  ('coche_led', 'TALLER DEMO MOTOR S.L.', 'B00000002 · Polígono Ficticio 4, Zaragoza', 'A-2026/1187', '11/12/2026',
   [('Par bombillas LED H7 homologadas', 1, 82.64), ('Desmontaje paragolpes y montaje', 0.8, 52.00), ('Reglaje de faros', 1, 20.66)], 'Vehículo: Seat León 2017 · 9999-XXX'),
  ('fisio_bono', 'CLÍNICA FISIO MUESTRA', 'X0000000T · Av. Imaginaria 22, Sevilla', '2026-0931', '02/12/2026',
   [('Bono 5 sesiones de fisioterapia (45 min)', 1, 190.00)], 'Servicio sanitario exento de IVA (art. 20.1.3º LIVA)'),
  ('lavadora', 'SAT EJEMPLO ELECTRODOMÉSTICOS', 'B00000003 · C/ Supuesta 9, Madrid', 'S-55821', '20/12/2026',
   [('Desplazamiento técnico', 1, 26.37), ('Bomba de desagüe', 1, 38.84), ('Mano de obra (30 min)', 1, 28.10)], 'Lavadora · Reparación fuera de garantía'),
  ('transferencia', 'GESTORÍA PRUEBA', 'B00000004 · Plaza Ficticia 3, Málaga', 'G-2026-777', '09/12/2026',
   [('Tasa DGT 1.5 (suplido)', 1, 55.70), ('Honorarios transferencia', 1, 74.38), ('ITP modelo 621 (suplido)', 1, 160.00)], 'Turismo Ford Focus · Los suplidos no llevan IVA'),
]
def eur(x): return f"{x:,.2f} €".replace(',', 'X').replace('.', ',').replace('X', '.')
for nombre, emp, dir_, num, fecha, lineas, pie in F:
    c = canvas.Canvas(str(sal / f'{nombre}.pdf'), pagesize=A4); W, H = A4
    c.setFont('Helvetica-Bold', 16); c.drawString(20*mm, H-25*mm, emp)
    c.setFont('Helvetica', 9); c.drawString(20*mm, H-31*mm, 'NIF ' + dir_)
    c.setFont('Helvetica-Bold', 12); c.drawString(140*mm, H-25*mm, 'FACTURA')
    c.setFont('Helvetica', 9); c.drawString(140*mm, H-31*mm, f'Nº {num}'); c.drawString(140*mm, H-36*mm, f'Fecha {fecha}')
    c.drawString(20*mm, H-48*mm, 'Cliente: Cliente de Prueba · NIF 00000000T')
    y = H-62*mm; c.setFont('Helvetica-Bold', 9)
    for x, t in [(20, 'Concepto'), (125, 'Cant.'), (145, 'Precio'), (172, 'Importe')]: c.drawString(x*mm, y, t)
    c.line(20*mm, y-2*mm, 190*mm, y-2*mm); c.setFont('Helvetica', 9); base = 0; exento = 'exento' in pie.lower(); suplidos = 0
    for con, q, pr in lineas:
        y -= 7*mm; imp = q*pr
        if 'suplido' in con.lower(): suplidos += imp
        else: base += imp
        c.drawString(20*mm, y, con); c.drawRightString(135*mm, y, f'{q:g}'); c.drawRightString(165*mm, y, eur(pr)); c.drawRightString(190*mm, y, eur(imp))
    iva = 0 if exento else round(base*0.21, 2)
    y -= 14*mm
    for t, v in [('Base imponible', base), ('IVA 21 %' if not exento else 'IVA exento', iva)] + ([('Suplidos', suplidos)] if suplidos else []) + [('TOTAL', base+iva+suplidos)]:
        c.setFont('Helvetica-Bold' if t == 'TOTAL' else 'Helvetica', 10); c.drawString(140*mm, y, t); c.drawRightString(190*mm, y, eur(v)); y -= 6*mm
    c.setFont('Helvetica-Oblique', 8); c.drawString(20*mm, 25*mm, pie); c.drawString(20*mm, 20*mm, 'DOCUMENTO DE PRUEBA · DATOS INVENTADOS'); c.save()
    print(nombre, eur(base+iva+suplidos))
