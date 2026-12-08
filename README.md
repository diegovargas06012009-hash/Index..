# Ruta Cibersegura

Ruta Cibersegura es un sitio web educativo de la U.E.F. Dolores Sucre. Su objetivo es fortalecer criterios de ciberseguridad mediante habilidades de pensamiento computacional: descomposición, reconocimiento de patrones, abstracción y secuenciación.

El contenido está dirigido principalmente a estudiantes de Educación Básica Superior y también ofrece orientación para docentes y familias. Las explicaciones y actividades ayudan a reconocer riesgos, proteger información y construir respuestas ordenadas ante situaciones digitales sospechosas.

## Ejecución

No se requiere instalación, servidor local ni proceso de compilación.

1. Descarga o clona el proyecto.
2. Abre `index.html` directamente en un navegador web moderno.
3. Navega por la ruta, los casos y las actividades mediante los enlaces del sitio.

Todas las rutas son relativas, por lo que el sitio puede consultarse como un conjunto de archivos estáticos. Para revisar la persistencia del progreso entre páginas se recomienda utilizar GitHub Pages u otro origen HTTP(S), ya que el comportamiento de `localStorage` con archivos `file://` puede variar según el navegador.

## Estructura

```text
ProyectoDeGrado/
|-- index.html                  Página de inicio
|-- pages/
|   |-- ruta-aprendizaje.html  Recorrido por los módulos
|   |-- modulos/               Contenidos formativos
|   |-- situaciones.html       Casos para analizar
|   |-- retos.html             Desafíos prácticos
|   |-- juegos.html            Cinco misiones interactivas
|   |-- evaluacion.html        Evaluación de aprendizajes
|   |-- glosario.html          Consulta de términos
|   |-- recursos.html          Consejos y recursos de apoyo
|   `-- acerca.html            Propósito, privacidad y alcance
|-- css/
|   |-- base.css               Variables y estilos generales
|   |-- layout.css             Distribución y diseño responsive
|   `-- components.css         Componentes reutilizables
|-- js/
|   |-- data/                  Datos de las actividades
|   |-- main.js                Navegación y comportamiento común
|   |-- progress.js            Seguimiento local del avance
|   |-- games.js               Juegos básicos y estado compartido
|   |-- cyber-runner.js        Juego de carriles en Canvas
|   |-- firewall-defender.js   Defensa estratégica por oleadas
|   |-- terminal-ctf.js        Terminal virtual de laboratorio
|   `-- *.js                   Lógica específica de cada actividad
`-- assets/                    Recursos gráficos locales
```

## Funciones principales

- Ruta progresiva de seis módulos sobre información, privacidad, cuentas, phishing, navegación y actuación.
- Situaciones y retos para observar señales, comparar alternativas y ordenar procedimientos.
- Cinco juegos sobre phishing, combinaciones de herramientas protectoras, navegación segura, defensa por capas y análisis mediante una terminal simulada.
- Actividades con retroalimentación inmediata.
- Evaluación y registro de la mejor puntuación local.
- Glosario y recursos prácticos de consulta.
- Navegación responsive para pantallas móviles y de escritorio.

## Almacenamiento local

El progreso se guarda en `localStorage` con la clave `rutaCiberseguraProgress`. El registro incluye los módulos, actividades y juegos completados, además de la mejor puntuación de la evaluación.

Las puntuaciones, partidas, comandos e historial de los juegos permanecen únicamente en memoria durante la página actual. No se guardan respuestas ni texto escrito en la terminal.

La información permanece únicamente en el navegador y dispositivo utilizados. El sitio no solicita datos personales para guardar el avance. Al borrar los datos del navegador, usar el control para restablecer el progreso o abrir el sitio en otro dispositivo, el registro puede perderse.

Si el navegador bloquea `localStorage`, los contenidos y actividades siguen disponibles, pero el progreso no se conserva entre sesiones.

## Accesibilidad

El proyecto incorpora:

- HTML semántico con encabezados, navegación, contenido principal, secciones y pie de página.
- Enlace para saltar al contenido principal.
- Indicadores de foco visibles y controles utilizables con teclado.
- Etiquetas y atributos ARIA en navegación, menús, progreso y mensajes dinámicos.
- Contraste de color, textos legibles y distribución adaptable.
- Compatibilidad con la preferencia de movimiento reducido del sistema.

## Publicación en GitHub Pages

1. Sube el proyecto a un repositorio de GitHub y conserva `index.html` en la raíz.
2. En el repositorio, abre **Settings** y luego **Pages**.
3. En **Build and deployment**, selecciona **Deploy from a branch**.
4. Elige la rama que contiene el proyecto, normalmente `main`, y la carpeta `/(root)`.
5. Guarda la configuración y espera a que GitHub muestre la dirección publicada.

No es necesario modificar rutas ni ejecutar una compilación para publicar el sitio.

## Tecnologías y dependencias

El proyecto utiliza HTML, CSS y JavaScript Vanilla. No emplea librerías, frameworks, gestores de paquetes ni dependencias externas.
