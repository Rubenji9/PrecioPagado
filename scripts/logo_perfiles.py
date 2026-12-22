import cairocffi as cairo, math
N='#1F2A48'; C='#F6F0E6'; M='#F0A979'
hexrgb=lambda h:tuple(int(h[i:i+2],16)/255 for i in (1,3,5))
# Etiqueta en coordenadas del icono original (512)
TAG=[(150,121),(382,91),(436,370),(190,415),(106,338),(91,214)]
def dibujar(nombre, fondo, etiqueta, check, agujero, tam=1080, escala=1.0, circulo=False):
    s=cairo.ImageSurface(cairo.FORMAT_ARGB32,tam,tam); c=cairo.Context(s)
    c.set_source_rgb(*hexrgb(fondo)); c.paint()
    k=tam/512*escala; dx=(tam-512*k)/2; dy=(tam-512*k)/2
    # centrar la etiqueta (su centro está en ~263,253)
    dx+= (256-263)*k; dy+=(256-253)*k
    P=lambda x,y:(dx+x*k, dy+y*k)
    c.set_source_rgb(*hexrgb(etiqueta)); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_width(34*k)
    c.move_to(*P(*TAG[0]))
    for p in TAG[1:]: c.line_to(*P(*p))
    c.close_path(); c.fill_preserve(); c.stroke()
    c.set_source_rgb(*hexrgb(agujero)); c.arc(*P(152,197),22*k,0,2*math.pi); c.fill()
    c.set_source_rgb(*hexrgb(check)); c.set_line_width(33*k); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND)
    c.move_to(*P(206,272)); c.line_to(*P(259,314)); c.line_to(*P(339,194)); c.stroke()
    s.write_to_png(nombre)
dibujar('perfil-crema.png', C, N, M, C, escala=.82)
dibujar('perfil-azul.png', N, C, M, N, escala=.82)
dibujar('perfil-melocoton.png', M, N, C, M, escala=.82)
