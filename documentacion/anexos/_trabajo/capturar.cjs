const { chromium } = require('C:/Users/LENOVO/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs = require('fs');
const path = require('path');
const http = require('http');
const root = path.resolve(__dirname, '../../..');
const out = path.resolve(__dirname, '..');
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png'};
const server = http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0] === '/' ? '/index.html':req.url.split('?')[0]));
  if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(data);});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1.5,reducedMotion:'reduce'});
 const page=await context.newPage(); const records=[]; const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const base='http://127.0.0.1:'+server.address().port+'/';
 async function go(url){await page.goto(base+url,{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);}
 async function shot(title,description,selector){
   const number=records.length+1, file='anexo-'+String(number).padStart(2,'0')+'.png';
   await page.evaluate(()=>{if(document.activeElement instanceof HTMLElement) document.activeElement.blur();});
   if(selector){
     const target=page.locator(selector).first();
     const size=await target.boundingBox();
     await page.setViewportSize({width:1280,height:Math.ceil(size.height)+230});
     await target.evaluate(el=>window.scrollTo({top:el.getBoundingClientRect().top+window.scrollY-130,behavior:'instant'}));
     await target.screenshot({path:path.join(out,'capturas',file),animations:'disabled'});
     await page.setViewportSize({width:1280,height:800});
   }
   else {await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.screenshot({path:path.join(out,'capturas',file),animations:'disabled'});}
   records.push({number,title,description,file,source:page.url().replace(base,'')});console.log(number,title);
 }
 try {
 if(process.argv.includes('--ampliar')){
   const existing=JSON.parse(fs.readFileSync(path.join(out,'_trabajo','capturas.json'),'utf8')).records;
   for(const n of [2,3,4,5,6,7,8,22,23,24]){
     const entry=existing[n-1];await go(entry.source);
     await page.setViewportSize({width:1280,height:1200});
     await page.screenshot({path:path.join(out,'capturas',entry.file),animations:'disabled'});
     console.log('Ampliado',n);
   }
   return;
 }
 await go('index.html');await shot('Pantalla de inicio','Presentación de Ruta Cibersegura y accesos principales para iniciar el aprendizaje y explorar situaciones de seguridad digital.');
 await go('pages/ruta-aprendizaje.html');await shot('Ruta de aprendizaje','Organización del recorrido educativo y panel de avance, desde el cual el estudiante consulta su progreso y accede a los módulos.');
 const modules=[
 ['01-ciberseguridad','Ciberseguridad y valor de la información','Introducción a la protección de la información y al reconocimiento de activos digitales, riesgos y consecuencias.'],
 ['02-privacidad','Datos personales y privacidad','Contenido formativo sobre datos personales, huella digital y criterios para compartir únicamente la información necesaria.'],
 ['03-contrasenas','Contraseñas y protección de cuentas','Comparación de patrones de contraseñas y recomendaciones para fortalecer el acceso a las cuentas.'],
 ['04-phishing','Phishing y mensajes sospechosos','Explicación del phishing mediante un mensaje de ejemplo y señales que ayudan a reconocer intentos de engaño.'],
 ['05-navegacion','Navegación segura','Comprobaciones antes de visitar sitios, descargar archivos y conceder permisos a las aplicaciones.'],
 ['06-actuacion','Actuación ante situaciones sospechosas','Procedimiento para detenerse, verificar, reportar y protegerse ante una posible amenaza digital.']];
 for(const [file,title,desc] of modules){await go('pages/modulos/modulo-'+file+'.html');await shot(title,desc);}
 await go('pages/modulos/modulo-04-phishing.html');await page.locator('input[name="m4"][value="b"]').check();await page.getByRole('button',{name:'Comprobar respuesta'}).click();
 await shot('Actividad de aprendizaje con retroalimentación','Ejemplo de una respuesta correcta en el módulo de phishing. El programa confirma la elección y explica por qué solicitar una contraseña representa un riesgo.','section:has(> form[data-module-activity])');
 await page.locator('[data-complete-module]').click();await go('pages/ruta-aprendizaje.html');
 await shot('Registro del avance del estudiante','El panel refleja un módulo completado durante el recorrido de demostración y presenta el porcentaje de avance almacenado en el navegador.','section[aria-labelledby="avance"]');
 await go('pages/situaciones.html');await page.locator('input[name="caso1"][data-correct="true"]').check();await page.locator('[data-situation="caso-premio"] button').click();
 await shot('Análisis de una situación de riesgo','Caso de un premio inesperado que solicita credenciales. Se muestran las señales de alerta, la decisión seleccionada y su explicación.','section[aria-labelledby="caso-premio"]');
 await go('pages/retos.html');await shot('Reto de clasificación','Actividad que solicita identificar las conductas seguras entre distintas acciones relacionadas con mensajes, contraseñas y permisos.','section[aria-labelledby="clasificar"]');
 await shot('Reto de secuenciación','Actividad para ordenar los pasos de una respuesta segura mediante controles de subir y bajar, y comprobar la secuencia construida.','section[aria-labelledby="ordenar"]');
 await go('pages/juegos.html');await shot('Catálogo de juegos educativos','Menú de las cinco misiones interactivas, con su nivel de dificultad, propósito y acceso a cada juego.','#misiones');
 const games=[
 ['detective-phishing','Detective de phishing','Juego de análisis de mensajes en el que se identifican señales sospechosas y se determina si un mensaje es legítimo o fraudulento.'],
 ['cyber-match','Cyber Match','Tablero de herramientas de protección digital que se combinan para alcanzar los objetivos de cada reto.'],
 ['cyber-runner','Cyber Runner','Juego de carriles para evitar amenazas y recoger decisiones protectoras. La pantalla muestra el escenario, los controles y el seguimiento de la misión.'],
 ['firewall-defender','Firewall Defender','Tutorial de defensa del servidor escolar que presenta decisiones de protección antes de avanzar a las oleadas de amenazas.'],
 ['terminal-ctf','Terminal Cibersegura','Simulación de una terminal de laboratorio con objetivos, salida de comandos y campo de entrada para investigar un entorno ficticio.']];
 for(const [id,title,desc] of games){
   if(id==='cyber-runner'){await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('input[name="runner-mode"][value="animated"]').check();}
   await shot(title,desc,'#'+id);
 }
 await go('pages/evaluacion.html');await shot('Evaluación de conocimientos','Cuestionario de diez preguntas de opción múltiple para comprobar los aprendizajes sobre seguridad digital. La captura muestra el inicio del formulario.','[data-quiz-form] .quiz-question:first-child');
 const answers=await page.evaluate(()=>window.CiberQuizQuestions.map(q=>q.answer));
 for(let i=0;i<answers.length;i++) await page.locator('input[name="question-'+i+'"][value="'+answers[i]+'"]').check();
 await page.getByRole('button',{name:'Calcular resultado'}).click();
 await shot('Resultado de la evaluación','Ejemplo de una evaluación completada durante la demostración. El sistema presenta la puntuación obtenida y un mensaje de retroalimentación.','[data-quiz-result]');
 await go('pages/glosario.html');await shot('Glosario de ciberseguridad','Consulta de términos de seguridad digital mediante un buscador y filtros por categoría, acompañados de definiciones breves.');
 await go('pages/recursos.html');await shot('Recursos de apoyo','Material de consulta con recomendaciones y procedimientos para reforzar los hábitos de seguridad digital.');
 await go('pages/acerca.html');await shot('Información del proyecto','Presentación del propósito educativo de Ruta Cibersegura y de la Unidad Educativa Fiscal Dolores Sucre.');
 fs.writeFileSync(path.join(out,'_trabajo','capturas.json'),JSON.stringify({records,errors},null,2));
 console.log(JSON.stringify({count:records.length,errors}));
 } finally {await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
