from pathlib import Path
import json
from PIL import Image
from docx import Document
from docx.shared import Inches, Pt, RGBColor, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

root=Path(__file__).resolve().parent.parent
records=json.loads((root/'_trabajo/capturas.json').read_text(encoding='utf-8'))['records']
doc=Document()
s=doc.sections[0]
s.page_width=Cm(21);s.page_height=Cm(29.7)
s.top_margin=Cm(1.7);s.bottom_margin=Cm(1.7);s.left_margin=Cm(1.7);s.right_margin=Cm(1.7)
s.footer_distance=Cm(.7)
for name in ['Normal','Title','Heading 1','Heading 2','Caption']:
    style=doc.styles[name]
    style.font.name='Arial';style.font.color.rgb=RGBColor(0,0,0)
    style.font.size=Pt(11)
    style.paragraph_format.space_after=Pt(8)
doc.styles['Normal'].paragraph_format.line_spacing=1.15
doc.styles['Title'].font.size=Pt(20)
doc.styles['Heading 1'].font.size=Pt(14)
doc.styles['Heading 1'].paragraph_format.space_before=Pt(0)
doc.styles['Heading 1'].paragraph_format.space_after=Pt(10)
for style in doc.styles:
    for border in list(style.element.iter(qn('w:pBdr'))):
        border.getparent().remove(border)
doc.core_properties.title='Anexos del programa Ruta Cibersegura'
doc.core_properties.subject='Capturas de las pantallas y actividades del programa'
doc.core_properties.author=''
doc.core_properties.keywords='Ruta Cibersegura, anexos, capturas'
footer=s.footer.paragraphs[0];footer.alignment=WD_ALIGN_PARAGRAPH.CENTER
field=OxmlElement('w:fldSimple');field.set(qn('w:instr'),'PAGE');footer._p.append(field)
for i,item in enumerate(records):
    if i:doc.add_page_break()
    else:
        doc.add_paragraph('Anexos del programa Ruta Cibersegura','Title')
        doc.add_paragraph('Capturas de las pantallas y actividades del sitio educativo, acompañadas de una breve descripción de su función.')
    doc.add_paragraph(f"Anexo {item['number']}  {item['title']}",'Heading 1')
    image=root/'capturas'/item['file'];w,h=Image.open(image).size
    maxw=17.6/2.54;maxh=7.2 if i==0 else 8.0
    width=min(maxw,maxh*w/h)
    p=doc.add_paragraph();p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after=Pt(10)
    shape=p.add_run().add_picture(str(image),width=Inches(width))
    shape._inline.docPr.set('descr',f"Anexo {item['number']}. {item['title']}. {item['description']}")
    p=doc.add_paragraph()
    p.add_run('Descripción. ').bold=True
    p.add_run(item['description'])
    p=doc.add_paragraph('Fuente: captura del programa Ruta Cibersegura.')
    p.runs[0].font.size=Pt(9);p.runs[0].italic=True
doc.save(root/'Anexos_Ruta_Cibersegura.docx')
print(root/'Anexos_Ruta_Cibersegura.docx')
